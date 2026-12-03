import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { NextRequest, NextResponse } from 'next/server';
import { BDMS_ACCESS_PATH, BDMS_STATEMENTS_PATH, DONGFUNDA_MEMBER_LOGIN_PATH, DONGFUNDA_MEMBERS_PATH, learnerDashboardEnabled } from '@/lib/dongfunda/bdms-access';
import { reviewHeaders, reviewHtml } from '@/lib/dongfunda/bdms-review-response';
import { getMember, legacySessionCookie, memberConfig, sessionCookie } from '@/lib/dongfunda/member-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const config = memberConfig();
  if (!config || !learnerDashboardEnabled()) return new Response(null, { status: 404, headers: reviewHeaders });
  const session = request.cookies.get(sessionCookie)?.value ??
    (config.preview ? request.cookies.get(legacySessionCookie)?.value : undefined);
  const member = await getMember(config, session);
  if (!member?.learner) {
    if (member && !config.preview) return reviewHtml('สำหรับผู้เรียน DongFunda', `<main style="padding:24px;color:white">
      <h1>สำหรับผู้เรียน DongFunda</h1><p>บัญชีนี้ยังไม่มีอีเมลที่ตรงกับทะเบียนผู้สมัครคอร์สหุ้น</p>
      <a style="color:#ead387" href="${DONGFUNDA_MEMBERS_PATH}">กลับหน้าบัญชีสมาชิก</a></main>`, 403);
    const loginPath = config.preview ? BDMS_ACCESS_PATH : DONGFUNDA_MEMBER_LOGIN_PATH;
    return NextResponse.redirect(new URL(loginPath, config.origin), { status: 303, headers: reviewHeaders });
  }
  try {
    const reviewedDashboard = config.preview ? await readFile(config.preview.dashboardPath, 'utf8')
      : gunzipSync(Buffer.from(process.env.DONGFUNDA_BDMS_DASHBOARD_GZIP ?? '', 'base64'), { maxOutputLength: 1024 * 1024 }).toString('utf8');
    if (!reviewedDashboard.trimStart().startsWith('<div id="df-student-mockup"')) throw new Error('Unexpected dashboard artifact');
    const controls = `<div style="background:#131e30;color:#a9b8ce;padding:12px 24px;display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;font:14px Tahoma,sans-serif">
      <span>${config.preview ? 'เวอร์ชันทดสอบในเครื่อง · ' : ''}<a href="${BDMS_STATEMENTS_PATH}" style="color:#ead387">กลับหน้างบการเงิน BDMS</a></span>
      <form method="post" action="${BDMS_ACCESS_PATH}"><input type="hidden" name="intent" value="logout"><button type="submit" style="background:#ead387;color:#141d2d;border:0;border-radius:5px;padding:6px 9px">ออกจากระบบ</button></form>
    </div>`;
    return reviewHtml('Dashboard BDMS สำหรับผู้เรียน DongFunda', controls + reviewedDashboard.replace(
      'สิทธิ์ผู้เรียนคอร์สหุ้นต้นรอบ', 'สำหรับผู้เรียน DongFunda',
    ));
  } catch {
    return reviewHtml('Dashboard BDMS สำหรับผู้เรียน DongFunda', '<main style="color:white;padding:24px">เปิด Dashboard ไม่ได้ในขณะนี้</main>', 503);
  }
}
