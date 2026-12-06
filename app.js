const SYM = {
  NOT: '\u00AC', AND: '\u2227', OR: '\u2228', XOR: '\u2295', IMPL: '\u2192', BICON: '\u2194',
  EMPTY: '\u2205', UNION: '\u222A', INTER: '\u2229', MINUS: '\u2212', DELTA: '\u25B3',
  TIMES: '\u00D7', SUBEQ: '\u2286', CHECK: '\u2713', CROSS: '\u2717', MODELS: '\u22A8',
  BOT: '\u22A5', DASH: '\u2014'
};

function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  if (id === 'sets') setTimeout(resizeVenn, 40);
  if (id === 'graph') setTimeout(resizeGraphCanvas, 40);
}

function parseSet(str) {
  return [...new Set(str.split(',').map(s => s.trim()).filter(Boolean))];
}

function fmtSet(arr) {
  return arr.length === 0 ? SYM.EMPTY : '{' + arr.join(', ') + '}';
}

function powerSet(arr) {
  return arr.reduce((acc, x) => acc.concat(acc.map(s => [...s, x])), [[]]);
}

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
        document.getElementById('set-result-area').innerHTML =
          `<div class="result-label">P(A)</div><div class="result-box">|A| = ${A.length} ${SYM.IMPL} 2^${A.length} = ${1 << A.length} subsets (max 6 to list)</div>`;
        drawVenn();
        return;
      }
      result = powerSet(A).map(fmtSet);
      title = 'P(A)';
      break;
  }

  document.getElementById('set-result-area').innerHTML = `
    <div class="result-label">${title}</div>
    <div class="result-box">${op === 'power' ? '{' + result.join(', ') + '}' : fmtSet(result)}</div>
    <div style="margin-top:8px"><span class="tag tag-blue">|${title}| = ${result.length}</span></div>
  `;

  const aSubB = A.every(x => setB.has(x));
  const bSubA = B.every(x => setA.has(x));
  const disjoint = A.every(x => !setB.has(x));
  const equal = aSubB && bSubA;

  document.getElementById('card-info').innerHTML = `
    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
      <span class="tag tag-purple">|A| = ${A.length}</span>
      <span class="tag tag-purple">|B| = ${B.length}</span>
      <span class="tag tag-blue">|A ${SYM.UNION} B| = ${new Set([...A, ...B]).size}</span>
      <span class="tag tag-blue">|A ${SYM.INTER} B| = ${A.filter(x => setB.has(x)).length}</span>
      <span class="tag tag-blue">|A ${SYM.TIMES} B| = ${A.length * B.length}</span>
    </div>
    <div style="display:flex; flex-wrap:wrap; gap:8px;">
      <span class="tag ${aSubB ? 'tag-green' : 'tag-red'}">${aSubB ? SYM.CHECK : SYM.CROSS} A ${SYM.SUBEQ} B</span>
      <span class="tag ${bSubA ? 'tag-green' : 'tag-red'}">${bSubA ? SYM.CHECK : SYM.CROSS} B ${SYM.SUBEQ} A</span>
      <span class="tag ${disjoint ? 'tag-green' : 'tag-red'}">${disjoint ? SYM.CHECK : SYM.CROSS} A ${SYM.INTER} B = ${SYM.EMPTY}</span>
      <span class="tag ${equal ? 'tag-green' : 'tag-red'}">${equal ? SYM.CHECK : SYM.CROSS} A = B</span>
    </div>
  `;

  drawVenn();
}

function drawVenn() {
  const canvas = document.getElementById('venn-canvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const A = parseSet(document.getElementById('setA').value);
  const B = parseSet(document.getElementById('setB').value);
  const setA = new Set(A), setB = new Set(B);
  const inter = A.filter(x => setB.has(x));
  const aOnly = A.filter(x => !setB.has(x));
  const bOnly = B.filter(x => !setA.has(x));

  const cx = W / 2, cy = H / 2, r = H * 0.37, offset = r * 0.56;
  const axc = cx - offset, bxc = cx + offset;

  function fillCircle(x, y, color, alpha = 0.22) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }

  function fillIntersection(color, alpha = 0.32) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(bxc, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.beginPath(); ctx.arc(axc, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }

  function fillDiff(keepX, cutX, color) {
    ctx.save(); ctx.globalAlpha = 0.32;
    ctx.beginPath(); ctx.arc(keepX, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cutX, cy, r, 0, Math.PI * 2, true);
    ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }

  if (lastOperation === 'union') {
    fillCircle(axc, cy, '#5b52f5'); fillCircle(bxc, cy, '#2980b9'); fillIntersection('#8e44ad', 0.25);
  } else if (lastOperation === 'inter') {
    fillCircle(axc, cy, '#5b52f5', 0.06); fillCircle(bxc, cy, '#2980b9', 0.06); fillIntersection('#1e9e5a', 0.36);
  } else if (lastOperation === 'diffAB') {
    fillDiff(axc, bxc, '#5b52f5');
  } else if (lastOperation === 'diffBA') {
    fillDiff(bxc, axc, '#2980b9');
  } else if (lastOperation === 'sym') {
    fillDiff(axc, bxc, '#5b52f5'); fillDiff(bxc, axc, '#2980b9');
  } else {
    fillCircle(axc, cy, '#5b52f5', 0.16); fillCircle(bxc, cy, '#2980b9', 0.16);
  }

  [[axc, '#5b52f5'], [bxc, '#2980b9']].forEach(([x, col]) => {
    ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
  });

  ctx.font = 'bold 14px Inter, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#5b52f5'; ctx.fillText('A', axc - r * 0.55, cy - r * 0.72);
  ctx.fillStyle = '#2980b9'; ctx.fillText('B', bxc + r * 0.55, cy - r * 0.72);

  function drawRegionItems(items, x) {
    ctx.font = '11px Fira Code, monospace'; ctx.fillStyle = '#171a2c';
    const shown = items.slice(0, 4);
    if (items.length > 4) shown.push(`+${items.length - 4}`);
    const startY = cy - ((shown.length - 1) * 16) / 2;
    shown.forEach((el, i) => ctx.fillText(el, x, startY + i * 16));
  }

  drawRegionItems(aOnly, axc - offset * 0.75);
  drawRegionItems(inter, cx);
  drawRegionItems(bOnly, bxc + offset * 0.75);
}

function resizeVenn() {
  const canvas = document.getElementById('venn-canvas');
  const maxW = Math.min(380, canvas.parentElement.clientWidth - 2);
  if (maxW > 100) {
    canvas.width = maxW;
    canvas.height = Math.round(maxW * 0.6);
    drawVenn();
  }
}

const TT_EXAMPLES = [
  { label: `p ${SYM.AND} q`,         expr: `p ${SYM.AND} q` },
  { label: `p ${SYM.OR} q`,          expr: `p ${SYM.OR} q` },
  { label: `p ${SYM.IMPL} q`,        expr: `p ${SYM.IMPL} q` },
  { label: `p ${SYM.BICON} q`,       expr: `p ${SYM.BICON} q` },
  { label: `${SYM.NOT}p ${SYM.OR} q`,expr: `${SYM.NOT}p ${SYM.OR} q` },
  { label: 'De Morgan',              expr: `${SYM.NOT}(p ${SYM.AND} q) ${SYM.BICON} (${SYM.NOT}p ${SYM.OR} ${SYM.NOT}q)` },
  { label: 'Contrapositive',         expr: `(p ${SYM.IMPL} q) ${SYM.BICON} (${SYM.NOT}q ${SYM.IMPL} ${SYM.NOT}p)` },
  { label: 'Modus Ponens',           expr: `((p ${SYM.IMPL} q) ${SYM.AND} p) ${SYM.IMPL} q` },
  { label: 'Contradiction',          expr: `p ${SYM.AND} ${SYM.NOT}p` },
];

const ttState = { vars: [], subExprs: [], ast: null, tableRows: [], testEnv: {} };

function setupTruthTable() {
  const chipRow = document.getElementById('example-chips');
  chipRow.innerHTML = '';
  TT_EXAMPLES.forEach(ex => {
    const c = document.createElement('button');
    c.type = 'button'; c.className = 'chip'; c.textContent = ex.label;
    c.onclick = () => { document.getElementById('tt-expr').value = ex.expr; generateTruthTable(); };
    chipRow.appendChild(c);
  });
  document.getElementById('tt-expr').value = `p ${SYM.IMPL} q`;
  generateTruthTable();
}

function insertLogicToken(tok) {
  const input = document.getElementById('tt-expr');
  const isFocused = document.activeElement === input;
  const start = isFocused && input.selectionStart !== null ? input.selectionStart : input.value.length;
  const end   = isFocused && input.selectionEnd !== null   ? input.selectionEnd   : input.value.length;
  const before = input.value.slice(0, start), after = input.value.slice(end);
  const combined = (before + tok + after).replace(/ {2,}/g, ' ');
  input.value = combined;
  input.focus();
  const nextPos = Math.min(combined.length, (before + tok).replace(/ {2,}/g, ' ').length);
  input.setSelectionRange(nextPos, nextPos);
}

function backspaceTruthTable() {
  const input = document.getElementById('tt-expr');
  let val = input.value.replace(/\s+$/, '');
  if (val.length > 0) val = val.slice(0, -1).replace(/\s+$/, '');
  input.value = val;
  input.focus();
}

function clearTruthTable() {
  const input = document.getElementById('tt-expr');
  input.value = '';
  document.getElementById('tt-status').innerHTML = '';
  document.getElementById('tt-tester').innerHTML = '';
  document.getElementById('tt-table-wrap').innerHTML = '';
  ttState.vars = []; ttState.tableRows = [];
  input.focus();
}

function resetTruthTable() {
  document.getElementById('tt-expr').value = `p ${SYM.IMPL} q`;
  ttState.testEnv = {};
  generateTruthTable();
}

function showTTError(msg) {
  document.getElementById('tt-status').innerHTML = `
    <div class="tt-error-box">
      <span>${escapeHtml(msg)}</span>
      <button type="button" class="btn-box" onclick="tryAgainTruthTable()">Try Again</button>
    </div>
  `;
  document.getElementById('tt-tester').innerHTML = '';
  document.getElementById('tt-table-wrap').innerHTML = '';
}

function tryAgainTruthTable() {
  document.getElementById('tt-status').innerHTML = '';
  document.getElementById('tt-tester').innerHTML = '';
  document.getElementById('tt-table-wrap').innerHTML = '';
  const input = document.getElementById('tt-expr');
  input.focus(); input.select();
}

function tokenizeLogic(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (expr.startsWith('<->', i)) { tokens.push({ type: 'BICON' }); i += 3; continue; }
    if (expr.startsWith('->', i))  { tokens.push({ type: 'IMPL' });  i += 2; continue; }
    if (expr.startsWith('&&', i))  { tokens.push({ type: 'AND' });   i += 2; continue; }
    if (expr.startsWith('||', i))  { tokens.push({ type: 'OR' });    i += 2; continue; }
    if (ch === SYM.BICON) { tokens.push({ type: 'BICON' }); i++; continue; }
    if (ch === SYM.IMPL)  { tokens.push({ type: 'IMPL' });  i++; continue; }
    if (ch === SYM.AND || ch === '&') { tokens.push({ type: 'AND' }); i++; continue; }
    if (ch === SYM.OR  || ch === '|') { tokens.push({ type: 'OR' });  i++; continue; }
    if (ch === SYM.XOR || ch === '^') { tokens.push({ type: 'XOR' }); i++; continue; }
    if (ch === SYM.NOT || ch === '!' || ch === '~') { tokens.push({ type: 'NOT' }); i++; continue; }
    if (ch === '(') { tokens.push({ type: 'LPAREN' }); i++; continue; }
    if (ch === ')') { tokens.push({ type: 'RPAREN' }); i++; continue; }
    if (ch === '1') { tokens.push({ type: 'CONST', val: true }); i++; continue; }
    if (ch === '0') { tokens.push({ type: 'CONST', val: false }); i++; continue; }
    if (/[a-zA-Z]/.test(ch)) {
      let j = i;
      while (j < expr.length && /[a-zA-Z0-9]/.test(expr[j])) j++;
      const word = expr.slice(i, j);
      if (word.length === 1) tokens.push({ type: 'VAR', name: word });
      else {
        const up = word.toUpperCase();
        if (up === 'NOT') tokens.push({ type: 'NOT' });
        else if (up === 'AND') tokens.push({ type: 'AND' });
        else if (up === 'OR') tokens.push({ type: 'OR' });
        else if (up === 'XOR') tokens.push({ type: 'XOR' });
        else if (up === 'IMPLIES') tokens.push({ type: 'IMPL' });
        else if (up === 'IFF') tokens.push({ type: 'BICON' });
        else if (up === 'TRUE') tokens.push({ type: 'CONST', val: true });
        else if (up === 'FALSE') tokens.push({ type: 'CONST', val: false });
        else throw new Error(`Unknown word "${word}". Use p, q, r or AND, OR, NOT`);
      }
      i = j; continue;
    }
    throw new Error(`Unexpected symbol "${ch}"`);
  }
  return tokens;
}

function parseLogic(tokens) {
  let pos = 0;
  const peek = () => tokens[pos], consume = () => tokens[pos++];

  function parseBicon() {
    let left = parseImpl();
    while (peek() && peek().type === 'BICON') { consume(); left = { op: 'BICON', left, right: parseImpl() }; }
    return left;
  }
  function parseImpl() {
    const left = parseOr();
    if (peek() && peek().type === 'IMPL') { consume(); return { op: 'IMPL', left, right: parseImpl() }; }
    return left;
  }
  function parseOr() {
    let left = parseXor();
    while (peek() && peek().type === 'OR') { consume(); left = { op: 'OR', left, right: parseXor() }; }
    return left;
  }
  function parseXor() {
    let left = parseAnd();
    while (peek() && peek().type === 'XOR') { consume(); left = { op: 'XOR', left, right: parseAnd() }; }
    return left;
  }
  function parseAnd() {
    let left = parseNot();
    while (peek() && peek().type === 'AND') { consume(); left = { op: 'AND', left, right: parseNot() }; }
    return left;
  }
  function parseNot() {
    if (peek() && peek().type === 'NOT') { consume(); return { op: 'NOT', arg: parseNot() }; }
    return parsePrimary();
  }
  function parsePrimary() {
    const t = peek();
    if (!t) throw new Error('Incomplete formula');
    if (t.type === 'VAR') { consume(); return { op: 'VAR', name: t.name }; }
    if (t.type === 'CONST') { consume(); return { op: 'CONST', val: t.val }; }
    if (t.type === 'LPAREN') {
      consume();
      const inner = parseBicon();
      if (!peek() || peek().type !== 'RPAREN') throw new Error('Missing closing ")"');
      consume();
      return inner;
    }
    throw new Error('Expected a variable (p, q, r) or "("');
  }

  const ast = parseBicon();
  if (pos < tokens.length) throw new Error('Extra symbols at the end');
  return ast;
}

const OP_SYM = { AND: SYM.AND, OR: SYM.OR, XOR: SYM.XOR, IMPL: SYM.IMPL, BICON: SYM.BICON };

function formatAST(node) {
  if (node.op === 'VAR') return node.name;
  if (node.op === 'CONST') return node.val ? 'T' : 'F';
  if (node.op === 'NOT') {
    const inner = formatAST(node.arg);
    return (node.arg.op === 'VAR' || node.arg.op === 'CONST' || node.arg.op === 'NOT') ? `${SYM.NOT}${inner}` : `${SYM.NOT}(${inner})`;
  }
  const wrap = c => (c.op === 'VAR' || c.op === 'CONST' || c.op === 'NOT') ? formatAST(c) : `(${formatAST(c)})`;
  return `${wrap(node.left)} ${OP_SYM[node.op]} ${wrap(node.right)}`;
}

function collectSubExprs(ast) {
  const list = [], seen = new Set();
  function walk(node) {
    if (node.op === 'VAR' || node.op === 'CONST') return;
    if (node.op === 'NOT') walk(node.arg);
    else { walk(node.left); walk(node.right); }
    const label = formatAST(node);
    if (!seen.has(label)) { seen.add(label); list.push({ label, node }); }
  }
  walk(ast);
  if (list.length === 0 && ast.op === 'CONST') list.push({ label: formatAST(ast), node: ast });
  return list;
}

function evalAST(node, env) {
  switch (node.op) {
    case 'VAR':   return env[node.name];
    case 'CONST': return node.val;
    case 'NOT':   return !evalAST(node.arg, env);
    case 'AND':   return evalAST(node.left, env) && evalAST(node.right, env);
    case 'OR':    return evalAST(node.left, env) || evalAST(node.right, env);
    case 'XOR':   return evalAST(node.left, env) !== evalAST(node.right, env);
    case 'IMPL':  return !evalAST(node.left, env) || evalAST(node.right, env);
    case 'BICON': return evalAST(node.left, env) === evalAST(node.right, env);
  }
}

function generateTruthTable() {
  const rawExpr = document.getElementById('tt-expr').value.trim();
  const statusEl = document.getElementById('tt-status');
  if (!rawExpr) { showTTError('Syntax Error: Empty formula'); return; }

  let tokens, ast;
  try {
    tokens = tokenizeLogic(rawExpr);
    if (tokens.length === 0) throw new Error('Empty formula');
    ast = parseLogic(tokens);
  } catch (err) {
    showTTError(`Syntax Error: ${err.message}`);
    return;
  }

  const vars = [...new Set(tokens.filter(t => t.type === 'VAR').map(t => t.name))].sort();
  if (vars.length > 5) { showTTError('Max 5 variables (2^5 = 32 rows)'); return; }

  const subExprs = collectSubExprs(ast);
  const n = vars.length, rows = 1 << n;
  let trueCount = 0;
  const tableRows = [];

  for (let i = rows - 1; i >= 0; i--) {
    const env = {};
    const varVals = vars.map((v, idx) => { const val = Boolean(i & (1 << (n - 1 - idx))); env[v] = val; return val; });
    const subVals = subExprs.map(s => evalAST(s.node, env));
    const finalVal = subVals.length ? subVals[subVals.length - 1] : varVals[0];
    if (finalVal) trueCount++;
    tableRows.push({ env, varVals, subVals, finalVal });
  }

  ttState.vars = vars; ttState.subExprs = subExprs; ttState.ast = ast; ttState.tableRows = tableRows;
  const nextEnv = {};
  vars.forEach(v => { nextEnv[v] = Object.prototype.hasOwnProperty.call(ttState.testEnv, v) ? ttState.testEnv[v] : true; });
  ttState.testEnv = nextEnv;

  let verdictTag = '';
  if (trueCount === rows) verdictTag = `<span class="tag tag-green">${SYM.MODELS} Tautology (Always True)</span>`;
  else if (trueCount === 0) verdictTag = `<span class="tag tag-red">${SYM.BOT} Contradiction (Always False)</span>`;
  else verdictTag = `<span class="tag tag-blue">Contingency</span>`;

  statusEl.innerHTML = `
    <div class="tt-summary-bar">
      ${verdictTag}
      <span class="tag tag-purple">True Rows: ${trueCount} / ${rows}</span>
      <span class="tag ${trueCount > 0 ? 'tag-green' : 'tag-red'}">Satisfiable: ${trueCount > 0 ? 'Yes' : 'No'}</span>
    </div>
  `;

  renderTTTester();
  renderTruthTableGrid();
}

function renderTTTester() {
  const tester = document.getElementById('tt-tester');
  if (!ttState.vars.length || !ttState.ast) { tester.innerHTML = ''; return; }
  const res = evalAST(ttState.ast, ttState.testEnv);
  const btns = ttState.vars.map(v => {
    const val = ttState.testEnv[v];
    return `<button type="button" class="var-toggle" onclick="toggleTestVar('${v}')"><span>${v} =</span><span class="${val ? 'state-t' : 'state-f'}">${val ? 'T' : 'F'}</span></button>`;
  }).join('');
  tester.innerHTML = `
    <div class="tt-tester-bar">
      <div class="tt-tester-vars"><span class="tt-tester-title">Test Case</span>${btns}</div>
      <span class="tag ${res ? 'tag-green' : 'tag-red'}">Result: ${res ? 'T' : 'F'}</span>
    </div>
  `;
}

function renderTruthTableGrid() {
  const wrapEl = document.getElementById('tt-table-wrap');
  const { vars, subExprs, tableRows, testEnv } = ttState;

  let html = '<table class="tt-table"><thead><tr>';
  vars.forEach((v, idx) => { html += `<th class="${subExprs.length === 0 && idx === vars.length - 1 ? 'col-final' : ''}">${v}</th>`; });
  subExprs.forEach((s, idx) => { html += `<th class="${idx === subExprs.length - 1 ? 'col-final' : ''}">${escapeHtml(s.label)}</th>`; });
  html += '</tr></thead><tbody>';

  tableRows.forEach(({ env, varVals, subVals }, rowIdx) => {
    const isSelected = vars.length > 0 && vars.every(v => env[v] === testEnv[v]);
    html += `<tr class="${isSelected ? 'row-selected' : ''}" onclick="selectTableRow(${rowIdx})">`;
    varVals.forEach((v, idx) => {
      const isFinal = subVals.length === 0 && idx === varVals.length - 1;
      html += `<td class="${v ? 'val-t' : 'val-f'}${isFinal ? ' col-final' : ''}">${v ? 'T' : 'F'}</td>`;
    });
    subVals.forEach((v, idx) => {
      const isFinal = idx === subVals.length - 1;
      html += `<td class="${v ? 'val-t' : 'val-f'}${isFinal ? ' col-final' : ''}">${v ? 'T' : 'F'}</td>`;
    });
    html += '</tr>';
  });

  html += '</tbody></table>';
  wrapEl.innerHTML = html;
}

function toggleTestVar(v) { ttState.testEnv[v] = !ttState.testEnv[v]; renderTTTester(); renderTruthTableGrid(); }
function selectTableRow(rowIdx) { const r = ttState.tableRows[rowIdx]; if (r) { ttState.testEnv = { ...r.env }; renderTTTester(); renderTruthTableGrid(); } }
function escapeHtml(str) { return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

const NODE_RADIUS = 20;
const LABEL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const graphState = { nodes: [], edges: [], selected: null, directed: false, highlight: { nodes: new Map(), edges: new Set() } };

const GRAPH_PRESETS = [
  { name: 'K4 Complete',    directed: false, V: ['A','B','C','D'],         E: [['A','B'],['A','C'],['A','D'],['B','C'],['B','D'],['C','D']] },
  { name: 'C5 Cycle',       directed: false, V: ['A','B','C','D','E'],     E: [['A','B'],['B','C'],['C','D'],['D','E'],['E','A']] },
  { name: 'K2,3 Bipartite', directed: false, V: ['A','B','C','D','E'],     E: [['A','C'],['A','D'],['A','E'],['B','C'],['B','D'],['B','E']], layout: 'bipartite23' },
  { name: 'Binary Tree',    directed: false, V: ['A','B','C','D','E','F','G'], E: [['A','B'],['A','C'],['B','D'],['B','E'],['C','F'],['C','G']], layout: 'tree' },
  { name: 'DAG (Prereqs)',  directed: true,  V: ['A','B','C','D','E'],     E: [['A','C'],['B','C'],['C','D'],['C','E'],['D','E']], layout: 'dag' },
];

function setupGraph() {
  const chipRow = document.getElementById('graph-presets');
  chipRow.innerHTML = '';
  GRAPH_PRESETS.forEach((p, idx) => {
    const c = document.createElement('button');
    c.type = 'button'; c.className = 'chip'; c.textContent = p.name;
    c.onclick = () => loadGraphPreset(idx);
    chipRow.appendChild(c);
  });

  document.getElementById('directedToggle').addEventListener('change', function () {
    graphState.directed = this.checked;
    document.getElementById('directedLabel').textContent = this.checked ? 'Directed' : 'Undirected';
    document.getElementById('graph-mode-tag').textContent = this.checked ? 'G = (V, A)' : 'G = (V, E)';
    if (!this.checked) {
      const seen = new Set();
      graphState.edges = graphState.edges.filter(e => {
        const key = e.from < e.to ? `${e.from}-${e.to}` : `${e.to}-${e.from}`;
        if (seen.has(key)) return false;
        seen.add(key); return true;
      });
    }
    graphState.selected = null;
    clearAppHighlight(); syncFormalInputs(); updateGraphProps(); drawGraph();
  });

  setupCanvasPointer();
  loadGraphPreset(0);
}

function resetGraph() { loadGraphPreset(0); }

function loadGraphPreset(idx) {
  const p = GRAPH_PRESETS[idx];
  graphState.directed = p.directed;
  document.getElementById('directedToggle').checked = p.directed;
  document.getElementById('directedLabel').textContent = p.directed ? 'Directed' : 'Undirected';
  document.getElementById('graph-mode-tag').textContent = p.directed ? 'G = (V, A)' : 'G = (V, E)';

  const canvas = document.getElementById('graph-canvas');
  const W = canvas.width || 640, H = canvas.height || 390;
  graphState.nodes = p.V.map((label, i) => ({ id: i, label, x: 0, y: 0 }));
  positionNodes(p.layout, W, H);

  const labelToIdx = new Map(graphState.nodes.map((n, i) => [n.label, i]));
  graphState.edges = p.E.map(([u, v]) => ({ from: labelToIdx.get(u), to: labelToIdx.get(v) }));
  graphState.selected = null;
  clearAppHighlight(); syncFormalInputs(); updateGraphProps(); drawGraph();
}

function positionNodes(layout, W, H) {
  const n = graphState.nodes.length;
  if (n === 0) return;
  if (layout === 'bipartite23' && n === 5) {
    const lX = W * 0.3, rX = W * 0.7;
    [[lX,0.35],[lX,0.65],[rX,0.22],[rX,0.50],[rX,0.78]].forEach(([x,y], i) => { graphState.nodes[i].x = x; graphState.nodes[i].y = H * y; });
    return;
  }
  if (layout === 'tree' && n === 7) {
    [[0.5,0.18],[0.28,0.5],[0.72,0.5],[0.16,0.82],[0.40,0.82],[0.60,0.82],[0.84,0.82]].forEach(([x,y], i) => { graphState.nodes[i].x = W * x; graphState.nodes[i].y = H * y; });
    return;
  }
  if (layout === 'dag' && n === 5) {
    [[0.18,0.32],[0.18,0.68],[0.48,0.50],[0.75,0.30],[0.82,0.70]].forEach(([x,y], i) => { graphState.nodes[i].x = W * x; graphState.nodes[i].y = H * y; });
    return;
  }
  const cx = W / 2, cy = H / 2, r = Math.min(W, H) * 0.34;
  graphState.nodes.forEach((nd, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    nd.x = cx + r * Math.cos(angle); nd.y = cy + r * Math.sin(angle);
  });
}

function applyFormalGraph() {
  const rawV = document.getElementById('graph-V-input').value;
  const rawE = document.getElementById('graph-E-input').value;
  const vList = [...new Set(rawV.split(',').map(s => s.trim().toUpperCase()).filter(Boolean))].slice(0, 26);
  const edgeMatches = [...rawE.matchAll(/[\{\(\[]?\s*([A-Za-z0-9]+)\s*(?:,|->|-)\s*([A-Za-z0-9]+)\s*[\}\)\]]?/g)];
  const parsedPairs = edgeMatches.map(m => [m[1].toUpperCase(), m[2].toUpperCase()]);

  parsedPairs.forEach(([u, v]) => {
    if (!vList.includes(u) && vList.length < 26) vList.push(u);
    if (!vList.includes(v) && vList.length < 26) vList.push(v);
  });

  const oldCoords = new Map(graphState.nodes.map(nd => [nd.label, { x: nd.x, y: nd.y }]));
  const canvas = document.getElementById('graph-canvas');
  const W = canvas.width || 640, H = canvas.height || 390;

  graphState.nodes = vList.map((label, i) => ({
    id: i, label,
    x: oldCoords.has(label) ? oldCoords.get(label).x : 0,
    y: oldCoords.has(label) ? oldCoords.get(label).y : 0,
  }));
  if (graphState.nodes.some(nd => nd.x === 0 && nd.y === 0)) positionNodes('circle', W, H);

  const labelToIdx = new Map(graphState.nodes.map((nd, i) => [nd.label, i]));
  const seen = new Set();
  graphState.edges = [];

  parsedPairs.forEach(([u, v]) => {
    const from = labelToIdx.get(u), to = labelToIdx.get(v);
    if (from === undefined || to === undefined || from === to) return;
    const key = graphState.directed ? `${from}->${to}` : (from < to ? `${from}-${to}` : `${to}-${from}`);
    if (!seen.has(key)) { seen.add(key); graphState.edges.push({ from, to }); }
  });

  graphState.selected = null;
  clearAppHighlight(); syncFormalInputs(); updateGraphProps(); drawGraph();
}

function syncFormalInputs() {
  document.getElementById('graph-V-input').value = graphState.nodes.map(n => n.label).join(', ');
  const open = graphState.directed ? '(' : '{', close = graphState.directed ? ')' : '}';
  document.getElementById('graph-E-input').value = graphState.edges
    .map(e => `${open}${graphState.nodes[e.from].label},${graphState.nodes[e.to].label}${close}`).join(', ');

  const startSel = document.getElementById('app-start'), endSel = document.getElementById('app-end');
  const prevS = startSel.value, prevE = endSel.value;
  startSel.innerHTML = ''; endSel.innerHTML = '';
  graphState.nodes.forEach((n, i) => { startSel.add(new Option(n.label, i)); endSel.add(new Option(n.label, i)); });
  if (graphState.nodes[prevS]) startSel.value = prevS;
  if (graphState.nodes[prevE]) endSel.value = prevE;
  else if (graphState.nodes.length > 1) endSel.value = graphState.nodes.length - 1;
}

function setupCanvasPointer() {
  const canvas = document.getElementById('graph-canvas');
  let dragIdx = -1, downEmpty = false, startX = 0, startY = 0, moved = false;

  const getCoords = e => {
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) };
  };

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCoords(e);
    startX = x; startY = y; moved = false;
    dragIdx = graphState.nodes.findIndex(n => Math.hypot(n.x - x, n.y - y) <= NODE_RADIUS + 2);
    downEmpty = dragIdx === -1;
  });

  canvas.addEventListener('pointermove', e => {
    if (dragIdx === -1) return;
    const { x, y } = getCoords(e);
    if (Math.hypot(x - startX, y - startY) > 5) moved = true;
    if (moved) {
      const pad = NODE_RADIUS + 6;
      graphState.nodes[dragIdx].x = Math.max(pad, Math.min(canvas.width - pad, x));
      graphState.nodes[dragIdx].y = Math.max(pad, Math.min(canvas.height - pad, y));
      drawGraph();
    }
  });

  canvas.addEventListener('pointerup', e => {
    const { x, y } = getCoords(e);
    if (dragIdx >= 0 && !moved) handleNodeClick(dragIdx);
    else if (downEmpty && Math.hypot(x - startX, y - startY) < 6) handleEmptyClick(x, y);
    dragIdx = -1; downEmpty = false;
  });
}

function nextVertexLabel() {
  const used = new Set(graphState.nodes.map(n => n.label));
  for (const ch of LABEL_CHARS) if (!used.has(ch)) return ch;
  return null;
}

function handleEmptyClick(x, y) {
  const label = nextVertexLabel();
  if (!label) return;
  graphState.nodes.push({ id: graphState.nodes.length, x, y, label });
  graphState.selected = null;
  document.getElementById('graph-hint').textContent = `+Vertex ${label}`;
  clearAppHighlight(); syncFormalInputs(); updateGraphProps(); drawGraph();
}

function handleNodeClick(clickedIdx) {
  if (graphState.selected === null) {
    graphState.selected = clickedIdx;
    document.getElementById('graph-hint').textContent = `Selected ${graphState.nodes[clickedIdx].label}`;
  } else if (graphState.selected === clickedIdx) {
    graphState.selected = null;
    document.getElementById('graph-hint').textContent = 'Deselected';
  } else {
    const from = graphState.selected, to = clickedIdx;
    const dup = graphState.edges.some(e => (e.from === from && e.to === to) || (!graphState.directed && e.from === to && e.to === from));
    if (!dup) {
      graphState.edges.push({ from, to });
      document.getElementById('graph-hint').textContent = `+${graphState.nodes[from].label}${graphState.directed ? SYM.IMPL : SYM.DASH}${graphState.nodes[to].label}`;
      clearAppHighlight(); syncFormalInputs(); updateGraphProps();
    } else {
      document.getElementById('graph-hint').textContent = 'Edge exists';
    }
    graphState.selected = null;
  }
  drawGraph();
}

function removeLastEdge() {
  if (graphState.edges.length === 0) return;
  graphState.edges.pop(); graphState.selected = null;
  clearAppHighlight(); syncFormalInputs(); updateGraphProps(); drawGraph();
}

function removeLastNode() {
  if (graphState.nodes.length === 0) return;
  const lastIdx = graphState.nodes.length - 1;
  graphState.edges = graphState.edges.filter(e => e.from !== lastIdx && e.to !== lastIdx);
  graphState.nodes.pop(); graphState.selected = null;
  clearAppHighlight(); syncFormalInputs(); updateGraphProps(); drawGraph();
}

function clearGraph() {
  graphState.nodes = []; graphState.edges = []; graphState.selected = null;
  document.getElementById('graph-hint').textContent = 'Click empty: +Vertex | Click 2 vertices: +Edge | Drag: Move';
  clearAppHighlight(); syncFormalInputs(); updateGraphProps(); drawGraph();
}

function resizeGraphCanvas() {
  const canvas = document.getElementById('graph-canvas');
  const w = Math.max(280, Math.min(680, canvas.parentElement.clientWidth));
  const h = window.innerWidth <= 600 ? Math.round(w * 0.85) : 390;
  if (canvas.width !== w || canvas.height !== h) {
    const oldW = canvas.width || w, oldH = canvas.height || h;
    canvas.width = w; canvas.height = h;
    graphState.nodes.forEach(nd => { nd.x = (nd.x / oldW) * w; nd.y = (nd.y / oldH) * h; });
  }
  drawGraph();
}

function drawGraph() {
  const canvas = document.getElementById('graph-canvas'), ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(100,110,140,.12)';
  for (let gx = 20; gx < W; gx += 28) for (let gy = 20; gy < H; gy += 28) { ctx.beginPath(); ctx.arc(gx, gy, 1.3, 0, Math.PI * 2); ctx.fill(); }

  const { nodes, edges, directed, highlight } = graphState;
  const edgeSet = new Set(edges.map(e => `${e.from}-${e.to}`));

  edges.forEach(e => {
    const u = nodes[e.from], v = nodes[e.to];
    if (!u || !v) return;
    const isBiDir = directed && edgeSet.has(`${e.to}-${e.from}`);
    const isHi = highlight.edges.has(`${e.from}-${e.to}`) || (!directed && highlight.edges.has(`${e.to}-${e.from}`));
    ctx.save(); ctx.strokeStyle = isHi ? '#1e9e5a' : '#9aa5be'; ctx.lineWidth = isHi ? 3 : 2;
    if (isBiDir) {
      const dx = v.x - u.x, dy = v.y - u.y, len = Math.hypot(dx, dy) || 1;
      const cx = (u.x + v.x) / 2 + (-dy / len) * 24, cy = (u.y + v.y) / 2 + (dx / len) * 24;
      ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.quadraticCurveTo(cx, cy, v.x, v.y); ctx.stroke();
      drawArrowHead(ctx, cx, cy, v.x, v.y, isHi ? '#1e9e5a' : '#5b52f5');
    } else {
      ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke();
      if (directed) drawArrowHead(ctx, u.x, u.y, v.x, v.y, isHi ? '#1e9e5a' : '#5b52f5');
    }
    ctx.restore();
  });

  nodes.forEach((nd, idx) => {
    const isSelected = graphState.selected === idx, hiColor = highlight.nodes.get(idx);
    ctx.save();
    ctx.shadowColor = isSelected ? 'rgba(91,82,245,.35)' : 'rgba(0,0,0,.10)';
    ctx.shadowBlur = isSelected ? 12 : 5;
    ctx.beginPath(); ctx.arc(nd.x, nd.y, NODE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = isSelected ? '#5b52f5' : (hiColor || '#ffffff');
    ctx.fill();
    ctx.shadowBlur = 0; ctx.lineWidth = isSelected || hiColor ? 2.5 : 1.7;
    ctx.strokeStyle = isSelected ? '#443bd0' : (hiColor ? '#171a2c' : '#8f9bb3');
    ctx.stroke();
    ctx.font = 'bold 13px Inter, sans-serif';
    ctx.fillStyle = (isSelected || hiColor) ? '#ffffff' : '#171a2c';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(nd.label, nd.x, nd.y);
    ctx.restore();
  });
}

function drawArrowHead(ctx, x1, y1, x2, y2, color) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  if (len < 1) return;
  const ex = x2 - (dx / len) * (NODE_RADIUS + 1), ey = y2 - (dy / len) * (NODE_RADIUS + 1);
  const angle = Math.atan2(dy, dx), size = 9;
  ctx.beginPath(); ctx.moveTo(ex, ey);
  ctx.lineTo(ex - size * Math.cos(angle - Math.PI / 6), ey - size * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(ex - size * Math.cos(angle + Math.PI / 6), ey - size * Math.sin(angle + Math.PI / 6));
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

function getUndirectedAdj() {
  const adj = Array.from({ length: graphState.nodes.length }, () => []);
  graphState.edges.forEach(e => { adj[e.from].push(e.to); adj[e.to].push(e.from); });
  return adj;
}

function getDirectedAdj() {
  const adj = Array.from({ length: graphState.nodes.length }, () => []);
  graphState.edges.forEach(e => adj[e.from].push(e.to));
  return adj;
}

function isWeaklyConnected() {
  const n = graphState.nodes.length;
  if (n <= 1) return true;
  const adj = getUndirectedAdj(), vis = new Array(n).fill(false), q = [0];
  vis[0] = true; let cnt = 1;
  while (q.length) {
    const u = q.shift();
    for (const v of adj[u]) if (!vis[v]) { vis[v] = true; cnt++; q.push(v); }
  }
  return cnt === n;
}

function isStronglyConnected() {
  const n = graphState.nodes.length;
  if (n <= 1) return true;
  const adj = getDirectedAdj();
  for (let start = 0; start < n; start++) {
    const vis = new Array(n).fill(false), q = [start];
    vis[start] = true; let cnt = 1;
    while (q.length) {
      const u = q.shift();
      for (const v of adj[u]) if (!vis[v]) { vis[v] = true; cnt++; q.push(v); }
    }
    if (cnt !== n) return false;
  }
  return true;
}

function hasCycle() {
  const n = graphState.nodes.length;
  if (graphState.directed) {
    const adj = getDirectedAdj(), state = new Array(n).fill(0);
    function dfs(u) {
      state[u] = 1;
      for (const v of adj[u]) if (state[v] === 1 || (state[v] === 0 && dfs(v))) return true;
      state[u] = 2; return false;
    }
    for (let i = 0; i < n; i++) if (state[i] === 0 && dfs(i)) return true;
    return false;
  }
  const adj = getUndirectedAdj(), vis = new Array(n).fill(false);
  function dfs(u, p) {
    vis[u] = true;
    for (const v of adj[u]) {
      if (!vis[v]) { if (dfs(v, u)) return true; }
      else if (v !== p) return true;
    }
    return false;
  }
  for (let i = 0; i < n; i++) if (!vis[i] && dfs(i, -1)) return true;
  return false;
}

function checkBipartite() {
  const n = graphState.nodes.length;
  if (n === 0) return { ok: false, colors: [] };
  const adj = getUndirectedAdj(), color = new Array(n).fill(-1);
  for (let s = 0; s < n; s++) {
    if (color[s] !== -1) continue;
    color[s] = 0; const q = [s];
    while (q.length) {
      const u = q.shift();
      for (const v of adj[u]) {
        if (color[v] === -1) { color[v] = 1 - color[u]; q.push(v); }
        else if (color[v] === color[u]) return { ok: false, colors: [] };
      }
    }
  }
  return { ok: true, colors: color };
}

function checkEulerian() {
  const n = graphState.nodes.length, m = graphState.edges.length;
  if (n === 0) return SYM.DASH;
  if (m === 0) return 'Circuit';
  const adjU = getUndirectedAdj(), active = [];
  for (let i = 0; i < n; i++) if (adjU[i].length > 0) active.push(i);
  const vis = new Set([active[0]]), q = [active[0]];
  while (q.length) {
    const u = q.shift();
    for (const v of adjU[u]) if (!vis.has(v)) { vis.add(v); q.push(v); }
  }
  if (vis.size !== active.length) return 'None';
  if (!graphState.directed) {
    const odd = adjU.filter(a => a.length % 2 !== 0).length;
    return odd === 0 ? 'Circuit' : (odd === 2 ? 'Path' : 'None');
  }
  const inD = new Array(n).fill(0), outD = new Array(n).fill(0);
  graphState.edges.forEach(e => { outD[e.from]++; inD[e.to]++; });
  let startDiff = 0, endDiff = 0;
  for (let i = 0; i < n; i++) {
    const d = outD[i] - inD[i];
    if (d === 1) startDiff++;
    else if (d === -1) endDiff++;
    else if (d !== 0) return 'None';
  }
  return (startDiff === 0 && endDiff === 0) ? 'Circuit' : ((startDiff === 1 && endDiff === 1) ? 'Path' : 'None');
}

function setProp(id, text, color) {
  const el = document.getElementById(id);
  el.textContent = text;
  el.style.color = color || 'var(--text-primary)';
}

function updateGraphProps() {
  const n = graphState.nodes.length, m = graphState.edges.length;
  setProp('gp-v', n); setProp('gp-e', m);

  if (graphState.directed) {
    document.getElementById('gp-hand-label').textContent = 'deg+ = deg- = |E|';
    setProp('gp-hand', `${m} = ${m} = ${m}`, 'var(--accent-green)');
    document.getElementById('gp-struct-label').textContent = 'DAG';
  } else {
    document.getElementById('gp-hand-label').textContent = 'Sum deg(v) = 2|E|';
    setProp('gp-hand', `${2 * m} = ${2 * m}`, 'var(--accent-green)');
    document.getElementById('gp-struct-label').textContent = 'Tree';
  }

  if (n === 0) {
    ['gp-conn','gp-acyclic','gp-struct','gp-bip','gp-euler'].forEach(id => setProp(id, SYM.DASH));
    document.getElementById('gp-degrees').textContent = SYM.DASH;
    document.getElementById('gp-matrix').innerHTML = '';
    return;
  }

  const weak = isWeaklyConnected();
  const strong = graphState.directed ? isStronglyConnected() : weak;
  const acyclic = !hasCycle();
  const bip = checkBipartite();
  const euler = checkEulerian();

  if (graphState.directed) {
    setProp('gp-conn', strong ? `Strong ${SYM.CHECK}` : (weak ? 'Weak ~' : `No ${SYM.CROSS}`), strong ? 'var(--accent-green)' : (weak ? 'var(--accent-amber)' : 'var(--accent-red)'));
    setProp('gp-struct', acyclic ? `Yes ${SYM.CHECK}` : `No ${SYM.CROSS}`, acyclic ? 'var(--accent-green)' : 'var(--accent-red)');
  } else {
    setProp('gp-conn', weak ? `Yes ${SYM.CHECK}` : `No ${SYM.CROSS}`, weak ? 'var(--accent-green)' : 'var(--accent-red)');
    const isTree = weak && acyclic && m === n - 1;
    setProp('gp-struct', isTree ? `Yes ${SYM.CHECK}` : `No ${SYM.CROSS}`, isTree ? 'var(--accent-green)' : 'var(--accent-red)');
  }

  setProp('gp-acyclic', acyclic ? `Yes ${SYM.CHECK}` : `No ${SYM.CROSS}`, acyclic ? 'var(--accent-green)' : 'var(--accent-red)');
  setProp('gp-bip', bip.ok ? `Yes ${SYM.CHECK}` : `No ${SYM.CROSS}`, bip.ok ? 'var(--accent-green)' : 'var(--accent-red)');
  setProp('gp-euler', euler, euler === 'None' ? 'var(--text-muted)' : 'var(--accent1)');

  if (graphState.directed) {
    const inD = new Array(n).fill(0), outD = new Array(n).fill(0);
    graphState.edges.forEach(e => { outD[e.from]++; inD[e.to]++; });
    document.getElementById('gp-degrees').textContent = graphState.nodes.map((nd, i) => `${nd.label}(in:${inD[i]}, out:${outD[i]})`).join('  ');
  } else {
    const deg = new Array(n).fill(0);
    graphState.edges.forEach(e => { deg[e.from]++; deg[e.to]++; });
    document.getElementById('gp-degrees').textContent = graphState.nodes.map((nd, i) => `deg(${nd.label})=${deg[i]}`).join('  ');
  }

  const mat = Array.from({ length: n }, () => new Array(n).fill(0));
  graphState.edges.forEach(e => { mat[e.from][e.to] = 1; if (!graphState.directed) mat[e.to][e.from] = 1; });
  let html = '<table><thead><tr><th></th>';
  graphState.nodes.forEach(nd => { html += `<th>${nd.label}</th>`; });
  html += '</tr></thead><tbody>';
  mat.forEach((row, i) => {
    html += `<tr><th>${graphState.nodes[i].label}</th>`;
    row.forEach(val => { html += `<td style="${val ? 'color:var(--accent1);font-weight:700;' : 'color:var(--text-muted);'}">${val}</td>`; });
    html += '</tr>';
  });
  html += '</tbody></table>';
  document.getElementById('gp-matrix').innerHTML = html;
}

function clearAppHighlight() {
  graphState.highlight.nodes.clear();
  graphState.highlight.edges.clear();
  document.getElementById('app-output').textContent = SYM.DASH;
  drawGraph();
}

function runGraphApp(mode) {
  const n = graphState.nodes.length, out = document.getElementById('app-output');
  if (n === 0) { out.textContent = `V = ${SYM.EMPTY}`; return; }

  graphState.highlight.nodes.clear();
  graphState.highlight.edges.clear();

  const start = parseInt(document.getElementById('app-start').value, 10) || 0;
  const end = parseInt(document.getElementById('app-end').value, 10) || 0;
  const adj = graphState.directed ? getDirectedAdj() : getUndirectedAdj();
  adj.forEach(list => list.sort((a, b) => a - b));

  if (mode === 'bfs') {
    const vis = new Array(n).fill(false), order = [], q = [start];
    vis[start] = true;
    while (q.length) {
      const u = q.shift();
      order.push(graphState.nodes[u].label);
      graphState.highlight.nodes.set(u, u === start ? '#5b52f5' : '#1e9e5a');
      for (const v of adj[u]) if (!vis[v]) { vis[v] = true; graphState.highlight.edges.add(`${u}-${v}`); q.push(v); }
    }
    out.textContent = `BFS(${graphState.nodes[start].label}): ${order.join(` ${SYM.IMPL} `)}`;
  } else if (mode === 'dfs') {
    const vis = new Array(n).fill(false), order = [];
    function dfs(u) {
      vis[u] = true; order.push(graphState.nodes[u].label);
      graphState.highlight.nodes.set(u, u === start ? '#5b52f5' : '#2980b9');
      for (const v of adj[u]) if (!vis[v]) { graphState.highlight.edges.add(`${u}-${v}`); dfs(v); }
    }
    dfs(start);
    out.textContent = `DFS(${graphState.nodes[start].label}): ${order.join(` ${SYM.IMPL} `)}`;
  } else if (mode === 'shortest') {
    const prev = new Array(n).fill(-1), vis = new Array(n).fill(false), q = [start];
    vis[start] = true;
    while (q.length) {
      const u = q.shift();
      if (u === end) break;
      for (const v of adj[u]) if (!vis[v]) { vis[v] = true; prev[v] = u; q.push(v); }
    }
    if (!vis[end]) out.textContent = `No path ${graphState.nodes[start].label} ${SYM.IMPL} ${graphState.nodes[end].label}`;
    else {
      const path = [];
      for (let cur = end; cur !== -1; cur = prev[cur]) {
        path.unshift(cur); graphState.highlight.nodes.set(cur, '#1e9e5a');
        if (prev[cur] !== -1) graphState.highlight.edges.add(`${prev[cur]}-${cur}`);
      }
      out.textContent = `d(${graphState.nodes[start].label}, ${graphState.nodes[end].label}) = ${path.length - 1}\n` + path.map(i => graphState.nodes[i].label).join(` ${SYM.IMPL} `);
    }
  } else if (mode === 'bipartite') {
    const bip = checkBipartite();
    if (!bip.ok) out.textContent = 'Not bipartite (odd cycle)';
    else {
      const v1 = [], v2 = [];
      bip.colors.forEach((c, i) => { graphState.highlight.nodes.set(i, c === 0 ? '#5b52f5' : '#2980b9'); (c === 0 ? v1 : v2).push(graphState.nodes[i].label); });
      out.textContent = `V1 = ${fmtSet(v1)}\nV2 = ${fmtSet(v2)}`;
    }
  } else if (mode === 'topo') {
    if (!graphState.directed) out.textContent = 'Switch to Directed G = (V, A)';
    else {
      const inD = new Array(n).fill(0);
      graphState.edges.forEach(e => inD[e.to]++);
      const q = [], order = [];
      for (let i = 0; i < n; i++) if (inD[i] === 0) q.push(i);
      while (q.length) {
        const u = q.shift(); order.push(u);
        for (const v of adj[u]) { inD[v]--; if (inD[v] === 0) q.push(v); }
      }
      if (order.length !== n) out.textContent = 'Cycle detected (not a DAG)';
      else { order.forEach(i => graphState.highlight.nodes.set(i, '#5b52f5')); out.textContent = `Order: ${order.map(i => graphState.nodes[i].label).join(` ${SYM.IMPL} `)}`; }
    }
  }

  drawGraph();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('setA').addEventListener('input', () => computeSet(lastOperation));
  document.getElementById('setB').addEventListener('input', () => computeSet(lastOperation));
  document.getElementById('tt-expr').addEventListener('keydown', e => { if (e.key === 'Enter') generateTruthTable(); });
  document.getElementById('graph-E-input').addEventListener('keydown', e => { if (e.key === 'Enter') applyFormalGraph(); });
  window.addEventListener('resize', () => {
    if (document.getElementById('sets').classList.contains('active')) resizeVenn();
    if (document.getElementById('graph').classList.contains('active')) resizeGraphCanvas();
  });
  computeSet('union');
  setupTruthTable();
  setupGraph();
});
