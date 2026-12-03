// Audited consolidated figures for FY2567 and FY2568, in million THB.
export const annualHighlights = [
  ['revenue', 109587.612476, 113385.87072],
  ['profit', 15987.009991, 15848.215386],
  ['cash', 22957.778087, 23354.917956],
  ['assets', 151514.071956, 157961.089575],
  ['liabilities', 47587.557821, 47952.315654],
] as const;

export const bdmsHighlightCopy = {
  th: {
    revenue: 'รายได้รวม',
    profit: 'กำไรสุทธิส่วนของผู้ถือหุ้นบริษัทใหญ่',
    cash: 'กระแสเงินสดสุทธิจากการดำเนินงาน',
    assets: 'สินทรัพย์รวม',
    liabilities: 'หนี้สินรวม',
    highlights: 'ตัวเลขสำคัญจากงบการเงินปี 2568',
    highlightPeriod: 'งบการเงินรวม · ล้านบาท · เทียบปี 2567',
    reportLink: '56-1 One Report ของ BDMS',
    revenueBasis: 'รายได้รวมในส่วนนี้รวมรายได้ทางการเงิน',
    anchor: 'ตัวเลขการเงิน',
    dashboard: 'สำหรับผู้เรียน DongFunda',
    dashboardEntry: 'เข้าสู่ระบบเพื่อดู Dashboard เชิงลึกของ BDMS',
  },
  en: {
    revenue: 'Total revenue',
    profit: 'Net profit attributable to owners',
    cash: 'Net cash from operating activities',
    assets: 'Total assets',
    liabilities: 'Total liabilities',
    highlights: '2025 financial highlights',
    highlightPeriod: 'Consolidated · Million THB · Compared with 2024',
    reportLink: 'BDMS 56-1 One Report',
    revenueBasis: 'Total revenue in this section includes finance income.',
    anchor: 'Financial highlights',
    dashboard: 'For DongFunda learners',
    dashboardEntry: 'Sign in to access the in-depth BDMS dashboard',
  },
} as const;

export const bdmsHighlightTranslations = Object.fromEntries(
  (Object.keys(bdmsHighlightCopy.th) as (keyof typeof bdmsHighlightCopy.th)[]).map(
    key => [bdmsHighlightCopy.th[key], bdmsHighlightCopy.en[key]],
  ),
);
