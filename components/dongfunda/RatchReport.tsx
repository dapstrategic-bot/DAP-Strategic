'use client';
import {useEffect, useRef} from 'react';
import {ratchHtml} from '@/lib/dongfunda/approved-public/ratch-rendered';
import {mountRatchDashboard} from '@/lib/dongfunda/approved-public/ratch-dashboard';
import data from '@/lib/dongfunda/ratch-one-report.json';

export default function RatchReport() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (root.current) return mountRatchDashboard(root.current, data);
  }, []);
  return <>
    <link rel="stylesheet" href="/dongfunda-assets/r04/ratch/dashboard.css" />
    <div ref={root} className="ratch-report" dangerouslySetInnerHTML={{__html:ratchHtml}} />
  </>;
}
