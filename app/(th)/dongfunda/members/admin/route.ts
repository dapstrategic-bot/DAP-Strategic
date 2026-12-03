import { NextRequest, NextResponse } from 'next/server';
import { BDMS_ACCESS_PATH, DONGFUNDA_COURSE_ROSTER_PATH } from '@/lib/dongfunda/bdms-access';
import { listMembersForAdmin, memberConfig, sessionCookie } from '@/lib/dongfunda/member-store';
import { escapeReviewText, reviewHeaders, reviewHtml } from '@/lib/dongfunda/bdms-review-response';
import { ageRangeOptions, demographicLabel, genderOptions, unspecifiedDemographic } from '@/lib/dongfunda/member-demographics';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const signInPath = BDMS_ACCESS_PATH + '?mode=admin';
const signupDate = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeZone: 'Asia/Bangkok' });

function demographicSummary(title: string, options: Record<string, string>, values: (string | null)[]) {
  const counts = new Map([...Object.values(options), unspecifiedDemographic].map(label => [label, 0]));
  for (const value of values) {
    const label = demographicLabel(options, value);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const items = Array.from(counts, ([label, count]) => `<div><dt>${label}</dt><dd>${count.toLocaleString('th-TH')}</dd></div>`);
  return `<section class="panel summary"><h2>${title}</h2><dl>${items.join('')}</dl></section>`;
}

export async function GET(request: NextRequest) {
  const config = memberConfig();
  if (!config) return new Response(null, { status: 404, headers: reviewHeaders });
  const token = request.cookies.get(sessionCookie)?.value;
  if (!token) {
    return NextResponse.redirect(new URL(signInPath, config.origin), { status: 303, headers: reviewHeaders });
  }
  const members = await listMembersForAdmin(config, token);
  if (!members) {
    return reviewHtml('ต้องใช้สิทธิ์ผู้ดูแล', `<main style="padding:24px;color:#f2f5fc;font-family:Tahoma,sans-serif">
      <h1>ต้องใช้สิทธิ์ผู้ดูแล</h1><p>กรุณาเข้าสู่ระบบด้วยอีเมลที่ได้รับสิทธิ์ดูรายชื่อสมาชิก</p>
      <a style="color:#ead387" href="${signInPath}">เข้าสู่ระบบผู้ดูแล</a></main>`, 403);
  }
  const rows = members.map(({ display_name, email, verified_at, gender, age_range, phone }) => {
    const date = new Date(verified_at * 1000);
    return `<tr><td>${escapeReviewText(display_name)}</td><td>${escapeReviewText(email)}</td><td>${escapeReviewText(phone ?? 'ไม่ระบุ')}</td>
      <td><time datetime="${date.toISOString()}">${signupDate.format(date)}</time></td>
      <td>${demographicLabel(genderOptions, gender)}</td><td>${demographicLabel(ageRangeOptions, age_range)}</td></tr>`;
  }).join('');
  return reviewHtml('รายชื่อสมาชิกเว็บไซต์', `
    <style>
      body { color-scheme:dark; color:#f2f5fc; font:16px/1.55 "Leelawadee UI",Tahoma,system-ui,sans-serif; }
      main { max-width:64rem; margin:clamp(24px,7vh,84px) auto; padding:0 clamp(16px,4vw,36px); }
      header { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; margin-bottom:28px; }
      .brand { color:#ead387; font-weight:700; }
      header a { color:#ead387; }
      h1 { font-size:clamp(1.7rem,4vw,2.3rem); margin:8px 0; }
      p { color:#b6c3d7; margin:0; }
      button { color:#f2f5fc; border:1px solid #43516a; background:#162135; border-radius:8px; padding:9px 14px; font:inherit; cursor:pointer; }
      .panel { border:1px solid #2c3d56; background:#121d30; border-radius:14px; overflow:hidden; }
      .summaries { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr)); gap:14px; margin-bottom:20px; }
      .summary { padding:14px 20px; }
      h2 { font-size:1.12rem; margin:0 0 8px; }
      dl { margin:0; }
      dl div { display:flex; justify-content:space-between; gap:16px; padding:4px 0; }
      dd { margin:0; color:#ead387; font-variant-numeric:tabular-nums; }
      .member-table { overflow-x:auto; }
      table { width:100%; min-width:50rem; border-collapse:collapse; table-layout:fixed; text-align:left; }
      th,td { padding:14px clamp(8px,2vw,22px); overflow-wrap:anywhere; vertical-align:top; }
      th { background:#1c2a41; color:#ead387; }
      th:nth-child(2) { width:28%; }
      tr + tr td { border-top:1px solid #2c3d56; }
      .empty { padding:20px; }
    </style>
    <main>
      <header>
        <div><div class="brand">DongFunda${config.preview ? ' · หลังบ้านทดสอบ' : ''}</div><h1>รายชื่อสมาชิกเว็บไซต์</h1>
        <p>ยืนยันอีเมลแล้ว ${members.length.toLocaleString('th-TH')} บัญชี · เรียงจากสมัครล่าสุด</p>
        <a href="${DONGFUNDA_COURSE_ROSTER_PATH}">ทะเบียนผู้สมัครคอร์ส</a></div>
        <form method="post" action="${BDMS_ACCESS_PATH}">
          <input type="hidden" name="intent" value="logout"><input type="hidden" name="mode" value="admin">
          <button type="submit">ออกจากระบบ</button>
        </form>
      </header>
      ${members.length ? `<div class="summaries">
        ${demographicSummary('จำนวนสมาชิกตามเพศ', genderOptions, members.map(member => member.gender))}
        ${demographicSummary('จำนวนสมาชิกตามช่วงอายุ', ageRangeOptions, members.map(member => member.age_range))}
      </div>` : ''}
      ${rows ? `<div class="panel member-table" tabindex="0" role="region" aria-label="ตารางรายชื่อสมาชิก"><table aria-label="รายชื่อสมาชิกที่ยืนยันอีเมลแล้ว">
        <thead><tr><th scope="col">ชื่อ - นามสกุล</th><th scope="col">อีเมล</th><th scope="col">เบอร์โทรติดต่อ</th><th scope="col">วันที่สมัคร</th><th scope="col">เพศ</th><th scope="col">ช่วงอายุ</th></tr></thead>
        <tbody>${rows}</tbody></table></div>` : '<div class="panel"><p class="empty">ยังไม่มีสมาชิกที่ยืนยันอีเมลแล้ว</p></div>'}
    </main>
  `);
}
