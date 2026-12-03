import { NextRequest, NextResponse } from 'next/server';
import { BDMS_ACCESS_PATH, BDMS_DASHBOARD_PATH, DONGFUNDA_MEMBERS_PATH, learnerDashboardEnabled } from '@/lib/dongfunda/bdms-access';
import { escapeReviewText, memberNavigation, readReviewForm, reviewAccountPage, reviewHeaders } from '@/lib/dongfunda/bdms-review-response';
import { emailAddress, getMember, requestLink, memberConfig, sessionCookie } from '@/lib/dongfunda/member-store';
import { ageRangeOptions, demographicLabel, genderOptions } from '@/lib/dongfunda/member-demographics';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const messages: Record<string, string> = {
  requested: 'ตรวจกล่องอีเมลทดสอบเพื่อเปิดลิงก์ยืนยัน ระบบจะสร้างบัญชีเมื่อยืนยันอีเมลแล้ว',
  invalid: 'กรุณากรอกชื่อ นามสกุล และอีเมลให้ครบถ้วน',
  phone: 'กรุณากรอกเบอร์โทรเป็นตัวเลข 7–15 หลัก และใส่ + นำหน้าได้หากใช้รหัสประเทศ',
  demographics: 'กรุณาเลือกเพศและช่วงอายุจากรายการให้ครบ',
  unavailable: 'เตรียมลิงก์ยืนยันไม่ได้ในขณะนี้ กรุณาลองอีกครั้ง',
};

function demographicOptions(options: Record<string, string>, prompt: string) {
  return `<option value="" selected disabled>${prompt}</option>` + Object.entries(options)
    .map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
}

export async function GET(request: NextRequest) {
  const config = memberConfig();
  if (!config) return new Response(null, { status: 404, headers: reviewHeaders });
  const member = await getMember(config, request.cookies.get(sessionCookie)?.value);
  if (member) {
    const verified = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium' })
      .format(member.verified_at * 1000);
    return reviewAccountPage('บัญชีสมาชิก DongFunda', `
      <dl>
        <dt>ชื่อ - นามสกุล</dt><dd>${escapeReviewText(member.display_name)}</dd>
        <dt>อีเมลที่ยืนยันแล้ว</dt><dd>${escapeReviewText(member.email)}</dd>
        <dt>เบอร์โทรติดต่อ</dt><dd>${escapeReviewText(member.phone ?? 'ไม่ระบุ')}</dd>
        <dt>วันที่สมัคร</dt><dd>${verified}</dd>
        <dt>เพศ</dt><dd>${demographicLabel(genderOptions, member.gender)}</dd>
        <dt>ช่วงอายุ</dt><dd>${demographicLabel(ageRangeOptions, member.age_range)}</dd>
      </dl>
      ${member.learner && learnerDashboardEnabled()
        ? `<p><a href="${BDMS_DASHBOARD_PATH}">สำหรับผู้เรียน DongFunda · เปิด Dashboard BDMS</a></p>`
        : '<p>ใช้บัญชีนี้ดูข้อมูลสาธารณะของ DongFunda ได้ สิทธิ์ Dashboard เชิงลึกเปิดผ่านทะเบียนผู้เรียนคอร์ส</p>'}
      <form method="post" action="${BDMS_ACCESS_PATH}">
        <input type="hidden" name="intent" value="logout"><input type="hidden" name="mode" value="member">
        <button type="submit">ออกจากระบบ</button>
      </form>
      <a href="/dongfunda">กลับหน้า DongFunda</a>
    `);
  }
  const status = request.nextUrl.searchParams.get('status');
  const message = status === 'requested' && !config.preview
    ? 'ตรวจกล่องอีเมลเพื่อเปิดลิงก์ยืนยัน ระบบจะสร้างบัญชีเมื่อยืนยันอีเมลแล้ว'
    : status && Object.hasOwn(messages, status) ? messages[status] : '';
  return reviewAccountPage('สมัครสมาชิก DongFunda', `
    ${memberNavigation('signup')}
    <p>หากลงทะเบียนคอร์สหุ้นแล้ว ให้ใช้อีเมลเดียวกับที่สมัครคอร์ส</p>
    ${config.preview ? '<p class="brand">เวอร์ชันทดสอบในเครื่อง · ใช้กล่องอีเมลทดสอบ</p>' : ''}
    ${message ? '<p role="status">' + message + '</p>' : ''}
    <form method="post">
      <p><span class="brand">*</span> กรุณากรอกข้อมูลในช่องที่มีเครื่องหมายนี้</p>
      <label><span>ชื่อ <span class="brand" aria-hidden="true">*</span></span>
        <input name="name" maxlength="100" autocomplete="given-name" pattern=".*\\S.*" required></label>
      <label><span>นามสกุล <span class="brand" aria-hidden="true">*</span></span>
        <input name="surname" maxlength="100" autocomplete="family-name" pattern=".*\\S.*" required></label>
      <label><span>อีเมล <span class="brand" aria-hidden="true">*</span></span>
        <input type="email" name="email" maxlength="254" autocomplete="email" required></label>
      <label><span>เบอร์โทรติดต่อ <span class="brand" aria-hidden="true">*</span></span>
        <input type="tel" name="phone" maxlength="32" autocomplete="tel" required></label>
      <label><span>เพศ <span class="brand" aria-hidden="true">*</span></span>
        <select name="gender" required>${demographicOptions(genderOptions, 'เลือกเพศ')}</select></label>
      <label><span>ช่วงอายุ <span class="brand" aria-hidden="true">*</span></span>
        <select name="ageRange" required>${demographicOptions(ageRangeOptions, 'เลือกช่วงอายุ')}</select></label>
      <p>ระบบใช้ชื่อ นามสกุล และอีเมลเพื่อจัดการบัญชีและตรวจสิทธิ์ผู้เรียน เบอร์โทรใช้สำหรับติดต่อเกี่ยวกับบัญชีหรือคอร์ส ส่วนเพศและช่วงอายุใช้ดูภาพรวมสมาชิก DongFunda</p>
      <button type="submit">สมัครสมาชิกและขอลิงก์ยืนยัน</button>
    </form>
    <a href="/dongfunda">กลับหน้า DongFunda</a>
  `);
}

export async function POST(request: NextRequest) {
  const config = memberConfig();
  if (!config) return new Response(null, { status: 404, headers: reviewHeaders });
  const form = await readReviewForm(request, config.origin);
  if (form instanceof Response) return form;
  const email = emailAddress(form.get('email'));
  const name = form.get('name')?.normalize('NFC').trim();
  const surname = form.get('surname')?.normalize('NFC').trim();
  const phoneInput = form.get('phone')?.trim() ?? '';
  const phone = phoneInput.replace(/[๐-๙]/g, digit => String(digit.charCodeAt(0) - '๐'.charCodeAt(0)))
    .replace(/[ ()-]/g, '');
  const gender = form.get('gender') || null;
  const ageRange = form.get('ageRange') || null;
  const status = (key: string) => NextResponse.redirect(
    new URL(DONGFUNDA_MEMBERS_PATH + '?status=' + key, config.origin),
    { status: 303, headers: reviewHeaders },
  );
  if (!email || !name || !surname || name.length > 100 || surname.length > 100 ||
      /[\u0000-\u001F\u007F]/.test(name + surname)) return status('invalid');
  if (phoneInput.length > 32 || !/^\+?[0-9]{7,15}$/.test(phone)) return status('phone');
  if (!gender || !ageRange || !Object.hasOwn(genderOptions, gender) || !Object.hasOwn(ageRangeOptions, ageRange)) {
    return status('demographics');
  }
  try {
    await requestLink(config, email, { member: true, displayName: `${name} ${surname}`, gender, ageRange, phone });
    return status('requested');
  } catch {
    return status('unavailable');
  }
}
