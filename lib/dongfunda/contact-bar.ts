// Keep archived dashboard templates compatible with the current shared contact bar.
export function fourChannelContactHtml(html:string, templateRequest = false){
  const content = html.replace(/<a\b[^>]*class="[^"]*\bcontact-phone\b[^"]*"[^>]*>[\s\S]*?<\/a>/g,'')
    .replace(/(<a\b[^>]*class="[^"]*\bcontact-line\b[^"]*"[^>]*>\s*<strong>)[\s\S]*?(<\/strong>)/g,'$1LINE$2');
  return templateRequest ? content.replace(/(<a\b)([^>]*class="[^"]*\bcontact-line\b[^>]*>\s*<strong>)LINE(<\/strong>)/g,'$1 data-template-request="contact_bar"$2ขอ Template ฟรี$3') : content;
}
