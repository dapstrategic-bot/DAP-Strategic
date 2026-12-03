import ApprovedPublicPage from '@/components/dongfunda/ApprovedPublicPage';
import {bdmsHtml} from '@/lib/dongfunda/approved-public/bdms-rendered';
import ResearchStructuredData from '@/lib/dongfunda/approved-public/ResearchStructuredData';
import {researchMetadata} from '@/lib/dongfunda/research-seo';
import {addBdmsOneReportHighlights} from '@/lib/dongfunda/bdms-one-report-highlights';
export const metadata=researchMetadata('one-report','bdms','en');
export default function Page(){return <><ResearchStructuredData locale="en" company="bdms" /><ApprovedPublicPage locale="en" page="bdms" html={addBdmsOneReportHighlights(bdmsHtml)} /></>;}
