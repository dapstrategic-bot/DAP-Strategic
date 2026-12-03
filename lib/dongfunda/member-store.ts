import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { BDMS_ACCESS_PATH, DONGFUNDA_PRODUCTION_ORIGIN, membershipProductionEnabled } from './bdms-access';
import * as local from './bdms-learner-store';

export const { emailAddress, sessionCookie, legacySessionCookie, sessionPath, sessionSeconds } = local;
type Config = NonNullable<ReturnType<typeof memberConfig>>;
type LinkOptions = NonNullable<Parameters<typeof local.requestLink>[2]>;
type MemberRow = { email: string; display_name: string; phone: string; gender: string; age_range: string; verified_at: number };
const epoch = () => Math.floor(Date.now() / 1000);
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const valid = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);

export function memberConfig() {
  const preview = local.reviewConfig();
  if (preview) return { ...preview, preview } as const;
  if (!membershipProductionEnabled()) return null;
  return { origin: DONGFUNDA_PRODUCTION_ORIGIN, preview: null } as const;
}

function sql() {
  return neon(process.env.DATABASE_URL!);
}

function isAdmin(email: string) {
  return (process.env.DONGFUNDA_MEMBER_ADMIN_EMAILS ?? '').split(',').some(value => emailAddress(value) === email);
}

async function sessionEmail(token: unknown) {
  if (!valid(token)) return null;
  const [row] = await sql()`SELECT email FROM dongfunda_membership.sessions
    WHERE hash = ${hash(token)} AND expires > ${epoch()}`;
  return row?.email as string | undefined;
}

export async function getMember(config: Config, token: string | undefined) {
  if (config.preview) return local.getMember(config.preview, token);
  const email = await sessionEmail(token);
  if (!email) return null;
  const [row] = await sql()`SELECT m.*, EXISTS (
      SELECT 1 FROM dongfunda_membership.course_enrollments c WHERE c.email = m.email
    ) AS learner FROM dongfunda_membership.members m WHERE m.email = ${email}`;
  return (row as (MemberRow & { learner: boolean }) | undefined) ?? null;
}

export async function listMembersForAdmin(config: Config, token: string | undefined) {
  if (config.preview) return local.listMembersForAdmin(config.preview, token);
  const email = await sessionEmail(token);
  if (!email || !isAdmin(email)) return null;
  return await sql()`SELECT * FROM dongfunda_membership.members ORDER BY verified_at DESC, email` as MemberRow[];
}

type CourseEntry = { email: string; name: string };
type CourseRosterRow = { email: string; display_name: string; verified: boolean | number };

export async function canManageCourseRoster(config: Config, token: string | undefined) {
  if (config.preview) return local.canManageCourseRoster(config.preview, token);
  const email = await sessionEmail(token);
  return Boolean(email && isAdmin(email));
}

export async function listCourseRoster(config: Config, token: string | undefined) {
  if (config.preview) return local.listCourseRoster(config.preview, token);
  if (!await canManageCourseRoster(config, token)) return null;
  return await sql()`SELECT c.email, c.display_name, (m.email IS NOT NULL) AS verified
    FROM dongfunda_membership.course_enrollments c LEFT JOIN dongfunda_membership.members m ON m.email = c.email
    ORDER BY c.added_at DESC, c.display_name, c.email` as CourseRosterRow[];
}

export async function addCourseEnrollments(config: Config, token: string | undefined, rows: CourseEntry[]) {
  if (config.preview) return local.addCourseEnrollments(config.preview, token, rows);
  if (!await canManageCourseRoster(config, token)) return null;
  const [counts] = await sql()`
    WITH entries AS (
      SELECT DISTINCT ON (row.email) row.email, row.name
      FROM jsonb_array_elements(${JSON.stringify(rows)}::jsonb) WITH ORDINALITY AS item(entry, position)
      CROSS JOIN LATERAL jsonb_to_record(item.entry) AS row(email text, name text)
      ORDER BY row.email, item.position
    ), added AS (
      INSERT INTO dongfunda_membership.course_enrollments (email, display_name, added_at)
      SELECT email, name, ${epoch()} FROM entries
      ON CONFLICT (email) DO NOTHING RETURNING email
    ), updated AS (
      UPDATE dongfunda_membership.course_enrollments c SET display_name = e.name
      FROM entries e WHERE c.email = e.email AND c.display_name = ''
      RETURNING c.email
    )
    SELECT (SELECT count(*)::int FROM added) AS added, (SELECT count(*)::int FROM updated) AS updated`;
  return { added: counts.added, updated: counts.updated, duplicates: rows.length - counts.added - counts.updated };
}

export async function requestLink(config: Config, email: string, options: LinkOptions) {
  if (config.preview) return local.requestLink(config.preview, email, options);
  const { admin, displayName, phone, gender, ageRange } = options;
  const db = sql();
  if (admin) {
    if (!isAdmin(email)) return;
  } else if (!displayName) {
    const [account] = await db`SELECT 1 FROM dongfunda_membership.members WHERE email = ${email}`;
    if (!account) return;
  }
  const now = epoch();
  const lifetime = 900;
  const bucket = Math.floor(now / lifetime);
  const token = randomBytes(32).toString('base64url');
  const digest = hash(token);
  const profile = displayName ? JSON.stringify({ displayName, phone, gender, ageRange }) : null;
  const [issued] = await db`
    WITH counts AS (
      INSERT INTO dongfunda_membership.attempts AS a (scope, bucket, count)
      VALUES (${hash(email)}, ${bucket}, 1), ('all', ${bucket}, 1)
      ON CONFLICT (scope, bucket) DO UPDATE SET count = LEAST(a.count + 1, 61)
      RETURNING scope, count
    )
    INSERT INTO dongfunda_membership.links (hash, email, profile, expires)
    SELECT ${digest}, ${email}, ${profile}::jsonb, ${now + lifetime}
    WHERE (SELECT bool_and(count <= CASE WHEN scope = 'all' THEN 60 ELSE 3 END) FROM counts)
    RETURNING hash`;
  if (!issued) return;
  const link = new URL(BDMS_ACCESS_PATH, config.origin);
  link.searchParams.set('mode', admin ? 'admin' : 'member');
  link.hash = 'token=' + token;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Bearer ' + process.env.DONGFUNDA_RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.DONGFUNDA_EMAIL_FROM,
        to: [email],
        subject: displayName ? 'ยืนยันอีเมลสมัครสมาชิก DongFunda' : 'ลิงก์เข้าสู่ระบบ DongFunda',
        text: `เปิดลิงก์เพื่อยืนยันอีเมลและเข้าสู่ระบบ DongFunda ภายใน 15 นาที\n\n${link.href}\n\nหากคุณไม่ได้ขอลิงก์นี้ สามารถละเว้นอีเมลฉบับนี้ได้`,
      }),
    });
    if (!response.ok) throw new Error('Unable to send membership email');
  } catch (error) {
    await db`DELETE FROM dongfunda_membership.links WHERE hash = ${digest}`;
    throw error;
  }
  // Remove expired data without placing customer addresses in operational logs.
  await Promise.allSettled([
    db`DELETE FROM dongfunda_membership.links WHERE expires <= ${now}`,
    db`DELETE FROM dongfunda_membership.attempts WHERE bucket < ${bucket - 1}`,
    db`DELETE FROM dongfunda_membership.sessions WHERE expires <= ${now}`,
  ]);
}

export async function redeemLink(config: Config, token: string | null) {
  if (config.preview) return local.redeemLink(config.preview, token);
  if (!valid(token)) return null;
  const now = epoch();
  const session = randomBytes(32).toString('base64url');
  const admins = (process.env.DONGFUNDA_MEMBER_ADMIN_EMAILS ?? '').split(',').map(emailAddress).filter(Boolean);
  const [record] = await sql()`
    WITH claimed AS (
      DELETE FROM dongfunda_membership.links
      WHERE hash = ${hash(token)} AND expires > ${now}
      RETURNING email, profile
    ), registered AS (
      INSERT INTO dongfunda_membership.members (email, display_name, phone, gender, age_range, verified_at)
      SELECT email, profile->>'displayName', profile->>'phone', profile->>'gender', profile->>'ageRange', ${now}
      FROM claimed WHERE profile IS NOT NULL
      ON CONFLICT (email) DO NOTHING
    ), logged_in AS (
      INSERT INTO dongfunda_membership.sessions (hash, email, expires)
      SELECT ${hash(session)}, email, ${now + sessionSeconds} FROM claimed
      WHERE profile IS NOT NULL OR email = ANY(${admins}::text[])
        OR email IN (SELECT email FROM dongfunda_membership.members)
      RETURNING email
    )
    SELECT email FROM logged_in`;
  return record ? { token: session, learner: false, admin: isAdmin(record.email), memberLink: true } : null;
}

export async function logOut(config: Config, token: string | undefined) {
  if (config.preview) return local.logOut(config.preview, token);
  if (valid(token)) await sql()`DELETE FROM dongfunda_membership.sessions WHERE hash = ${hash(token)}`;
}
