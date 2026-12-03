import { NextRequest, NextResponse } from 'next/server';
import { BDMS_ACCESS_PATH, DONGFUNDA_COURSE_ROSTER_PATH, DONGFUNDA_MEMBERS_ADMIN_PATH } from '@/lib/dongfunda/bdms-access';
import { addCourseEnrollments, canManageCourseRoster, emailAddress, listCourseRoster, memberConfig, sessionCookie } from '@/lib/dongfunda/member-store';
import { escapeReviewText, readReviewForm, reviewAccountPage, reviewHeaders, reviewHtml } from '@/lib/dongfunda/bdms-review-response';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const signInPath = BDMS_ACCESS_PATH + '?mode=admin';
const maxRows = 250;
const maxText = 24000;

function enrollment(name: string, email: string) {
  const normalizedName = name.trim().normalize('NFC');
  const normalizedEmail = emailAddress(email);
  if (!normalizedName || normalizedName.length > 201 || /[\u0000-\u001F\u007F]/.test(normalizedName) || !normalizedEmail) {
    return null;
  }
  return { name: normalizedName, email: normalizedEmail };
}

function enrollmentRows(input: string) {
  const lines = input.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
  const rows = [];
  let first = true;
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    const cells = line.includes('\t') ? line.split('\t') :
      line.match(/^\s*("(?:[^"]|"")*"|[^",]*),\s*("(?:[^"]|"")*"|[^",]*)\s*$/)?.slice(1);
    if (!cells || cells.length !== 2) return { line: index + 1 };
    const [name, email] = cells.map(cell => cell.trim().replace(/^"(.*)"$/, '$1').replaceAll('""', '"'));
    const isHeader = first && ['email', 'อีเมล'].includes(email.toLowerCase());
    first = false;
    if (isHeader) continue;
    const row = enrollment(name, email);
    if (!row) return { line: index + 1 };
    rows.push(row);
  }
  return { rows };
}

const denied = () => reviewHtml('ต้องใช้สิทธิ์ผู้ดูแล', `<main style="padding:24px;color:#f2f5fc">
    <h1>ต้องใช้สิทธิ์ผู้ดูแล</h1><a style="color:#ead387" href="${signInPath}">เข้าสู่ระบบผู้ดูแล</a></main>`, 403);

export async function GET(request: NextRequest) {
  const config = memberConfig();
  if (!config) return new Response(null, { status: 404, headers: reviewHeaders });
  const token = request.cookies.get(sessionCookie)?.value;
  if (!token) return NextResponse.redirect(new URL(signInPath, config.origin), { status: 303, headers: reviewHeaders });
  const roster = await listCourseRoster(config, token);
  if (!roster) return denied();
  const params = request.nextUrl.searchParams;
  const number = (key: string) => Number(params.get(key)?.match(/^\d{1,5}$/)?.[0] ?? 0);
  const messages: Record<string, string> = {
    saved: `เพิ่ม ${number('added')} รายชื่อ · เติมชื่อเดิม ${number('updated')} รายชื่อ · อีเมลซ้ำ ${number('duplicates')} รายชื่อ`,
    invalid: 'กรุณากรอกชื่อและอีเมลให้ถูกต้อง',
    row: `กรุณาตรวจชื่อ อีเมล และจำนวนคอลัมน์ในบรรทัดที่ ${number('line')} แล้วนำเข้าอีกครั้ง`,
    limit: `กรุณาใส่ข้อมูลอย่างน้อย 1 รายชื่อ และไม่เกิน ${maxRows} รายชื่อต่อครั้ง`,
  };
  const result = params.get('result') ?? '';
  const message = Object.hasOwn(messages, result) ? messages[result] : '';
  const rows = roster.map(row => `<tr><td>${escapeReviewText(row.display_name || 'ยังไม่ระบุชื่อ')}</td>
    <td>${escapeReviewText(row.email)}</td><td>${row.verified ? 'เข้า Dashboard ได้' : 'รอยืนยันอีเมลสมาชิก'}</td></tr>`).join('');

  return reviewAccountPage('ทะเบียนผู้สมัครคอร์ส DongFunda', `
    <style>
      main { max-width:56rem; }
      .entry-panels { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr)); gap:14px; margin-top:16px; }
      .entry-panels section { padding:14px; border:1px solid #2c3d56; border-radius:9px; }
      h2 { margin:0; font-size:1.15rem; }
      form { margin-bottom:0; }
      textarea { padding:9px; width:100%; box-sizing:border-box; color:inherit; background:#0c1220; font:inherit; border:1px solid #43516a; border-radius:7px; }
      .result { margin-top:14px; padding:10px 12px; background:#24344c; color:#f2f5fc; border-radius:7px; }
      .roster { margin-top:22px; }
      table { width:100%; border-collapse:collapse; }
      th,td { text-align:left; padding:9px 6px; border-bottom:1px solid #2c3d56; overflow-wrap:anywhere; }
      td { vertical-align:top; }
      @media(max-width:500px) { th,td { font-size:13px; } }
    </style>
    <p>ใช้ทะเบียนนี้ตรวจสิทธิ์ผู้ที่ยืนยันบัญชีสมาชิกเว็บไซต์ด้วยอีเมลเดียวกัน</p>
    <a href="${DONGFUNDA_MEMBERS_ADMIN_PATH}">กลับรายชื่อสมาชิกเว็บไซต์</a>
    ${message ? `<p class="result" role="status">${message}</p>` : ''}
    <div class="entry-panels">
      <section><h2>เพิ่มทีละคน</h2><form method="post">
        <input type="hidden" name="intent" value="add">
        <label>ชื่อ - นามสกุล <input name="name" maxlength="201" required></label>
        <label>อีเมลที่สมัครคอร์ส <input type="email" name="email" maxlength="254" required></label>
        <button type="submit">เพิ่มเข้าทะเบียน</button>
      </form></section>
      <section><h2>นำเข้าหลายรายชื่อ</h2><form method="post">
        <input type="hidden" name="intent" value="import">
        <p>ใช้ CSV แบบ UTF-8 หรือวางสองคอลัมน์จาก Excel เรียงชื่อ - นามสกุล แล้วตามด้วยอีเมล</p>
        <label id="file-control" hidden>เลือกไฟล์ CSV <input type="file" id="csv-file" accept=".csv,text/csv"></label>
        <p id="file-status" role="status" hidden></p>
        <label>รายชื่อและอีเมล <textarea name="rows" id="csv-rows" rows="5" maxlength="${maxText}" required></textarea></label>
        <button type="submit">นำเข้ารายชื่อ</button>
      </form></section>
    </div>
    <section class="roster">
      <h2>รายชื่อในทะเบียน (${roster.length.toLocaleString('th-TH')})</h2>
      ${rows ? `<table><thead><tr><th scope="col">ชื่อ - นามสกุล</th><th scope="col">อีเมล</th><th scope="col">สิทธิ์ Dashboard</th></tr></thead>
      <tbody>${rows}</tbody></table>` : '<p>ยังไม่มีรายชื่อในทะเบียน</p>'}
    </section>
  `, `<script>
    const fileInput = document.getElementById('csv-file');
    const rows = document.getElementById('csv-rows');
    const status = document.getElementById('file-status');
    document.getElementById('file-control').hidden = false;
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;
      try {
        if (file.size > ${maxText * 4}) throw new Error();
        const text = await file.text();
        if (text.length > rows.maxLength) throw new Error();
        rows.value = text;
        status.textContent = 'อ่านไฟล์แล้ว ตรวจข้อมูลแล้วกดนำเข้ารายชื่อ';
      } catch {
        status.textContent = 'อ่านไฟล์ไม่ได้หรือไฟล์มีขนาดใหญ่เกินไป';
      }
      status.hidden = false;
    });
  </script>`);
}

export async function POST(request: NextRequest) {
  const config = memberConfig();
  if (!config) return new Response(null, { status: 404, headers: reviewHeaders });
  const token = request.cookies.get(sessionCookie)?.value;
  if (!await canManageCourseRoster(config, token)) return denied();
  const form = await readReviewForm(request, config.origin, 220000);
  if (form instanceof Response) return form;
  const redirect = (result: string, extra: Record<string, string> = {}) => {
    const url = new URL(DONGFUNDA_COURSE_ROSTER_PATH, config.origin);
    url.search = new URLSearchParams({ result, ...extra }).toString();
    return NextResponse.redirect(url, { status: 303, headers: reviewHeaders });
  };
  const intent = form.get('intent');
  const row = intent === 'add' ? enrollment(form.get('name') ?? '', form.get('email') ?? '') : null;
  if (intent !== 'add' && intent !== 'import') return new Response(null, { status: 400, headers: reviewHeaders });
  if (intent === 'add' && !row) return redirect('invalid');
  const input = form.get('rows') ?? '';
  if (!row && input.length > maxText) return redirect('limit');
  const parsed = row ? { rows: [row] } : enrollmentRows(input);
  if ('line' in parsed) return redirect('row', { line: String(parsed.line) });
  if (!parsed.rows?.length || parsed.rows.length > maxRows) return redirect('limit');
  const counts = await addCourseEnrollments(config, token, parsed.rows);
  if (!counts) return denied();
  return redirect('saved', {
    added: String(counts.added), updated: String(counts.updated), duplicates: String(counts.duplicates),
  });
}
