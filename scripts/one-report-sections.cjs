const fs = require('node:fs');
const path = require('node:path');
const plans = require('../lib/dongfunda/one-report-pipeline.json');
const { addAnalystSummary } = require('./analyst-summary.cjs');

const templateSource = fs.readFileSync(path.join(__dirname, '../lib/dongfunda/approved-public/templates.ts'), 'utf8');
const templates = JSON.parse(templateSource.split('export const templates = ')[1].replace(/ as const;\s*$/, ''));
const footerPattern = /<footer class="dap-footer">[\s\S]*?<\/footer>/;
const footer = templates.bdms.match(footerPattern)[0].replace('<footer class=', '<footer id="footer" class=');

const filters = [
  ['plan', 'แผนที่ประกาศ'],
  ['reported', 'เปิดแล้ว / ดำเนินการแล้ว'],
  ['all', 'ดูทั้งหมด'],
];
const linkText = 'โครงการ / Pipeline';

function renderPipeline(stock) {
  return `<section id="pipeline" class="panel wide-panel project-pipeline" aria-labelledby="pipeline-title">
    <div class="panelhead"><div>
      <h2 id="pipeline-title">${linkText}</h2>
      <p class="muted">ตรวจเอกสารถึง 3 ธ.ค. 2569 · ข้อมูลส่วนนี้แยกจากผลย้อนหลัง 5 ปี</p>
    </div></div>
    <p class="project-pipeline-note">ดูแผนที่บริษัทเปิดเผยเทียบกับความคืบหน้าที่รายงานแล้ว รายการเปิดแล้วอาจอยู่ในแผนเดิม จึงไม่ควรนำจำนวนมาบวกกัน</p>
    <div class="project-filters" role="group" aria-label="กรองสถานะ">
      ${filters.map(([key, label]) => `<button type="button" data-project-filter="${key}" aria-pressed="${key === 'all'}">${label}</button>`).join('')}
    </div>
    <div class="project-pipeline-list">
    ${plans[stock].map(({state, source, sourceName, th: [label, title, detail]}) => `
      <article class="project-card" data-project-state="${state}">
        <span>${label}</span>
        <h3>${title}</h3>
        <p>${detail}</p>
        <a href="${source.replaceAll('&', '&amp;')}" target="_blank" rel="noopener noreferrer">${sourceName} ↗</a>
      </article>`).join('')}
    </div>
  </section>`;
}

exports.addOneReportSections = (html, stock) => {
  if (!footerPattern.test(html)) throw Error(`Missing One Report footer: ${stock}`);
  let page = addAnalystSummary(html.replace(footerPattern, () => footer), stock);
  if (plans[stock]) {
    page = page
      .replace('id="pipeline"', 'id="business-development"')
      .replace('<a href="#pipeline">', '<a href="#business-development">')
      .replace('<a href="#analyst-summary">', `<a href="#pipeline">${linkText}</a><a href="#analyst-summary">`)
      .replace(/<section[^>]*id="analyst-summary"/, (section) => renderPipeline(stock) + section);
  }
  return page;
};
