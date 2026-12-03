import { BDMS_DASHBOARD_PATH, learnerDashboardEnabled } from './bdms-access';

export function addBdmsDashboardEntry(html: string, locale: 'th' | 'en' = 'th') {
  if (!learnerDashboardEnabled()) return html;
  const href = locale === 'en' ? '/en' + BDMS_DASHBOARD_PATH : BDMS_DASHBOARD_PATH;
  const label = locale === 'en' ? 'For DongFunda learners' : 'สำหรับผู้เรียน DongFunda';
  const caption = locale === 'en'
    ? 'Sign in to access the in-depth BDMS dashboard'
    : 'เข้าสู่ระบบเพื่อดู Dashboard เชิงลึกของ BDMS';
  const marker = '<div class="period-sentinel"';
  const entry = `<section class="finance-source" aria-label="${label}"><p>${caption}</p><a class="gold-button" href="${href}">${label}</a></section>`;
  return html.replace(marker, entry + marker);
}
