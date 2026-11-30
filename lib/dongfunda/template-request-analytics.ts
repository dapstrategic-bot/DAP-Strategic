/** A LINE click is request intent, not a confirmed chat or delivered file. */
export function trackTemplateRequest(section: 'home_hero' | 'contact_bar') {
  if (typeof window === 'undefined') return;
  const params = {
    send_to: 'G-F7YFJ2S9YL',
    page_path: window.location.pathname,
    page_location: window.location.href,
    page_language: 'th',
    contact_channel: 'line',
    section_id: section,
    cta_id: `dongfunda_template_${section}`,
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
