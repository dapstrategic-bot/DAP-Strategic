import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { BDMS_ACCESS_PATH } from './bdms-access';

export const sessionCookie = 'df_dongfunda_session';
export const legacySessionCookie = 'df_bdms_learner';
export const sessionPath = '/dongfunda';
export const sessionSeconds = 8 * 60 * 60;
const linkSeconds = 15 * 60;
const hash = (value) => createHash('sha256').update(value).digest('hex');
const makeToken = () => randomBytes(32).toString('base64url');
const validToken = (value) => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
export const emailAddress = (value) => {
  if (typeof value !== 'string') return null;
  const candidate = value.trim().toLowerCase();
  return candidate.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate) ? candidate : null;
};

export function reviewConfig() {
  const { DONGFUNDA_LEARNER_ORIGIN, DONGFUNDA_LEARNER_STATE_DIR, DONGFUNDA_LEARNER_DASHBOARD_PATH } = process.env;
  if (process.env.DONGFUNDA_LEARNER_DELIVERY !== 'local-outbox' ||
      !DONGFUNDA_LEARNER_ORIGIN || !DONGFUNDA_LEARNER_STATE_DIR || !DONGFUNDA_LEARNER_DASHBOARD_PATH) return null;
  let origin;
  try {
    origin = new URL(DONGFUNDA_LEARNER_ORIGIN);
  } catch {
    return null;
  }
  // The review mail transport is available only on the local host.
  if (origin.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(origin.hostname) ||
      DONGFUNDA_LEARNER_ORIGIN !== origin.origin ||
      !isAbsolute(DONGFUNDA_LEARNER_STATE_DIR) || !isAbsolute(DONGFUNDA_LEARNER_DASHBOARD_PATH)) return null;
  return { origin: origin.origin, dir: DONGFUNDA_LEARNER_STATE_DIR, dashboardPath: DONGFUNDA_LEARNER_DASHBOARD_PATH };
}

const databases = new Map();
function database(dir) {
  if (databases.has(dir)) return databases.get(dir);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, 'sessions.sqlite'));
  db.exec(`PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS links (hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS member_links (
      hash TEXT PRIMARY KEY REFERENCES links(hash) ON DELETE CASCADE,
      display_name TEXT
    );
    CREATE TABLE IF NOT EXISTS members (
      email TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      verified_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS attempts (scope TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS course_enrollments (
      email TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      added_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS completed_migrations (name TEXT PRIMARY KEY);
    CREATE INDEX IF NOT EXISTS attempt_window ON attempts (scope, at);`);
  transaction(db, () => {
    for (const table of ['members', 'member_links']) {
      const columns = db.prepare(`PRAGMA table_info(${table})`).all();
      for (const name of ['gender', 'age_range', 'phone']) {
        if (!columns.some(column => column.name === name)) {
          db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} TEXT`);
        }
      }
    }
    const imported = db.prepare("INSERT OR IGNORE INTO completed_migrations (name) VALUES ('course-roster-json')").run();
    if (imported.changes) {
      const insert = db.prepare("INSERT OR IGNORE INTO course_enrollments (email, display_name, added_at) VALUES (?, '', ?)");
      const now = Math.floor(Date.now() / 1000);
      for (const email of readEmailRoster(dir, 'course-emails.json')) insert.run(email, now);
    }
  });
  databases.set(dir, db);
  return db;
}

function transaction(db, action) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function readEmailRoster(dir, file) {
  try {
    const roster = JSON.parse(readFileSync(join(dir, file), 'utf8').replace(/^\uFEFF/, ''));
    return Array.isArray(roster) ? roster.map(emailAddress).filter(Boolean) : [];
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

const enrolled = (config, email) => Boolean(
  database(config.dir).prepare('SELECT 1 FROM course_enrollments WHERE email = ?').get(email),
);
const isAdmin = (config, email) => {
  try {
    return readEmailRoster(config.dir, 'member-admin-emails.json').includes(email);
  } catch {
    return false;
  }
};
const findMember = (db, email) => db.prepare('SELECT email, display_name, verified_at, gender, age_range, phone FROM members WHERE email = ?').get(email);

/** @param {{member?: boolean, admin?: boolean, displayName?: string | null, gender?: string | null, ageRange?: string | null, phone?: string | null}} options */
export function requestLink(config, email, options = {}, now = Math.floor(Date.now() / 1000)) {
  const { member = false, admin = false, displayName = null, gender = null, ageRange = null, phone = null } = options;
  const db = database(config.dir);
  if (admin && !isAdmin(config, email)) return;
  if (!admin && displayName === null && (!findMember(db, email) || (!member && !enrolled(config, email)))) return;
  const token = makeToken();
  const deadline = now + linkSeconds;
  const addressScope = hash(email);
  const issued = transaction(db, () => {
    db.prepare('DELETE FROM attempts WHERE at <= ?').run(now - linkSeconds);
    db.prepare('DELETE FROM links WHERE expires <= ?').run(now);
    const count = db.prepare('SELECT COUNT(*) AS n FROM attempts WHERE scope = ?');
    if (count.get(addressScope).n >= 3 || count.get('all').n >= 60) return false;
    const addAttempt = db.prepare('INSERT INTO attempts (scope, at) VALUES (?, ?)');
    addAttempt.run(addressScope, now);
    addAttempt.run('all', now);
    db.prepare('INSERT INTO links (hash, email, expires) VALUES (?, ?, ?)').run(hash(token), email, deadline);
    if (member) db.prepare('INSERT INTO member_links (hash, display_name, gender, age_range, phone) VALUES (?, ?, ?, ?, ?)')
      .run(hash(token), displayName, gender, ageRange, phone);
    return true;
  });
  if (!issued) return;
  // The link stays in an OS-private test mailbox. No email leaves the workstation.
  const outbox = join(config.dir, 'outbox');
  mkdirSync(outbox, { recursive: true, mode: 0o700 });
  try {
    writeFileSync(join(outbox, addressScope + '.txt'), [
      'DongFunda · Local review mailbox', email,
      config.origin + BDMS_ACCESS_PATH + (admin ? '?mode=admin' : member ? '?mode=member' : '') + '#token=' + token,
      'Expires: ' + new Date(deadline * 1000).toISOString()
    ].join('\n') + '\n', { encoding: 'utf8', mode: 0o600 });
  } catch (error) {
    db.prepare('DELETE FROM links WHERE hash = ?').run(hash(token));
    throw error;
  }
}

export function redeemLink(config, token, now = Math.floor(Date.now() / 1000)) {
  if (!validToken(token)) return null;
  const db = database(config.dir);
  return transaction(db, () => {
    const digest = hash(token);
    const memberLink = db.prepare('SELECT display_name, gender, age_range, phone FROM member_links WHERE hash = ?').get(digest);
    const link = db.prepare('DELETE FROM links WHERE hash = ? AND expires > ? RETURNING email').get(digest, now);
    if (!link) return null;
    const admin = isAdmin(config, link.email);
    if (memberLink?.display_name) {
      db.prepare('INSERT INTO members (email, display_name, verified_at, gender, age_range, phone) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING')
        .run(link.email, memberLink.display_name, now, memberLink.gender, memberLink.age_range, memberLink.phone);
    }
    const account = findMember(db, link.email);
    if (!admin && !account) return null;
    const learner = Boolean(account && enrolled(config, link.email));
    const session = makeToken();
    db.prepare('DELETE FROM sessions WHERE expires <= ?').run(now);
    db.prepare('INSERT INTO sessions (hash, email, expires) VALUES (?, ?, ?)').run(hash(session), link.email, now + sessionSeconds);
    return { token: session, learner, admin, memberLink: Boolean(memberLink) };
  });
}

function emailForSession(config, token, now) {
  if (!validToken(token)) return null;
  return database(config.dir).prepare('SELECT email FROM sessions WHERE hash = ? AND expires > ?').get(hash(token), now)?.email ?? null;
}

export function getMember(config, token, now = Math.floor(Date.now() / 1000)) {
  const email = emailForSession(config, token, now);
  if (!email) return null;
  const member = findMember(database(config.dir), email);
  return member ? { ...member, learner: enrolled(config, email) } : null;
}

/** @returns {{ display_name: string, email: string, verified_at: number, gender: string | null, age_range: string | null, phone: string | null }[] | null} */
export function listMembersForAdmin(config, token, now = Math.floor(Date.now() / 1000)) {
  const email = emailForSession(config, token, now);
  if (!email || !isAdmin(config, email)) return null;
  return database(config.dir)
    .prepare('SELECT display_name, email, verified_at, gender, age_range, phone FROM members ORDER BY verified_at DESC, email ASC').all();
}

/** @returns {{ email: string, display_name: string, verified: number }[] | null} */
export function listCourseRoster(config, token, now = Math.floor(Date.now() / 1000)) {
  if (!canManageCourseRoster(config, token, now)) return null;
  return database(config.dir).prepare(`
    SELECT c.email, c.display_name, (m.email IS NOT NULL) AS verified
    FROM course_enrollments c LEFT JOIN members m ON m.email = c.email
    ORDER BY c.added_at DESC, c.display_name, c.email`).all();
}

export function canManageCourseRoster(config, token, now = Math.floor(Date.now() / 1000)) {
  const email = emailForSession(config, token, now);
  return Boolean(email && isAdmin(config, email));
}

/** @param {{email: string, name: string}[]} rows */
export function addCourseEnrollments(config, token, rows, now = Math.floor(Date.now() / 1000)) {
  if (!canManageCourseRoster(config, token, now)) return null;
  const db = database(config.dir);
  return transaction(db, () => {
    const insert = db.prepare('INSERT OR IGNORE INTO course_enrollments (email, display_name, added_at) VALUES (?, ?, ?)');
    const fillName = db.prepare("UPDATE course_enrollments SET display_name = ? WHERE email = ? AND display_name = ''");
    let added = 0;
    let updated = 0;
    for (const row of rows) {
      if (insert.run(row.email, row.name, now).changes) added++;
      else if (fillName.run(row.name, row.email).changes) updated++;
    }
    return { added, updated, duplicates: rows.length - added - updated };
  });
}

export function logOut(config, token) {
  if (validToken(token)) database(config.dir).prepare('DELETE FROM sessions WHERE hash = ?').run(hash(token));
}
