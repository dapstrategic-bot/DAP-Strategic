import consensus from '../ratch-analyst-consensus.json';

export const ratchProjectPipeline = `
<section id="pipeline" class="panel" aria-labelledby="ratch-pipeline-heading">
  <h2 id="ratch-pipeline-heading">โครงการ / Pipeline</h2>
  <p class="muted">ความคืบหน้าตามที่ RATCH เปิดเผยในปี 2569 · กำลังผลิตโรงไฟฟ้าแสดงตามสัดส่วนลงทุน</p>
  <div class="opportunity-grid">
    <article>
      <span class="mini-tag">เป้าหมาย COD ปี 2569 ตามรายงานครึ่งปี</span>
      <h3>NPSI Solar Farm · ฟิลิปปินส์</h3>
      <p><strong>71.05 MW</strong> ตามสัดส่วนลงทุน · โครงการโซลาร์ที่บาโคลอด</p>
    </article>
    <article>
      <span class="mini-tag">เป้าหมาย COD ปี 2569 ตามรายงานครึ่งปี</span>
      <h3>Song Giang 1 · เวียดนาม</h3>
      <p><strong>5.55 MW</strong> ตามสัดส่วนลงทุน · โครงการโรงไฟฟ้าพลังน้ำ</p>
    </article>
    <article>
      <span class="mini-tag">ศึกษารูปแบบธุรกิจและเจรจา · 27 พ.ย. 2569</span>
      <h3>สาธารณูปโภคสำหรับ Data Center · ราชบุรี</h3>
      <p>RATCH ศึกษาการใช้พื้นที่และโครงสร้างพื้นฐานของโรงไฟฟ้าราชบุรี พร้อมเจรจากับผู้ประกอบการศูนย์ข้อมูลขนาดใหญ่</p>
    </article>
  </div>
  <p class="muted ratch-research-source">COD คือวันที่เริ่มเดินเครื่องเชิงพาณิชย์ · ปีที่ระบุเป็นกำหนดการตามเอกสารของบริษัท สถานะอาจเปลี่ยนตามความคืบหน้า</p>
  <p class="ratch-research-source small">
    <a href="https://www.ratch.co.th/en/updates/company-news/1530/ratch-group-announces-a-thb2628-million-net-profit-in-1sth2026">RATCH · อัปเดตครึ่งปี 2569</a> ·
    <a href="https://www.ratch.co.th/en/updates/company-news/1550/ราช-กรุ๊ป-มุ่งเป้าลงทุนในไทย-อินโดนีเซีย-ขับเคลื่อนการเติบโตอย่างมีคุณภาพและสร้างมูลค่าเพิ่มอย่างยั่งยืน">RATCH · อัปเดต 27 พ.ย. 2569</a>
  </p>
</section>`;

const targetPrices = [
  ['ราคาเป้าหมายเฉลี่ย', consensus.average],
  ['ราคาเป้าหมายต่ำสุด', consensus.low],
  ['ราคาเป้าหมายสูงสุด', consensus.high],
  ['มัธยฐานราคาเป้าหมาย', consensus.median],
] as const;

const brokerRows = consensus.brokers.map(([name, price, rec, date]) => `
  <tr><th scope="row">${name}</th><td>${Number(price).toFixed(2)}</td><td>${rec}</td><td>${date}</td></tr>`
).join('');

export const ratchAnalystSummary = `
<section id="analyst-summary" class="panel" aria-labelledby="ratch-analyst-heading">
  <h2 id="ratch-analyst-heading">สรุปราคาหุ้น (จากนักวิเคราะห์)</h2>
  <p class="muted">ราคาเป้าหมายปี ${consensus.targetYear}F · ตรวจข้อมูลเมื่อ <time datetime="${consensus.checkedOn}">${consensus.checkedOnLabel}</time> · IAA Consensus ผ่าน Settrade</p>
  <div class="kpis">
    ${targetPrices.map(([label, value]) => `<div class="kpi"><p>${label}</p><strong>${value.toFixed(2)}</strong><small>บาท/หุ้น</small></div>`).join('')}
  </div>
  <div class="note">
    <b>คำแนะนำจาก ${consensus.brokers.length} โบรกเกอร์</b>
    <p>ซื้อ ${consensus.buy} · ถือ/เป็นกลาง ${consensus.hold} · ขาย ${consensus.sell}</p>
  </div>
  <details class="ratch-broker-details">
    <summary>ดูราคาเป้าหมายรายโบรกเกอร์</summary>
    <div class="table-scroll" role="region" tabindex="0" aria-label="ตารางราคาเป้าหมายรายโบรกเกอร์">
      <table>
        <thead><tr><th scope="col">โบรกเกอร์</th><th scope="col">เป้าหมาย (บาท/หุ้น)</th><th scope="col">คำแนะนำ</th><th scope="col">วันที่บทวิเคราะห์</th></tr></thead>
        <tbody>${brokerRows}</tbody>
      </table>
    </div>
  </details>
  <p class="muted ratch-research-source">ตัวเลขเป็นประมาณการตามวันที่ตรวจสอบ · <a href="${consensus.source}">ดู IAA Consensus และข้อมูลล่าสุดบน Settrade</a></p>
</section>`;
