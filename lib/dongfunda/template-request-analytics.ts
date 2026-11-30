/** A LINE click is request intent, not a confirmed chat or delivered file. */
export type TemplateRequestSection = 'home_hero' | 'contact_bar' | 'one_report_intro' | 'financial_statements_intro';
export function isTemplateRequestSection(value?: string): value is TemplateRequestSection {
  return ['home_hero', 'contact_bar', 'one_report_intro', 'financial_statements_intro'].includes(value || '');
}
export function trackTemplateRequest(section: TemplateRequestSection) {
  if (typeof window === 'undefined') return;
  const path = window.location.pathname.replace(/^\/en(?=\/)/, '');
  const page = path === '/dongfunda/one-report' ? 'one_report' : path === '/dongfunda/financial-statements' ? 'financial_statements' : 'dongfunda';
  const params = {
    send_to: 'G-F7YFJ2S9YL',
    page_path: window.location.pathname,
    page_location: window.location.href,
    page_language: /^\/en(?:\/|$)/.test(window.location.pathname) ? 'en' : 'th',
    contact_channel: 'line',
    section_id: section,
    cta_id: `${page}_template_${section}`,
    template_name: 'stock_analysis_excel',
    transport_type: 'beacon',
  };
  try {
    // Reuse the Google tag loaded by GTM; do not load/configure a second tag.
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'template_request_click', params);
    } else {
      window.dataLayer = window.dataLayer || [];
      function enqueue(..._args: unknown[]) { window.dataLayer!.push(arguments); }
      enqueue('event', 'template_request_click', params);
    }
  } catch {
    // A measurement failure must never block opening LINE.
  }
}
