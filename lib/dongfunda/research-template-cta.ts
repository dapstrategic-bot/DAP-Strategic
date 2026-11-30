/** Approved CTA on the two research directories, before stock search. */
export function addResearchTemplateCta(html: string, path: string) {
  const oneReport = path === '/dongfunda/one-report';
  if (!oneReport && path !== '/dongfunda/financial-statements') return html;
  if (html.includes('class="df-template-actions"')) return html;
  const section = oneReport ? 'one_report_intro' : 'financial_statements_intro';
  const cta = `<div class="df-template-actions"><a class="df-template-btn" data-template-request="${section}" href="https://lin.ee/ntNa1Tb" target="_blank" rel="noopener noreferrer"><span class="df-template-line" aria-hidden="true">LINE</span>ทัก LINE ขอ Template ฟรี</a><p class="df-template-note">รับ Excel Template วิเคราะห์หุ้นฟรี · ทัก LINE @dongfunda เพื่อรับไฟล์</p></div>`;
  const pattern = oneReport ? /(<section class="intro">)([\s\S]*?)(<\/section>)/ : /(<section class="library-intro">)([\s\S]*?)(<\/section>)/;
  return html.replace(pattern, (_, open, inner: string, close) => {
    const content = oneReport ? inner.replace(/<\/div>\s*$/, cta + '</div>') : inner + cta;
    return open + content + close;
  }).replace(/(<a\b)([^>]*class="[^"]*\bcontact-line\b[^>]*>\s*<strong>)LINE(<\/strong>)/g,
    '$1 data-template-request="contact_bar"$2ขอ Template ฟรี$3');
}
