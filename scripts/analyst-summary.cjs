const data=require('../lib/dongfunda/analyst-consensus.json');
const reportDate=(s)=>{const [d,m,y]=s.split('/').map(Number);return y*10000+m*100+d;};
const fmt=n=>Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
exports.addAnalystSummary=(html,key,dataset=data)=>{
 const d=dataset[key];if(!d||html.includes('id="analyst-summary"'))return html;
 const nav='<a href="#analyst-summary">สรุปราคาหุ้น (จากนักวิเคราะห์)</a>';
 const anchor=/(<a href="#pipeline">[^<]*<\/a>)/;
 if(!anchor.test(html))throw Error('Missing Pipeline navigation: '+key);
 html=html.replace(anchor,'$1'+nav);
 const section=`<section class="panel wide-panel analyst-summary" id="analyst-summary" aria-labelledby="analyst-title">
 <div class="panelhead"><div><p class="eyebrow">ANALYST CONSENSUS / ${d.symbol}</p><h2 id="analyst-title">สรุปราคาหุ้น (จากนักวิเคราะห์)</h2><p class="muted">อ้างอิง Settrade · IAA Consensus</p><p class="muted">ข้อมูลอัปเดต ณ: <time datetime="${dataset.asof}">${dataset.asof_label}</time> · <span>ราคาเป้าหมายปี 2569F</span></p></div><span class="pill">${d.count} ${d.count===1?'Broker':'Brokers'}</span></div><p class="analyst-note"><b>วันที่รายงานล่าสุดในชุดข้อมูล</b> · ${d.brokers.map(r=>r[3]).sort((a,b)=>reportDate(b)-reportDate(a))[0]}</p>
 <div class="analyst-kpis">${[['ราคาเป้าหมายเฉลี่ย',d.average],['ราคาเป้าหมายต่ำสุด',d.low],['ราคาเป้าหมายสูงสุด',d.high],['มัธยฐานราคาเป้าหมาย',d.median]].map(([label,value])=>`<article><small>${label}</small><strong>${fmt(value)} <span>บาท/หุ้น</span></strong></article>`).join('')}</div>
 <div class="analyst-context"><p><b>สรุปคำแนะนำ</b> · Buy ${d.buy} / Hold ${d.hold} / Sell ${d.sell}</p><p><b>ราคาอ้างอิง ณ วันที่ตรวจ</b> · ${fmt(d.price)} <span>บาท/หุ้น</span></p><p><b>ส่วนต่างจากราคาอ้างอิงถึงเป้าหมายเฉลี่ย</b> · ${((d.average/d.price-1)*100).toFixed(2)}%</p></div>
 <p class="analyst-note">เป็นภาพข้อมูล ณ วันที่ตรวจ ไม่ใช่ราคาหรือประมาณการแบบเรียลไทม์ และไม่ใช่ผลตอบแทนที่รับรอง</p>
 <h3>ประมาณการเฉลี่ยของนักวิเคราะห์</h3><div class="analyst-table-wrap"><table><thead><tr><th scope="col">รายการ</th><th scope="col">2569F</th><th scope="col">2570F</th></tr></thead><tbody><tr><th scope="row">กำไรต่อหุ้น (บาท/หุ้น)</th><td>${fmt(d.eps[0])}</td><td>${fmt(d.eps[1])}</td></tr><tr><th scope="row">กำไรสุทธิ (ล้านบาท)</th><td>${fmt(d.profit[0])}</td><td>${fmt(d.profit[1])}</td></tr></tbody></table></div>
 <p class="analyst-note">ค่าประมาณการเฉลี่ยตามตารางต้นทาง ไม่ควรใช้แทนกำไรปกติโดยอัตโนมัติ แต่ละโบรกเกอร์อาจใช้สมมติฐานต่างกัน</p>
 <details class="analyst-brokers"><summary>ดูราคาเป้าหมายและวันที่รายโบรกเกอร์ (${d.count})</summary><div class="analyst-table-wrap"><table><thead><tr><th scope="col">โบรกเกอร์</th><th scope="col">ราคาเป้าหมาย (บาท/หุ้น)</th><th scope="col">คำแนะนำต้นฉบับ</th><th scope="col">วันที่รายงาน</th></tr></thead><tbody>${d.brokers.map(([broker,target,rating,date])=>`<tr><th scope="row">${broker}</th><td>${fmt(target)}</td><td>${rating}</td><td>${date}</td></tr>`).join('')}</tbody></table></div></details>
 <p class="analyst-note">ข้อมูลประมาณการในช่วง 90 วันย้อนหลังตาม Settrade · วันที่รายงานต่างจากวันที่ตรวจข้อมูล · ส่วนนี้ไม่เปลี่ยนตามปี One Report ที่เลือก</p>
 <a class="analyst-source" href="${d.source}" target="_blank" rel="noopener noreferrer">ดูข้อมูลต้นทางและบทวิเคราะห์บน Settrade ↗</a><p class="analyst-credit">สรุปและเรียบเรียงโดย DongFunda · ข้อมูลนักวิเคราะห์อ้างอิง Settrade / IAA Consensus</p></section>`;
 const source=/<section[^>]*class="source-summary"/;
 // Keep this section after Pipeline and before the existing source summary.
 if(source.test(html))return html.replace(source,match=>section+match);
 const evidence=/<section id="evidence"/;
 if(evidence.test(html))return html.replace(evidence,section+'<section id="evidence"');
 throw Error('Missing source summary: '+key);
};
