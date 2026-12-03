import 'server-only';
import { randomBytes } from 'node:crypto';
import { DONGFUNDA_MEMBER_LOGIN_PATH, DONGFUNDA_MEMBERS_PATH } from './bdms-access';

export const reviewHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
};

export async function readReviewForm(request: Request, origin: string, maxLength = 2048) {
  if (request.headers.get('origin') !== origin) return new Response(null, { status: 403, headers: reviewHeaders });
  const mediaType = request.headers.get('content-type')?.split(';')[0];
  if (mediaType !== 'application/x-www-form-urlencoded') return new Response(null, { status: 415, headers: reviewHeaders });
  if (Number(request.headers.get('content-length')) > maxLength) return new Response(null, { status: 413, headers: reviewHeaders });
  const body = await request.text();
  if (body.length > maxLength) return new Response(null, { status: 413, headers: reviewHeaders });
  return new URLSearchParams(body);
}

export function reviewHtml(title: string, html: string, status = 200) {
  const nonce = randomBytes(18).toString('base64');
  return new Response(
    '<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + title + ' · DongFunda</title></head><body style="margin:0;background:#0c1220">' +
    html.replaceAll('<script>', '<script nonce="' + nonce + '">') + '</body></html>',
    {
      status,
      headers: {
        ...reviewHeaders,
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; script-src 'nonce-" + nonce +
          "'; style-src 'unsafe-inline'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      },
    },
  );
}

export function escapeReviewText(text: string) {
  return text.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

export function memberNavigation(current: 'login' | 'signup') {
  return `<nav class="member-nav" aria-label="บัญชีสมาชิก">
    <a href="${DONGFUNDA_MEMBER_LOGIN_PATH}"${current === 'login' ? ' aria-current="page"' : ''}>เข้าสู่ระบบ (Login)</a>
    <a href="${DONGFUNDA_MEMBERS_PATH}"${current === 'signup' ? ' aria-current="page"' : ''}>สมัครสมาชิก</a>
  </nav>`;
}

export function reviewAccountPage(title: string, content: string, script = '') {
  return reviewHtml(title, `
    <style>
      body { color-scheme:dark; color:#f2f5fc; font:16px/1.55 "Leelawadee UI",Tahoma,system-ui,sans-serif; }
      main { max-width:28rem; margin:clamp(20px,8vh,95px) auto; padding:22px; border:1px solid #2c3d56; border-radius:14px; background:#121d30; }
      @media(max-width:500px) { main { margin:20px 14px; } }
      h1 { font-size:1.6rem; line-height:1.25; margin:10px 0; }
      p { margin:0 0 13px; color:#a9b8ce; }
      form { display:grid; gap:10px; margin:15px 0; }
      [hidden] { display:none !important; }
      label { display:grid; gap:5px; }
      input,select,button { font:inherit; border-radius:7px; padding:9px 12px; }
      input,select { border:1px solid #2c3d56; background:#0c1220; color:inherit; min-width:0; }
      button { cursor:pointer; border:1px solid #ead387; background:#ead387; color:#141d2d; font-weight:700; }
      .brand,a { color:#ead387; }
      .links { display:flex; flex-wrap:wrap; align-items:baseline; column-gap:16px; row-gap:8px; }
      .member-nav { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin:16px 0; }
      .member-nav a { border:1px solid #43516a; border-radius:7px; padding:9px 6px; color:#f2f5fc; text-align:center; text-decoration:none; }
      .member-nav a[aria-current="page"] { background:#ead387; border-color:#ead387; color:#141d2d; font-weight:700; }
      dd { margin:0 0 10px; overflow-wrap:anywhere; }
      dt { color:#a9b8ce; }
    </style>
    <main>
      <span class="brand">DongFunda</span>
      <h1>${title}</h1>
      ${content}
    </main>
    ${script}
  `);
}
