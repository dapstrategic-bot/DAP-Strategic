export function mountRatchDashboard(root, D) {
  'use strict';
  const M=D.metrics, years=D.years_be;
  let selected=4;
  const $=id=>root.querySelector('#'+id);
  const n=(v,d=0)=>Number(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
  const colors={blue:'#779ed6',gold:'#dec77f',muted:'#adbbd0',grid:'#344358',text:'#f1f5fc'};
  const stories=[
    'ฐานก่อนเพิ่มทุน · ปันผล 2.50 บาท/หุ้น บนจำนวนหุ้นปลายปีประมาณ 1,450 ล้านหุ้น การเทียบต่อหุ้นกับปีหลังต้องคำนึงถึงตัวหารที่เปลี่ยนไป',
    'มีเงินสดรับจากการออกหุ้นทุนประมาณ 24,998 ล้านบาท เงินสดปลายปีที่สูงจึงไม่ได้มาจากการดำเนินงานทั้งหมด และจำนวนหุ้นปลายปีเพิ่มเป็นประมาณ 2,175 ล้านหุ้น',
    'กำไรส่วนบริษัทใหญ่อยู่ที่ 5,167 ล้านบาท ขณะที่เงินสดจากการดำเนินงาน 10,745 ล้านบาท สะท้อนว่ากำไรทางบัญชีกับเงินสดเป็นคนละมุมมอง',
    'กำลังผลิตเดินเครื่องแล้วเพิ่มเป็น 9,056 MW รวมการรับรู้โครงการ Paiton และหินกองชุดที่ 1 ส่วนเงินสดลดลงในปีที่ใช้เงินลงทุนสุทธิ 22,487 ล้านบาท',
    'โรงไฟฟ้าพลังความร้อนราชบุรี 1,470 MW สิ้นสุด PPA ขณะที่หินกองชุดที่ 2 เริ่มเดินเครื่อง และหินกองเปลี่ยนเป็นบริษัทย่อย ทำให้ฐานงบรวมและหนี้สินเปลี่ยนไป'
  ];
  const specs=[['revenue','revenue_thb_m'],['profit','profit_parent_thb_m'],['ebitda','ebitda_company_defined_thb_m'],['cash','cash_and_equivalents_thb_m'],['cfo','cfo_consolidated_thb_m'],['debt','liabilities_total_thb_m'],['dps','dividend_fiscal_year_thb_per_share'],['divtotal','dividend_fiscal_year_total_thb_m']];
  function watermark(){return '<g aria-hidden="true"><image href="assets/watermark.png" x="240" y="94" width="95" height="78" opacity=".16"/><text x="287" y="187" fill="#f1f5fc" opacity=".13" text-anchor="middle" font-size="20" font-weight="700">DongFunda</text></g>';}
  function axis(max,dec=0){let s='';for(let i=0;i<3;i++){const v=max*i/2,y=235-175*i/2;s+=`<line x1="60" x2="555" y1="${y}" y2="${y}" stroke="${colors.grid}"/><text class="axis-label" x="51" y="${y+5}" fill="${colors.muted}" text-anchor="end" font-size="12">${n(v,dec)}</text>`;}return s;}
  function chart(values,title,dec=0){
    const raw=Math.max(...values)*1.1,step=10**Math.floor(Math.log10(raw))/2;
    const max=Math.ceil(raw/step)*step;
    let svg=`<svg viewBox="0 0 580 285" role="img" aria-label="${title}: ${values.map((v,i)=>years[i]+' '+n(v,dec)).join('; ')}"><title>${title}</title>${axis(max,dec)}${watermark()}`;
    values.forEach((v,i)=>{const x=82+i*98,h=v/max*175,y=235-h;svg+=`<rect x="${x}" y="${y}" width="55" height="${h}" rx="4" fill="${i===selected?colors.gold:colors.blue}"><title>${years[i]}: ${n(v,dec)}</title></rect><text x="${x+27.5}" y="${y-10}" text-anchor="middle" fill="${colors.text}" font-size="13" font-weight="700">${n(v,dec)}</text><text x="${x+27.5}" y="260" text-anchor="middle" fill="${i===selected?colors.gold:colors.muted}" font-size="14">${years[i]}</text>`;});
    return svg+'</svg>';
  }
  function capacity(){
    const totals=M.capacity_equity_total_mw,op=M.capacity_equity_operating_mw,dev=M.capacity_equity_development_mw,max=12500;
    let s=`<svg viewBox="0 0 580 285" role="img" aria-label="กำลังผลิต MW แบ่งเดินเครื่องและพัฒนา ${years.map((y,i)=>`${y}: ${n(op[i])} และ ${n(dev[i])}`).join('; ')}"><title>กำลังผลิตตามสัดส่วนลงทุน แยกตามสถานะ</title>${axis(max)}${watermark()}`;
    totals.forEach((v,i)=>{const x=82+i*98,h1=op[i]/max*175,h2=dev[i]/max*175,y=235-h1-h2;s+=`<rect x="${x}" y="${235-h1}" width="55" height="${h1}" fill="${colors.blue}"/><rect x="${x}" y="${y}" width="55" height="${h2}" fill="${colors.gold}"/>${i===selected?`<rect x="${x-4}" y="${y-4}" width="63" height="${h1+h2+8}" rx="5" stroke="${colors.gold}" fill="none" stroke-width="2"/>`:''}<text x="${x+27.5}" y="${y-12}" text-anchor="middle" fill="${colors.text}" font-size="13" font-weight="700">${n(v)}</text><text x="${x+27.5}" y="260" text-anchor="middle" fill="${i===selected?colors.gold:colors.muted}" font-size="14">${years[i]}</text>`;});
    $('capacity-chart').innerHTML=s+'</svg>';
    const share=op[selected]/totals[selected]*100;
    $('capacity-badge').textContent=`สิ้นปี ${years[selected]}`;
    $('capacity-detail').innerHTML=`<div><span>กำลังผลิตรวม</span><b>${n(totals[selected],2)} MW</b></div><div><span>เดินเครื่องแล้ว</span><b>${n(op[selected],2)} MW</b></div><div><span>ระหว่างพัฒนาและก่อสร้าง</span><b>${n(dev[selected],2)} MW</b></div><p>เดินเครื่องแล้ว ${n(share,1)}% ของกำลังผลิตรวมปี ${years[selected]}<br>นี่คือสัดส่วนสถานะโครงการ ไม่ใช่อัตราการเดินเครื่องหรือ Capacity Factor</p>`;
  }
  function change(values,neutral=false){if(!selected)return '<span>ไม่มีฐานปี 2563 ในชุดเปรียบเทียบนี้</span>';const v=(values[selected]/values[selected-1]-1)*100;return `<span class="change ${neutral?'neutral':v>=0?'up':'down'}">${v>=0?'+':''}${n(v,1)}% จากปีก่อน</span>`;}
  function render(){
    const y=years[selected];
    root.querySelectorAll('[data-year]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.year)===y)));
    $('selected-label').textContent=`กำลังดูเต็มปี ${y} · ยอดฐานะการเงิน ณ สิ้นปี`;
    const cards=[['กำลังผลิตเดินเครื่องแล้ว','capacity_equity_operating_mw','MW'],['รายได้รวม','revenue_thb_m','ล้านบาท'],['กำไรส่วนบริษัทใหญ่','profit_parent_thb_m','ล้านบาท'],['ปันผลสำหรับงวดปีนั้น','dividend_fiscal_year_thb_per_share','บาท/หุ้น']];
    $('kpis').innerHTML=cards.map(([label,key,unit])=>`<article class="kpi"><p>${label} · ${y}</p><strong>${n(M[key][selected],key.includes('per_share')?2:0)}</strong><small>${unit} · ${change(M[key])}</small></article>`).join('');
    $('story-year').textContent='ประเด็นปี '+y;$('story-text').textContent=stories[selected];
    capacity();
    specs.forEach(([id,key])=>{const dec=id==='dps'?2:0;$(`${id}-chart`).innerHTML=chart(M[key],`${id} เต็มปี ${y} และเปรียบเทียบ 5 ปี`,dec);const el=$(`${id}-selected`);if(el)el.innerHTML=`${id==='cash'||id==='debt'?'สิ้นปี':'เต็มปี'} ${y} · ${n(M[key][selected],dec)} ล้านบาท · ${change(M[key],id==='debt')}`;});
    const rows=[['กำลังผลิตรวม (MW)','capacity_equity_total_mw',0],['เดินเครื่องแล้ว (MW)','capacity_equity_operating_mw',0],['ระหว่างพัฒนา (MW)','capacity_equity_development_mw',0],['รายได้รวม','revenue_thb_m',0],['กำไรส่วนบริษัทใหญ่','profit_parent_thb_m',0],['EBITDA ตามนิยามบริษัท','ebitda_company_defined_thb_m',0],['เงินสดและรายการเทียบเท่าเงินสด','cash_and_equivalents_thb_m',0],['กระแสเงินสดจากการดำเนินงาน','cfo_consolidated_thb_m',0],['หนี้สินรวม','liabilities_total_thb_m',0],['หนี้สินรวม/ส่วนทุน (เท่า)','liabilities_to_equity',2],['EPS (บาท/หุ้น)','eps_basic_thb',2],['ปันผลงวดปีนั้น (บาท/หุ้น)','dividend_fiscal_year_thb_per_share',2]];
    $('comparison-table').innerHTML='<thead><tr><th scope="col">รายการ</th>'+years.map((v,i)=>`<th scope="col" class="${i===selected?'active':''}">${v}</th>`).join('')+'</tr></thead><tbody>'+rows.map(([label,key,dec])=>'<tr><th scope="row">'+label+'</th>'+M[key].map((v,i)=>`<td class="${i===selected?'active':''}">${n(v,dec)}</td>`).join('')+'</tr>').join('')+'</tbody>';
  }
  $('year-tabs').innerHTML=years.map(y=>`<button type="button" data-year="${y}" aria-pressed="false">${y}</button>`).join('');
  root.querySelectorAll('[data-year]').forEach(b=>b.addEventListener('click',()=>{selected=years.indexOf(Number(b.dataset.year));render();}));
  function measure(){root.style.setProperty('--header-height',root.querySelector('header').getBoundingClientRect().height+'px');}
  const observer=new ResizeObserver(measure);observer.observe(root.querySelector('header'));measure();render();
  return ()=>{observer.disconnect();$('year-tabs').replaceChildren();};
}
