const SYM = {
  IMPL: '\u2192', EMPTY: '\u2205', UNION: '\u222A', INTER: '\u2229', MINUS: '\u2212',
  DELTA: '\u25B3', TIMES: '\u00D7', SUBEQ: '\u2286', CHECK: '\u2713', CROSS: '\u2717'
};

function parseSet(str) { return [...new Set(str.split(',').map(s => s.trim()).filter(Boolean))]; }
function fmtSet(arr) { return arr.length === 0 ? SYM.EMPTY : '{' + arr.join(', ') + '}'; }
function powerSet(arr) { return arr.reduce((acc, x) => acc.concat(acc.map(s => [...s, x])), [[]]); }

let lastOperation = 'union';

function resetSets() {
  document.getElementById('setA').value = '1, 2, 3, 4';
  document.getElementById('setB').value = '3, 4, 5, 6';
  computeSet('union');
}

function computeSet(op) {
  lastOperation = op;
  document.querySelectorAll('#set-op-btns .btn').forEach(b => b.classList.toggle('active-op', b.dataset.op === op));

  const A = parseSet(document.getElementById('setA').value);
  const B = parseSet(document.getElementById('setB').value);
  const setA = new Set(A), setB = new Set(B);
  let result = [], title = '';

  switch (op) {
    case 'union':  result = [...new Set([...A, ...B])]; title = `A ${SYM.UNION} B`; break;
    case 'inter':  result = A.filter(x => setB.has(x)); title = `A ${SYM.INTER} B`; break;
    case 'diffAB': result = A.filter(x => !setB.has(x)); title = `A ${SYM.MINUS} B`; break;
    case 'diffBA': result = B.filter(x => !setA.has(x)); title = `B ${SYM.MINUS} A`; break;
    case 'sym':    result = [...A.filter(x => !setB.has(x)), ...B.filter(x => !setA.has(x))]; title = `A ${SYM.DELTA} B`; break;
    case 'cart':   result = A.flatMap(a => B.map(b => `(${a}, ${b})`)); title = `A ${SYM.TIMES} B`; break;
    case 'power':
      if (A.length > 6) {
        const msg = `|A| = ${A.length} ${SYM.IMPL} 2^${A.length} = ${1 << A.length} subsets (max 6)`;
        document.getElementById('set-result-area').innerHTML = `<div class="result-label">P(A)</div><div class="result-box">${msg}</div>`;
        drawVenn();
        return;
      }
      result = powerSet(A).map(fmtSet); title = 'P(A)'; break;
  }

  const output = op === 'power' ? '{' + result.join(', ') + '}' : fmtSet(result);
  document.getElementById('set-result-area').innerHTML = `
    <div class="result-label">${title}</div>
    <div class="result-box">${output}</div>
    <div style="margin-top:8px"><span class="tag tag-blue">|${title}| = ${result.length}</span></div>`;

  const aSubB = A.every(x => setB.has(x)), bSubA = B.every(x => setA.has(x));
  const disjoint = A.every(x => !setB.has(x)), equal = aSubB && bSubA;
  const uLen = new Set([...A, ...B]).size, iLen = A.filter(x => setB.has(x)).length;

  document.getElementById('card-info').innerHTML = `
    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
      <span class="tag tag-purple">|A| = ${A.length}</span>
      <span class="tag tag-purple">|B| = ${B.length}</span>
      <span class="tag tag-blue">|A ${SYM.UNION} B| = ${uLen}</span>
      <span class="tag tag-blue">|A ${SYM.INTER} B| = ${iLen}</span>
      <span class="tag tag-blue">|A ${SYM.TIMES} B| = ${A.length * B.length}</span>
    </div>
    <div style="display:flex; flex-wrap:wrap; gap:8px;">
      <span class="tag ${aSubB ? 'tag-green' : 'tag-red'}">${aSubB ? SYM.CHECK : SYM.CROSS} A ${SYM.SUBEQ} B</span>
      <span class="tag ${bSubA ? 'tag-green' : 'tag-red'}">${bSubA ? SYM.CHECK : SYM.CROSS} B ${SYM.SUBEQ} A</span>
      <span class="tag ${disjoint ? 'tag-green' : 'tag-red'}">${disjoint ? SYM.CHECK : SYM.CROSS} A ${SYM.INTER} B = ${SYM.EMPTY}</span>
      <span class="tag ${equal ? 'tag-green' : 'tag-red'}">${equal ? SYM.CHECK : SYM.CROSS} A = B</span>
    </div>`;
  drawVenn();
}

function drawVenn() {
  const canvas = document.getElementById('venn-canvas'), ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const A = parseSet(document.getElementById('setA').value), B = parseSet(document.getElementById('setB').value);
  const setA = new Set(A), setB = new Set(B);
  const inter = A.filter(x => setB.has(x)), aOnly = A.filter(x => !setB.has(x)), bOnly = B.filter(x => !setA.has(x));
  const cx = W / 2, cy = H / 2, r = H * 0.37, offset = r * 0.56, axc = cx - offset, bxc = cx + offset;

  function fillCircle(x, y, color, alpha = 0.22) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }
  function fillIntersection(color, alpha = 0.32) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(bxc, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.beginPath(); ctx.arc(axc, cy, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }
  function fillDiff(keepX, cutX, color) {
    ctx.save(); ctx.globalAlpha = 0.32; ctx.beginPath(); ctx.arc(keepX, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cutX, cy, r, 0, Math.PI * 2, true);
    ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }

  if (lastOperation === 'union') { fillCircle(axc, cy, '#5b52f5'); fillCircle(bxc, cy, '#2980b9'); fillIntersection('#8e44ad', 0.25); }
  else if (lastOperation === 'inter') { fillCircle(axc, cy, '#5b52f5', 0.06); fillCircle(bxc, cy, '#2980b9', 0.06); fillIntersection('#1e9e5a', 0.36); }
  else if (lastOperation === 'diffAB') fillDiff(axc, bxc, '#5b52f5');
  else if (lastOperation === 'diffBA') fillDiff(bxc, axc, '#2980b9');
  else if (lastOperation === 'sym') { fillDiff(axc, bxc, '#5b52f5'); fillDiff(bxc, axc, '#2980b9'); }
  else { fillCircle(axc, cy, '#5b52f5', 0.16); fillCircle(bxc, cy, '#2980b9', 0.16); }

  [[axc, '#5b52f5'], [bxc, '#2980b9']].forEach(([x, col]) => {
    ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI * 2); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
  });

  ctx.font = 'bold 14px Inter, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#5b52f5'; ctx.fillText('A', axc - r * 0.55, cy - r * 0.72);
  ctx.fillStyle = '#2980b9'; ctx.fillText('B', bxc + r * 0.55, cy - r * 0.72);

  function drawItems(items, x) {
    ctx.font = '11px Fira Code, monospace'; ctx.fillStyle = '#171a2c';
    const shown = items.slice(0, 4);
    if (items.length > 4) shown.push(`+${items.length - 4}`);
    const startY = cy - ((shown.length - 1) * 16) / 2;
    shown.forEach((el, i) => ctx.fillText(el, x, startY + i * 16));
  }
  drawItems(aOnly, axc - offset * 0.75); drawItems(inter, cx); drawItems(bOnly, bxc + offset * 0.75);
}

function resizeVenn() {
  const canvas = document.getElementById('venn-canvas');
  const maxW = Math.min(380, canvas.parentElement.clientWidth - 2);
  if (maxW > 100) { canvas.width = maxW; canvas.height = Math.round(maxW * 0.6); drawVenn(); }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('setA').addEventListener('input', () => computeSet(lastOperation));
  document.getElementById('setB').addEventListener('input', () => computeSet(lastOperation));
  window.addEventListener('resize', resizeVenn);
  resizeVenn(); computeSet('union');
});
