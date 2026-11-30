const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const compile = file => ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText;
const source = compile('lib/dongfunda/template-request-analytics.ts');
for(const direct of [true,false]) {
 const calls=[];
 const window={location:{pathname:'/dongfunda',href:'https://www.dap.co.th/dongfunda?utm_source=youtube'},...(direct?{gtag:(...args)=>calls.push(args)}:{})};
 const context={exports:{},window};vm.runInNewContext(source,context);
 for(const section of ['home_hero','contact_bar']) context.exports.trackTemplateRequest(section);
 const events=direct?calls:window.dataLayer.map(x=>Array.from(x));
 assert.equal(events.length,2);
 events.forEach((event,i)=>{
  assert.equal(event[0],'event');assert.equal(event[1],'template_request_click');
  assert.equal(event[2].send_to,'G-F7YFJ2S9YL');
  assert.equal(event[2].section_id,['home_hero','contact_bar'][i]);
  assert.equal(event[2].page_path,'/dongfunda');
  assert.equal(event[2].contact_channel,'line');
  assert.equal(event[2].page_location,window.location.href);
 });
}
const server={exports:{}};vm.runInNewContext(source,server);server.exports.trackTemplateRequest('home_hero');
const bar={exports:{}};vm.runInNewContext(compile('lib/dongfunda/contact-bar.ts'),bar);
const sample='<a href="https://lin.ee/ntNa1Tb" class="contact-line"><strong>ปรึกษาฟรี</strong></a><a class="contact-phone"><strong>Call us</strong></a>';
assert.equal(bar.exports.fourChannelContactHtml(sample).includes('data-template-request'),false);
const html=bar.exports.fourChannelContactHtml(sample,true);
assert.ok(html.includes('data-template-request="contact_bar"'));assert.ok(html.includes('ขอ Template ฟรี'));assert.ok(!html.includes('Call us'));
console.log('PASS: GA4 direct and queued sends, distinct placements, URL/source preserved, SSR safe, home-only contact label.');

// Directory events retain the current language/path, including after a language switch.
for(const path of ['/dongfunda/one-report','/en/dongfunda/one-report','/dongfunda/financial-statements','/en/dongfunda/financial-statements']) {
 const window={location:{pathname:path,href:'https://www.dap.co.th'+path},dataLayer:[]};
 const context={exports:{},window};vm.runInNewContext(source,context);
 context.exports.trackTemplateRequest('contact_bar');
 const params=Array.from(window.dataLayer[0])[2];
 assert.equal(params.page_language,path.startsWith('/en/')?'en':'th');
 assert.equal(params.page_path,path);
 assert.equal(params.cta_id,path.includes('one-report')?'one_report_template_contact_bar':'financial_statements_template_contact_bar');
 assert.equal(window.dataLayer.length,1);
}
require.extensions['.ts']=(module,filename)=>module._compile(compile(filename),filename);
const {prepareResearchHtml}=require('../lib/dongfunda/research-language.ts');
const {templates}=require('../lib/dongfunda/approved-public/templates.ts');
const {financialHtml}=require('../lib/dongfunda/approved-public/financial-rendered.ts');
for(const [path,html,section] of [
 ['/dongfunda/one-report',templates.library,'one_report_intro'],
 ['/dongfunda/financial-statements',financialHtml.library,'financial_statements_intro'],
]) {
 for(const lang of ['th','en']) {
  const output=prepareResearchHtml(html,lang,path);
  assert.equal((output.match(/class="df-template-actions"/g)||[]).length,1);
  assert.ok(output.includes('data-template-request="'+section+'"'));
  assert.ok(output.includes('data-template-request="contact_bar"'));
  assert.ok(output.includes(lang==='th'?'ทัก LINE ขอ Template ฟรี':'Message LINE for a free Template'));
  assert.ok(output.includes(lang==='th'?'ทัก LINE @dongfunda เพื่อรับไฟล์':'Message LINE @dongfunda to receive the file'));
  assert.ok(output.indexOf('class="df-template-actions"')<output.indexOf('class="search-panel"'));
 }
}
assert.ok(!prepareResearchHtml(templates.library,'th','/dongfunda/one-report/bdms').includes('data-template-request='));
console.log('PASS: actual directory HTML, Thai/English CTA and contact labels, search order, stock-page exclusion and locale-specific GA4 IDs.');
