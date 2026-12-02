import RatchReport from '@/components/dongfunda/RatchReport';
import ResearchStructuredData from '@/lib/dongfunda/approved-public/ResearchStructuredData';
import {researchMetadata} from '@/lib/dongfunda/research-seo';

export const metadata = researchMetadata('one-report', 'ratch');

export default function Page() {
  return <><ResearchStructuredData company="ratch" /><RatchReport /></>;
}
