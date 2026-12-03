import { BDMS_DASHBOARD_PATH, learnerDashboardEnabled } from './bdms-access';
import { annualHighlights, bdmsHighlightCopy } from './bdms-financial-highlights';

const amount = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat('en-US', {
  style: 'percent', signDisplay: 'exceptZero', minimumFractionDigits: 2, maximumFractionDigits: 2,
});

export function addBdmsOneReportHighlights(html: string) {
  const marker = '<section class="panel network-panel" id="network">';
  if (!html.includes(marker)) throw new Error('BDMS One Report is missing the financial highlights insertion point');
  const labels = bdmsHighlightCopy.th;
  const section = `<section id="bdms-financial-highlights" class="panel bdms-financial-highlights" aria-labelledby="bdms-financial-highlights-title">
    <div class="panelhead"><div>
      <h2 id="bdms-financial-highlights-title">${labels.highlights}</h2>
      <p class="muted">${labels.highlightPeriod}</p>
    </div></div>
    <dl class="bdms-highlight-grid">
      ${annualHighlights.map(([metric, previous, current]) => {
        const growth = current / previous - 1;
        return `<div><dt>${labels[metric]}</dt><dd><strong>${amount.format(current)}</strong><span class="${growth < 0 ? 'bdms-highlight-down' : 'bdms-highlight-up'}">${percent.format(growth)} YoY</span></dd></div>`;
      }).join('')}
    </dl>
    <p class="bdms-highlight-source muted">${labels.revenueBasis} · <a href="https://investor.bdms.co.th/th/downloads/one-report">${labels.reportLink}</a></p>
    ${learnerDashboardEnabled() ? `<div class="bdms-highlight-cta">
      <p class="muted">${labels.dashboardEntry}</p>
      <a href="${BDMS_DASHBOARD_PATH}">${labels.dashboard}</a>
    </div>` : ''}
  </section>`;
  return html.replace(marker, section + marker)
    .replace('<a href="#network">', `<a href="#bdms-financial-highlights">${labels.anchor}</a><a href="#network">`);
}
