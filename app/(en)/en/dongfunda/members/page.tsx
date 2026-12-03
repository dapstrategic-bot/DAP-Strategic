import { redirect } from 'next/navigation';
import { DONGFUNDA_MEMBERS_PATH } from '@/lib/dongfunda/bdms-access';

export default function Page() {
  redirect(DONGFUNDA_MEMBERS_PATH);
}
