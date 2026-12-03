import { redirect } from 'next/navigation';
import { BDMS_DASHBOARD_PATH } from '@/lib/dongfunda/bdms-access';

export default function Page() {
  redirect(BDMS_DASHBOARD_PATH);
}
