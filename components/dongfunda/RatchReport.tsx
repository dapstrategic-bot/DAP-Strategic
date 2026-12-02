'use client';
import {useEffect, useRef} from 'react';
import {ratchHtml} from '@/lib/dongfunda/approved-public/ratch-rendered';
import {mountRatchDashboard} from '@/lib/dongfunda/approved-public/ratch-dashboard';
import {ratchAnalystSummary, ratchProjectPipeline} from '@/lib/dongfunda/approved-public/ratch-research-sections';
import data from '@/lib/dongfunda/ratch-one-report.json';

const reportHtml = ratchHtml
  .replace('</nav>', '<a href="#pipeline">โครงการ / Pipeline</a><a href="#analyst-summary">สรุปราคาหุ้น (จากนักวิเคราะห์)</a></nav>')
  .replace('<section class="panel" id="opportunities">', ratchProjectPipeline + '<section class="panel" id="opportunities">')
  .replace('<p class="attribution">', ratchAnalystSummary + '<p class="attribution">');

export default function RatchReport() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (root.current) return mountRatchDashboard(root.current, data);
  }, []);
  return <>
    <link rel="stylesheet" href="/dongfunda-assets/r04/ratch/dashboard.css" />
    <div ref={root} className="ratch-report" dangerouslySetInnerHTML={{__html:reportHtml}} />
  </>;
}
