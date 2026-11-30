const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const compile = file => ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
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
