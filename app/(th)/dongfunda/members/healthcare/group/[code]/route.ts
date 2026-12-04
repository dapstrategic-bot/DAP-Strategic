import { createHash, timingSafeEqual } from 'node:crypto';
import { reviewHeaders, reviewHtml } from '@/lib/dongfunda/bdms-review-response';
import { renderHelthDashboard } from '@/lib/dongfunda/helth-dashboard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const headers = { ...reviewHeaders, 'Referrer-Policy': 'no-referrer' };

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const digest = process.env.DONGFUNDA_HELTH_GROUP_LINK_SHA256 ?? '';

  if (!/^[A-Za-z0-9_-]{43}$/.test(code) || !/^[a-f0-9]{64}$/i.test(digest)) {
    return new Response(null, { status: 404, headers });
  }

  const supplied = createHash('sha256').update(code).digest();
  if (!timingSafeEqual(supplied, Buffer.from(digest, 'hex'))) {
    return new Response(null, { status: 404, headers });
  }

  try {
    const dashboard = renderHelthDashboard(false, 'group');
    dashboard.headers.set('Referrer-Policy', 'no-referrer');
    return dashboard;
  } catch {
    const unavailable = reviewHtml('Dashboard กลุ่มการแพทย์', '<p>เปิดข้อมูลไม่ได้ในขณะนี้ กรุณาลองอีกครั้ง</p>', 503);
    unavailable.headers.set('Referrer-Policy', 'no-referrer');
    return unavailable;
  }
}
