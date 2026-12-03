import { BDMS_DASHBOARD_PATH } from '@/lib/dongfunda/bdms-access';
import { reviewHeaders } from '@/lib/dongfunda/bdms-review-response';

export function GET() {
  return new Response(null, { status: 307, headers: { ...reviewHeaders, Location: BDMS_DASHBOARD_PATH } });
}
