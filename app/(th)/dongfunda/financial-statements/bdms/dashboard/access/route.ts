import { NextRequest, NextResponse } from 'next/server';
import { BDMS_ACCESS_PATH, BDMS_DASHBOARD_PATH, BDMS_STATEMENTS_PATH, DONGFUNDA_MEMBERS_ADMIN_PATH, DONGFUNDA_MEMBERS_PATH } from '@/lib/dongfunda/bdms-access';
import { memberNavigation, readReviewForm, reviewAccountPage, reviewHeaders, reviewHtml } from '@/lib/dongfunda/bdms-review-response';
import { emailAddress, legacySessionCookie, logOut, redeemLink, requestLink, memberConfig, sessionCookie, sessionPath, sessionSeconds } from '@/lib/dongfunda/member-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const errors: Record<string, string> = {
  'requested': 'หากอีเมลตรงตามเงื่อนไขของหน้านี้ จะได้รับลิงก์ในกล่องอีเมลทดสอบ',
  'expired': 'ลิงก์ใช้งานไม่ได้ กรุณาขอลิงก์ใหม่',
  'email': 'กรุณากรอกอีเมลที่ถูกต้อง',
  'unavailable': 'ขอลิงก์ไม่ได้ในขณะนี้ กรุณาลองอีกครั้ง',
};

const redirectLocal = (origin: string, path: string) =>
  NextResponse.redirect(new URL(path, origin), { status: 303, headers: reviewHeaders });

function signInMode(value: string | null) {
  return value === 'admin' || value === 'member' ? value : '';
}

function loginPage(message: string, mode: ReturnType<typeof signInMode>, preview: boolean) {
  const title = mode === 'admin' ? 'เข้าสู่ระบบผู้ดูแล DongFunda'
    : mode === 'member' ? 'เข้าสู่ระบบสมาชิก DongFunda' : 'สำหรับผู้เรียน DongFunda';
  const instructions = mode === 'admin' ? 'ใช้อีเมลที่ได้รับสิทธิ์ดูรายชื่อสมาชิก'
    : mode === 'member' ? 'ใช้อีเมลที่สมัครสมาชิกเว็บไซต์' : 'สมัครสมาชิกเว็บไซต์และยืนยันด้วยอีเมลเดียวกับที่ลงทะเบียนคอร์สหุ้น DongFunda';
  const modeField = mode ? `<input type="hidden" name="mode" value="${mode}">` : '';
  return reviewAccountPage(title, `
      ${mode === 'member' ? memberNavigation('login') : ''}
      <p>${instructions}</p>
      ${preview ? '<p class="brand">เวอร์ชันทดสอบในเครื่อง · ใช้กล่องอีเมลทดสอบ</p>' : ''}
      ${message ? '<p role="status">' + message + '</p>' : ''}
      <form method="post" id="email-form">
        <input type="hidden" name="intent" value="request">
        ${modeField}
        <label>อีเมล <input type="email" name="email" maxlength="254" autocomplete="email" required></label>
        <button type="submit">ขอลิงก์เข้าสู่ระบบ</button>
      </form>
      <form method="post" id="confirmation-form" hidden>
        <input type="hidden" name="intent" value="verify">
        ${modeField}
        <input type="hidden" name="token">
        <button type="submit">ยืนยันอีเมลและเข้าสู่ระบบ</button>
      </form>
      ${mode === 'member' ? '<a href="/dongfunda">กลับหน้า DongFunda</a>' :
        `<div class="links"><a href="${DONGFUNDA_MEMBERS_PATH}">สมัครสมาชิกเว็บไซต์</a><a href="${BDMS_STATEMENTS_PATH}">กลับหน้างบการเงิน BDMS</a></div>`}
  `, `
    <script>
      const token = new URLSearchParams(location.hash.slice(1)).get('token');
      if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) {
        history.replaceState(null, '', location.pathname + location.search);
        const confirmation = document.getElementById('confirmation-form');
        confirmation.elements.token.value = token;
        document.getElementById('email-form').hidden = true;
        confirmation.hidden = false;
      }
    </script>
  `);
}

export function GET(request: NextRequest) {
  const config = memberConfig();
  if (!config) return reviewHtml('สำหรับผู้เรียน DongFunda', '<main style="color:white;padding:24px">ระบบผู้เรียนยังไม่เปิดในสภาพแวดล้อมนี้</main>', 503);
  const status = request.nextUrl.searchParams.get('status');
  const mode = signInMode(request.nextUrl.searchParams.get('mode')) || (config.preview ? '' : 'member');
  // URL fragments never reach the server; an existing session must not
  // redirect a confirmation link before the browser can read its token.
  const message = status === 'requested' && !config.preview
    ? 'หากอีเมลนี้มีสิทธิ์เข้าสู่ระบบ จะได้รับลิงก์ในกล่องอีเมล'
    : status === 'requested' && mode === 'admin'
    ? 'หากอีเมลมีสิทธิ์ผู้ดูแล จะได้รับลิงก์ในกล่องอีเมลทดสอบ'
    : status && Object.hasOwn(errors, status) ? errors[status] : '';
  return loginPage(message, mode, Boolean(config.preview));
}

export async function POST(request: NextRequest) {
  const config = memberConfig();
  if (!config) return new Response(null, { status: 503, headers: reviewHeaders });
  const form = await readReviewForm(request, config.origin);
  if (form instanceof Response) return form;
  const mode = signInMode(form.get('mode')) || (config.preview ? '' : 'member');
  const status = (key: string) => redirectLocal(config.origin, BDMS_ACCESS_PATH + '?status=' + key + (mode ? '&mode=' + mode : ''));

  switch (form.get('intent')) {
    case 'request': {
      const email = emailAddress(form.get('email'));
      if (!email) return status('email');
      try {
        await requestLink(config, email, { member: mode === 'member', admin: mode === 'admin' });
        return status('requested');
      } catch {
        return status('unavailable');
      }
    }
    case 'verify': {
      const session = await redeemLink(config, form.get('token'));
      if (!session) return status('expired');
      const destination = mode === 'admin' && session.admin ? DONGFUNDA_MEMBERS_ADMIN_PATH
        : session.learner && !session.memberLink ? BDMS_DASHBOARD_PATH : DONGFUNDA_MEMBERS_PATH;
      const response = redirectLocal(config.origin, destination);
      response.cookies.set(sessionCookie, session.token, {
        httpOnly: true, sameSite: 'lax', secure: new URL(config.origin).protocol === 'https:',
        path: sessionPath, maxAge: sessionSeconds,
      });
      return response;
    }
    case 'logout': {
      await logOut(config, request.cookies.get(sessionCookie)?.value);
      if (config.preview) await logOut(config, request.cookies.get(legacySessionCookie)?.value);
      const destination = mode === 'admin' ? BDMS_ACCESS_PATH + '?mode=admin'
        : mode === 'member' ? DONGFUNDA_MEMBERS_PATH : BDMS_STATEMENTS_PATH;
      const response = redirectLocal(config.origin, destination);
      response.cookies.set(sessionCookie, '', { path: sessionPath, maxAge: 0, httpOnly: true, sameSite: 'lax' });
      response.cookies.set(legacySessionCookie, '', { path: BDMS_DASHBOARD_PATH, maxAge: 0, httpOnly: true, sameSite: 'lax' });
      return response;
    }
    default:
      return new Response(null, { status: 400, headers: reviewHeaders });
  }
}
