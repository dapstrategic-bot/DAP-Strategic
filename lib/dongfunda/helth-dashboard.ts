import 'server-only';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { reviewHtml } from './bdms-review-response';
import { DONGFUNDA_MEMBERS_PATH, DONGFUNDA_PRODUCTION_ORIGIN } from './bdms-access';
import { helthDashboardClient } from './helth-dashboard-client';
import { templates } from './approved-public/templates';
import dashboardSupport from './dashboard-support.json';
import { dongFundaFooterStyles } from './helth-footer-styles';

const homeUrl = DONGFUNDA_PRODUCTION_ORIGIN + '/dongfunda';
const logoPath = '/dongfunda-assets/r04/home/dongfunda-logo.jpg';
const footer = templates.home.match(/<footer class="dap-footer">[\s\S]*?<\/footer>/)?.[0] ?? '';

const metrics = {
  gross: { name: 'อัตรากำไรขั้นต้น', unit: '%' },
  net: { name: 'อัตรากำไรสุทธิ', unit: '%' },
  roa: { name: 'ROA', unit: '%' },
  roe: { name: 'ROE', unit: '%' },
  de: { name: 'D/E', unit: 'เท่า' },
  retained: { name: 'กำไรสะสมที่ยังไม่ได้จัดสรร', unit: 'ล้านบาท' },
};
const years = ['2564', '2565', '2566', '2567', '2568'];

type HelthStock = {
  symbol: string;
  metrics: Record<keyof typeof metrics, (number | null)[]>;
};

function loadHelthStocks(preview: boolean): HelthStock[] {
  const compressed = process.env.DONGFUNDA_HELTH_DATA_GZIP;
  const json = compressed
    ? gunzipSync(Buffer.from(compressed, 'base64')).toString('utf8')
    : preview
      ? readFileSync('lib/dongfunda/helth-financials.json', 'utf8')
      : 'null';
  const stocks: HelthStock[] | null = JSON.parse(json);
  if (!Array.isArray(stocks) || !stocks.length || !stocks.every(stock =>
    typeof stock?.symbol === 'string' && /^[A-Z0-9-]+$/.test(stock.symbol) &&
    Object.keys(metrics).every(key => {
      const values = stock.metrics?.[key as keyof typeof metrics];
      return Array.isArray(values) && values.length === years.length + 1 &&
        values.every(value => value === null || Number.isFinite(value));
    }),
  )) {
    throw new Error('HELTH financial dataset is missing or invalid.');
  }
  return stocks;
}

export function renderHelthDashboard(preview: boolean, audience: 'course' | 'youtube' | 'group' = 'course') {
  const stocks = loadHelthStocks(preview);
  const dataset = JSON.stringify({ stocks, metrics, years }).replaceAll('<', '\\u003c');
  const audienceLabel = {
    course: 'สำหรับผู้เรียน DongFunda',
    youtube: 'สำหรับสมาชิก YouTube DongFunda',
    group: 'สำหรับกลุ่ม DongFunda',
  }[audience];
  const metricOptions = Object.entries(metrics).map(([key, { name }]) => `<option value="${key}">${name}</option>`).join('');
  const stockOptions = stocks.map(({ symbol }) => `<option${symbol === 'BDMS' ? ' selected' : ''}>${symbol}</option>`).join('');
  const periodOptions = years.map((year, index) => `<option value="${index}">เต็มปี ${year}</option>`).reverse().join('');
  return reviewHtml('เปรียบเทียบหุ้นกลุ่มการแพทย์', `
  <style>
    :root {color-scheme:dark;--bg:#0d1423;--panel:#141f32;--line:#2b3a50;--text:#f2f5fa;--muted:#b9c6d9;--gold:#ead387}
    * {box-sizing:border-box}
    body {color:var(--text);font:16px/1.6 "Leelawadee UI",Tahoma,system-ui,sans-serif}
    a {color:var(--gold)}
    .shell {max-width:76rem;margin:auto;padding-inline:clamp(16px,4vw,48px)}
    main.shell {padding-block:clamp(24px,4vw,48px)}
    .site-header {background:var(--panel);border-bottom:1px solid var(--line)}
    .site-header .shell {display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px 20px;padding-block:16px}
    .brand {display:inline-flex;align-items:center;gap:12px;color:var(--text);font-weight:700;text-decoration:none;line-height:1.3}
    .brand img {width:52px;height:52px;object-fit:contain;background:white;border-radius:10px}
    .brand small {display:block;margin-top:4px;color:var(--muted);font-weight:500}
    .site-nav,.site-actions {display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px}
    .site-nav a,.site-actions a {text-decoration:none;font-weight:600}
    .site-nav a {color:var(--muted)}
    .site-nav a:hover,.site-nav a[aria-current] {color:var(--gold)}
    .site-actions {gap:8px}
    .account-link {display:inline-flex;min-height:44px;align-items:center;padding:6px 12px;border:1px solid var(--line);border-radius:8px}
    .bdms-support-actions {display:flex;align-items:stretch;flex-wrap:wrap;gap:8px}
    .bdms-support-actions a {display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:9px 14px;border-radius:9px;font-size:14px;line-height:1.4}
    .bdms-support-actions a:hover {filter:brightness(1.1)}
    .bdms-youtube-button {background:#e62117;color:#fff}
    .bdms-youtube-button svg {flex:none}
    .bdms-membership-button {background:var(--gold);color:#091423}
    .bdms-membership-label {white-space:nowrap}
    .bdms-membership-label small {display:block;font-size:12px}
    h1 {margin:6px 0 0;font-size:clamp(1.8rem,4vw,2.8rem);line-height:1.2}
    h2 {font-size:1.25rem;margin:0 0 4px}
    p {margin:0}
    .muted {color:var(--muted)}
    .controls,.stats,.charts,.details {margin-top:22px}
    .controls,.stats {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
    .controls label {display:grid;gap:5px;font-size:.95rem}
    .control-label {color:var(--gold);font-weight:700}
    .control-field {position:relative;display:block}
    .control-field select {appearance:none;width:100%;min-height:44px;background:#30291e;color:var(--text);border:2px solid var(--gold);border-radius:8px;padding:6px 38px 6px 12px;font:inherit;font-weight:700;cursor:pointer}
    .control-field select:hover {background:#3c3220}
    .control-field select:focus-visible {outline:2px solid var(--gold);outline-offset:3px}
    .control-field select option {background:var(--panel);color:var(--text)}
    .control-field::after {content:"";position:absolute;top:50%;right:16px;width:9px;height:9px;border:solid var(--gold);border-width:0 2px 2px 0;transform:translateY(-70%) rotate(45deg);pointer-events:none}
    .stat,.panel {background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:clamp(12px,2vw,22px);min-width:0}
    .value {display:block;font-size:clamp(1.25rem,2.6vw,1.85rem);font-weight:700;font-variant-numeric:tabular-nums}
    .caption {font-size:.9rem;color:var(--muted)}
    .charts {display:grid;gap:16px}
    .plot {position:relative;margin-top:10px}
    .plot svg {display:block;width:100%;height:auto;position:relative;z-index:1}
    .watermark {position:absolute;inset:41% 0 auto;text-align:center;pointer-events:none;color:#b9c6d9;opacity:.08;font-size:clamp(1.6rem,5vw,3.8rem);transform:rotate(-12deg)}
    .grid-line {stroke:var(--line)}
    .axis {fill:var(--muted);font-size:12px}
    .ticker {fill:var(--text);font-size:12px;font-weight:600}
    details summary {cursor:pointer;color:var(--gold)}
    .table-wrap {overflow:auto;margin-top:12px}
    table {width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
    th,td {white-space:nowrap;text-align:right;padding:8px 10px;border-bottom:1px solid var(--line)}
    th:first-child,td:first-child {text-align:left}
    tr[aria-current] {background:#23344e}
    .source-notes {margin-top:20px;font-size:.875rem}
    .source-notes p + p {margin-top:4px}
    @media(max-width:650px) {
      .controls,.stats {grid-template-columns:minmax(0,1fr)}
      .site-nav {width:100%;padding-top:8px;border-top:1px solid var(--line)}
      .site-nav a {padding-block:6px}
    }
    ${dongFundaFooterStyles}
  </style>
  <header class="site-header">
    <div class="shell">
      <a class="brand" href="${homeUrl}">
        <img src="${logoPath}" width="52" height="52" alt="">
        <span>DongFunda<small>by DAP Strategic</small></span>
      </a>
      <nav class="site-nav" aria-label="เมนูหลัก">
        <a href="${homeUrl}/one-report">สรุป One Report</a>
        <a href="${homeUrl}/financial-statements">งบการเงิน</a>
        <a href="#healthcare" aria-current="location">กลุ่มการแพทย์ (HELTH)</a>
      </nav>
      <div class="site-actions">
        ${audience === 'course' ? `<a class="account-link" href="${DONGFUNDA_MEMBERS_PATH}">บัญชีสมาชิก</a>` : ''}
        ${dashboardSupport.html}
      </div>
    </div>
  </header>
  <main class="shell" id="healthcare">
    <section>
      <span class="muted">${audienceLabel}${preview ? ' · เวอร์ชันทดสอบ' : ''}</span>
      <h1>เปรียบเทียบหุ้นกลุ่มการแพทย์</h1>
      <p class="muted">${stocks.length} หุ้น · งบเต็มปี 2564–2568 · ข้อมูลระหว่างปีถึง 30 ก.ย. 2569</p>
    </section>
    <div class="controls">
      <label for="metric">
        <span class="control-label">กดเลือกตัวชี้วัด</span>
        <span class="control-field"><select id="metric">${metricOptions}</select></span>
      </label>
      <label for="stock">
        <span class="control-label">กดเลือกหุ้น</span>
        <span class="control-field"><select id="stock">${stockOptions}</select></span>
      </label>
      <label for="period">
        <span class="control-label">กดเลือกงวดที่ใช้จัดอันดับ</span>
        <span class="control-field"><select id="period"><option value="5" id="latest-option">9 เดือน 2569</option>${periodOptions}<option value="average">เฉลี่ยงบเต็มปี</option></select></span>
      </label>
    </div>
    <div class="stats" aria-live="polite">
      <section class="stat"><span id="current-label"></span><strong class="value" id="current-value"></strong><p class="caption" id="rank"></p></section>
      <section class="stat"><span id="average-label"></span><strong class="value" id="average-value"></strong><p class="caption" id="average-count"></p></section>
      <section class="stat"><span>มัธยฐานกลุ่ม</span><strong class="value" id="median"></strong><p class="caption" id="group-average"></p></section>
    </div>
    <div class="charts">
      <section class="panel"><h2 id="selected-title"></h2><p class="caption">งบเต็มปี 2564–2568 · เทียบมัธยฐานกลุ่ม</p>
        <div class="plot"><div id="selected-plot"></div><span class="watermark" aria-hidden="true">DongFunda</span></div>
        <p class="caption" id="selected-values"></p>
      </section>
      <section class="panel"><h2>แนวโน้มหุ้นกลุ่มการแพทย์ ${stocks.length} ตัว</h2><p class="caption">งบเต็มปี 2564–2568 · เส้นสีทองแสดงหุ้นที่เลือก</p>
        <div class="plot"><div id="peer-plot"></div><span class="watermark" aria-hidden="true">DongFunda</span></div>
      </section>
    </div>
    <details class="panel details"><summary>เปิดตารางข้อมูลและค่าเฉลี่ย</summary>
      <div class="table-wrap"><table><thead><tr><th scope="col">หุ้น</th>${years.map(year => `<th scope="col">${year}</th>`).join('')}<th scope="col" id="latest-heading"></th><th scope="col">เฉลี่ยงบเต็มปี</th></tr></thead><tbody id="rows"></tbody></table></div>
    </details>
    <div class="source-notes muted">
      <p id="source-note"></p>
      <p>ที่มา ฐานงบการเงิน DongFunda จากข้อมูล SET และงบต้นฉบับ · ค่าเฉลี่ยใช้เฉพาะงบเต็มปีที่มีข้อมูล</p>
    </div>
    <noscript>เปิดใช้งาน JavaScript เพื่อเลือกข้อมูลและดูกราฟ</noscript>
  </main>
  ${footer}
  <script type="application/json" id="helth-data">${dataset}</script>
  <script>${helthDashboardClient}</script>`);
}
