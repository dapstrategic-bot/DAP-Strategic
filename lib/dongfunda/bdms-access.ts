export const BDMS_STATEMENTS_PATH = '/dongfunda/financial-statements/bdms';
export const BDMS_DASHBOARD_PATH = BDMS_STATEMENTS_PATH + '/dashboard';
export const BDMS_ACCESS_PATH = BDMS_DASHBOARD_PATH + '/access';
export const DONGFUNDA_MEMBERS_PATH = '/dongfunda/members';
export const HELTH_DASHBOARD_PATH = '/dongfunda/members/healthcare';
export const DONGFUNDA_MEMBER_LOGIN_PATH = BDMS_ACCESS_PATH + '?mode=member';
export const HELTH_LOGIN_PATH = BDMS_ACCESS_PATH + '?mode=healthcare';
export const DONGFUNDA_MEMBERS_ADMIN_PATH = DONGFUNDA_MEMBERS_PATH + '/admin';
export const DONGFUNDA_COURSE_ROSTER_PATH = DONGFUNDA_MEMBERS_ADMIN_PATH + '/course-roster';

export function membershipPreviewEnabled() {
  const origin = process.env.DONGFUNDA_LEARNER_ORIGIN ?? '';
  return process.env.DONGFUNDA_LOCAL_REVIEW === 'true' &&
    process.env.DONGFUNDA_LEARNER_DELIVERY === 'local-outbox' &&
    /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(origin);
}

export const DONGFUNDA_PRODUCTION_ORIGIN = 'https://www.dap.co.th';

export function membershipProductionEnabled() {
  return process.env.DONGFUNDA_MEMBERS_ENABLED === 'true' &&
    Boolean(process.env.DATABASE_URL && process.env.DONGFUNDA_RESEND_API_KEY && process.env.DONGFUNDA_EMAIL_FROM);
}

export function membershipEnabled() {
  return membershipPreviewEnabled() || membershipProductionEnabled();
}

export function learnerDashboardEnabled() {
  return membershipPreviewEnabled() ||
    (membershipProductionEnabled() && Boolean(process.env.DONGFUNDA_BDMS_DASHBOARD_GZIP));
}
