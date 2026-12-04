import 'server-only';

// Served inline under the protected page's CSP nonce.
export const helthDashboardClient = String.raw`
  const byId = id => document.getElementById(id);
  const { stocks, metrics, years } = JSON.parse(byId('helth-data').textContent);
  const metric = byId('metric'), stock = byId('stock'), period = byId('period');
  const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  const tickFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const colors = ['#8ca8e1', '#a4bf72', '#5bc4be', '#ba9ce0', '#ef9c87', '#dd9fc5'];
  const gold = '#ead387';
  const finite = values => values.filter(Number.isFinite);
  const mean = values => values.length ? values.reduce((sum, n) => sum + n, 0) / values.length : null;
  function median(values) {
    if (!values.length) return null;
    const ordered = [...values].sort((a, b) => a - b);
    return (ordered[Math.floor((ordered.length - 1) / 2)] + ordered[Math.floor(ordered.length / 2)]) / 2;
  }
  function formatted(value, unit = '') {
    if (value === null) return '—';
    return decimal.format(value) + (unit === '%' ? '%' : unit ? ' ' + unit : '');
  }
  const text = (id, value) => { byId(id).textContent = value; };
  const annualValues = values => values.slice(0, years.length);

  function readState() {
    const key = metric.value;
    const { name, unit } = metrics[key];
    const rows = stocks.map(({ symbol, metrics }) => {
      const values = metrics[key];
      const annual = finite(annualValues(values));
      const average = mean(annual);
      return { symbol, values, average, yearsAvailable: annual.length, rankValue: period.value === 'average' ? average : values[Number(period.value)] };
    });
    const ranked = [...rows].sort((a, b) => (b.rankValue ?? -Infinity) - (a.rankValue ?? -Infinity) || a.symbol.localeCompare(b.symbol));
    return { key, name, unit, rows, ranked, selected: rows.find(row => row.symbol === stock.value) };
  }

  function populateTable(state) {
    const summary = [
      { symbol: 'ค่าเฉลี่ยกลุ่ม', aggregate: mean },
      { symbol: 'มัธยฐานกลุ่ม', aggregate: median }
    ].map(({ symbol, aggregate }) => ({
      symbol,
      values: Array.from({ length: 6 }, (_, i) => aggregate(finite(state.rows.map(row => row.values[i])))),
      average: aggregate(finite(state.rows.map(row => row.average)))
    }));
    byId('rows').replaceChildren(...[...state.ranked, ...summary].map(row => {
      const tr = document.createElement('tr');
      if (row.symbol === state.selected.symbol) tr.setAttribute('aria-current', 'true');
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = row.symbol;
      tr.append(label);
      for (const value of [...row.values, row.average]) {
        const cell = document.createElement('td');
        cell.textContent = formatted(value);
        tr.append(cell);
      }
      return tr;
    }));
  }

  function svgElement(tag, attributes, label) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    if (label !== undefined) element.textContent = label;
    return element;
  }

  function arrangeLabels(labels, top, bottom, gap) {
    labels.sort((a, b) => a.anchor - b.anchor || a.symbol.localeCompare(b.symbol));
    let edge = top - gap;
    for (const label of labels) {
      edge = label.labelY = Math.max(label.anchor, edge + gap);
    }
    edge = bottom + gap;
    for (const label of [...labels].reverse()) {
      edge = label.labelY = Math.min(label.labelY, edge - gap);
    }
  }

  function drawChart(container, series, unit, label, peers) {
    const values = series.flatMap(row => finite(row.values));
    const width = Math.floor(container.clientWidth);
    if (!width) return;
    if (!values.length) {
      container.textContent = 'ไม่มีข้อมูลงบเต็มปี';
      return;
    }
    const height = peers ? 660 : 300;
    const top = 24, bottom = height - 36;
    const left = 58, right = width - (peers ? 91 : 15);
    const low = Math.min(...values), high = Math.max(...values);
    const rawStep = (high - low || Math.abs(high) || 1) / 5;
    const power = 10 ** Math.floor(Math.log10(rawStep));
    const step = [1, 2, 5, 10].find(n => n * power >= rawStep) * power;
    const lower = Math.floor(low / step), upper = Math.max(lower + 1, Math.ceil(high / step));
    const x = index => left + (right - left) * index / (years.length - 1);
    const y = value => bottom - (value / step - lower) * (bottom - top) / (upper - lower);
    const svg = svgElement('svg', { viewBox: '0 0 ' + width + ' ' + height, role: 'img', 'aria-label': label + ' (' + unit + ')' });
    svg.append(svgElement('text', { x: left, y: 14, class: 'axis' }, unit));
    for (let tick = lower; tick <= upper; tick++) {
      const yi = y(tick * step);
      svg.append(svgElement('line', { x1: left, x2: right, y1: yi, y2: yi, class: 'grid-line' }));
      svg.append(svgElement('text', { x: left - 7, y: yi + 4, class: 'axis', 'text-anchor': 'end' }, tickFormat.format(tick * step)));
    }
    years.forEach((year, i) => svg.append(svgElement('text', { x: x(i), y: bottom + 23, class: 'axis', 'text-anchor': 'middle' }, year)));
    const visible = series.filter(row => row.values.some(Number.isFinite)).map(row => {
      const end = row.values.findLastIndex(Number.isFinite);
      return { ...row, end, anchor: y(row.values[end]) };
    });
    if (peers) arrangeLabels(visible, top + 6, bottom - 6, 19);
    visible.sort((a, b) => Number(a.active) - Number(b.active));
    for (const row of visible) {
      let path = '';
      row.values.forEach((value, index) => {
        if (!Number.isFinite(value)) return;
        path += (Number.isFinite(row.values[index - 1]) ? ' L ' : ' M ') + x(index) + ' ' + y(value);
      });
      svg.append(svgElement('path', { d: path.trim(), fill: 'none', stroke: row.color,
        'stroke-width': row.active ? 3 : 1.5, opacity: peers && !row.active ? .62 : 1 }));
      row.values.forEach((value, index) => {
        if (!Number.isFinite(value)) return;
        const dot = svgElement('circle', { cx: x(index), cy: y(value), r: row.active ? 4 : 2.5, fill: row.color });
        dot.append(svgElement('title', {}, row.symbol + ' · ' + years[index] + ' · ' + formatted(value, unit)));
        svg.append(dot);
      });
      if (peers) {
        svg.append(svgElement('polyline', {
          points: x(row.end) + ',' + row.anchor + ' ' + (right + 2) + ',' + row.anchor + ' ' + (right + 24) + ',' + row.labelY,
          fill: 'none', stroke: row.color, opacity: row.active ? 1 : .8,
        }));
        const caption = svgElement('text', { x: right + 29, y: row.labelY + 4, class: 'ticker' }, row.symbol);
        caption.append(svgElement('title', {}, row.symbol + ' · ' + years[row.end] + ' · ' + formatted(row.values[row.end], unit)));
        svg.append(caption);
      }
    }
    container.replaceChildren(svg);
  }

  function drawPlots(state) {
    const { rows, selected, unit, name } = state;
    const benchmarks = years.map((_, index) => median(finite(rows.map(row => row.values[index]))));
    drawChart(byId('selected-plot'), [
      { symbol: 'มัธยฐาน HELTH', values: benchmarks, color: '#8ca8e1', active: false },
      { symbol: selected.symbol, values: annualValues(selected.values), color: gold, active: true }
    ], unit, name + ' ' + selected.symbol + ' เทียบมัธยฐาน HELTH', false);
    drawChart(byId('peer-plot'), rows.map((row, index) => ({
      symbol: row.symbol, values: annualValues(row.values), color: row.symbol === selected.symbol ? gold : colors[index % colors.length],
      active: row.symbol === selected.symbol,
    })), unit, name + ' หุ้นกลุ่มการแพทย์', true);
  }

  function render() {
    const state = readState();
    const { key, rows, selected, unit, name } = state;
    const latest = ['de', 'retained'].includes(key) ? 'ณ 30 ก.ย. 2569' : '9 เดือน 2569';
    text('latest-option', latest);
    text('latest-heading', latest);
    const ranked = finite(rows.map(row => row.rankValue));
    text('current-label', selected.symbol + ' · ' + period.selectedOptions[0].textContent);
    text('current-value', formatted(selected.rankValue, unit));
    text('rank', selected.rankValue === null ? 'ไม่มีข้อมูลในงวดนี้'
      : 'อันดับ ' + (1 + ranked.filter(value => value > selected.rankValue).length) + ' จาก ' + ranked.length + ' หุ้น');
    text('average-label', selected.symbol + ' · เฉลี่ยงบเต็มปี');
    text('average-value', formatted(selected.average, unit));
    text('average-count', 'มีข้อมูล ' + selected.yearsAvailable + ' จาก 5 ปี');
    text('median', formatted(median(ranked), unit));
    text('group-average', 'ค่าเฉลี่ยกลุ่ม ' + formatted(mean(ranked), unit) + ' · ' + ranked.length + ' หุ้น');
    text('selected-title', name + ' · ' + selected.symbol);
    text('selected-values', 'สีทอง ' + selected.symbol + ' · สีฟ้า มัธยฐาน HELTH');
    text('source-note',
      key === 'roa' || key === 'roe' ? 'ปี 2564 ไม่มีค่าในชุดนี้ และบางหุ้นเริ่มมีข้อมูลในปี 2566' :
      key === 'de' ? 'D/E ใช้หนี้สินรวมหารด้วยส่วนของผู้ถือหุ้นรวม' :
      key === 'retained' ? 'กำไรสะสมที่ยังไม่ได้จัดสรร · ค่าติดลบแสดงขาดทุนสะสม' :
      'ผลระหว่างปีแสดงงวด 9 เดือน ส่วนกราฟใช้ผลประกอบการเต็มปี');
    populateTable(state);
    drawPlots(state);
  }

  [metric, stock, period].forEach(control => control.addEventListener('change', render));
  let lastWidth = 0;
  new ResizeObserver(([entry]) => {
    const width = Math.floor(entry.contentRect.width);
    if (!width || width === lastWidth) return;
    lastWidth = width;
    drawPlots(readState());
  }).observe(byId('peer-plot'));
  render();
`;
