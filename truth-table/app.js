const SYM = {
  NOT: '\u00AC', AND: '\u2227', OR: '\u2228', XOR: '\u2295',
  IMPL: '\u2192', BICON: '\u2194', MODELS: '\u22A8', BOT: '\u22A5'
};

const TT_EXAMPLES = [
  [`p ${SYM.AND} q`, `p ${SYM.AND} q`], [`p ${SYM.OR} q`, `p ${SYM.OR} q`],
  [`p ${SYM.IMPL} q`, `p ${SYM.IMPL} q`], [`p ${SYM.BICON} q`, `p ${SYM.BICON} q`],
  [`${SYM.NOT}p ${SYM.OR} q`, `${SYM.NOT}p ${SYM.OR} q`],
  ['De Morgan', `${SYM.NOT}(p ${SYM.AND} q) ${SYM.BICON} (${SYM.NOT}p ${SYM.OR} ${SYM.NOT}q)`],
  ['Contrapositive', `(p ${SYM.IMPL} q) ${SYM.BICON} (${SYM.NOT}q ${SYM.IMPL} ${SYM.NOT}p)`],
  ['Modus Ponens', `((p ${SYM.IMPL} q) ${SYM.AND} p) ${SYM.IMPL} q`],
  ['Contradiction', `p ${SYM.AND} ${SYM.NOT}p`]
];

const ttState = { vars: [], subExprs: [], ast: null, tableRows: [], testEnv: {} };
const $ = id => document.getElementById(id);
const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function setupTruthTable() {
  const row = $('example-chips');
  row.innerHTML = '';
  TT_EXAMPLES.forEach(([label, expr]) => {
    const b = Object.assign(document.createElement('button'), {
      type: 'button', className: 'chip', textContent: label
    });
    b.onclick = () => { $('tt-expr').value = expr; generateTruthTable(); };
    row.appendChild(b);
  });
  $('tt-expr').value = `p ${SYM.IMPL} q`;
  generateTruthTable();
}

function insertLogicToken(tok) {
  const el = $('tt-expr'), foc = document.activeElement === el;
  const s = foc && el.selectionStart !== null ? el.selectionStart : el.value.length;
  const e = foc && el.selectionEnd !== null ? el.selectionEnd : el.value.length;
  const before = el.value.slice(0, s);
  const pos = (before + tok).replace(/ {2,}/g, ' ').length;
  el.value = (before + tok + el.value.slice(e)).replace(/ {2,}/g, ' ');
  el.focus();
  el.setSelectionRange(Math.min(el.value.length, pos), Math.min(el.value.length, pos));
}

function backspaceTruthTable() {
  const el = $('tt-expr');
  el.value = el.value.replace(/\s+$/, '').slice(0, -1).replace(/\s+$/, '');
  el.focus();
}

function clearTruthTable() {
  $('tt-expr').value = '';
  $('tt-status').innerHTML = $('tt-tester').innerHTML = $('tt-table-wrap').innerHTML = '';
  ttState.vars = []; ttState.tableRows = [];
  $('tt-expr').focus();
}

function resetTruthTable() {
  $('tt-expr').value = `p ${SYM.IMPL} q`;
  ttState.testEnv = {};
  generateTruthTable();
}

function showTTError(msg) {
  $('tt-status').innerHTML = `<div class="tt-error-box"><span>${escapeHtml(msg)}</span>` +
    `<button type="button" class="btn-box" onclick="tryAgainTruthTable()">Try Again</button></div>`;
  $('tt-tester').innerHTML = $('tt-table-wrap').innerHTML = '';
}

function tryAgainTruthTable() {
  $('tt-status').innerHTML = $('tt-tester').innerHTML = $('tt-table-wrap').innerHTML = '';
  $('tt-expr').focus(); $('tt-expr').select();
}

const TOK_MAP = {
  '<->': 'BICON', '->': 'IMPL', '&&': 'AND', '||': 'OR', '&': 'AND', '|': 'OR',
  '^': 'XOR', '!': 'NOT', '~': 'NOT', '(': 'LPAREN', ')': 'RPAREN',
  [SYM.BICON]: 'BICON', [SYM.IMPL]: 'IMPL', [SYM.AND]: 'AND', [SYM.OR]: 'OR',
  [SYM.XOR]: 'XOR', [SYM.NOT]: 'NOT', NOT: 'NOT', AND: 'AND', OR: 'OR',
  XOR: 'XOR', IMPLIES: 'IMPL', IFF: 'BICON'
};

function tokenizeLogic(expr) {
  const tokens = [], re = /\s+|(<->|->|&&|\|\||[a-zA-Z0-9]+|.)/g;
  for (let m; (m = re.exec(expr));) {
    const raw = m[1];
    if (!raw) continue;
    const up = raw.toUpperCase();
    if (TOK_MAP[raw] || TOK_MAP[up]) tokens.push({ type: TOK_MAP[raw] || TOK_MAP[up] });
    else if (raw === '1' || up === 'TRUE') tokens.push({ type: 'CONST', val: true });
    else if (raw === '0' || up === 'FALSE') tokens.push({ type: 'CONST', val: false });
    else if (/^[a-zA-Z]$/.test(raw)) tokens.push({ type: 'VAR', name: raw });
    else throw new Error(/^[a-zA-Z0-9]+$/.test(raw)
      ? `Unknown word "${raw}". Use p, q, r or AND, OR, NOT`
      : `Unexpected symbol "${raw}"`);
  }
  return tokens;
}

function parseLogic(tokens) {
  let pos = 0;
  const peek = () => tokens[pos], take = () => tokens[pos++];
  const bin = (next, type) => {
    let left = next();
    while (peek()?.type === type) { take(); left = { op: type, left, right: next() }; }
    return left;
  };
  const pNot = () => peek()?.type === 'NOT' ? (take(), { op: 'NOT', arg: pNot() }) : pPrim();
  const pAnd = () => bin(pNot, 'AND'), pXor = () => bin(pAnd, 'XOR'), pOr = () => bin(pXor, 'OR');
  const pImp = () => { const l = pOr(); return peek()?.type === 'IMPL' ? (take(), { op: 'IMPL', left: l, right: pImp() }) : l; };
  const pBic = () => bin(pImp, 'BICON');

  function pPrim() {
    const t = peek();
    if (!t) throw new Error('Incomplete formula');
    if (t.type === 'VAR') { take(); return { op: 'VAR', name: t.name }; }
    if (t.type === 'CONST') { take(); return { op: 'CONST', val: t.val }; }
    if (t.type === 'LPAREN') {
      take(); const inner = pBic();
      if (peek()?.type !== 'RPAREN') throw new Error('Missing closing ")"');
      take(); return inner;
    }
    throw new Error('Expected a variable (p, q, r) or "("');
  }

  const ast = pBic();
  if (pos < tokens.length) throw new Error('Extra symbols at the end');
  return ast;
}

const OP_SYM = { AND: SYM.AND, OR: SYM.OR, XOR: SYM.XOR, IMPL: SYM.IMPL, BICON: SYM.BICON };
const isSimple = n => n.op === 'VAR' || n.op === 'CONST' || n.op === 'NOT';

function formatAST(n) {
  if (n.op === 'VAR') return n.name;
  if (n.op === 'CONST') return n.val ? 'T' : 'F';
  if (n.op === 'NOT') return isSimple(n.arg) ? `${SYM.NOT}${formatAST(n.arg)}` : `${SYM.NOT}(${formatAST(n.arg)})`;
  const wrap = c => isSimple(c) ? formatAST(c) : `(${formatAST(c)})`;
  return `${wrap(n.left)} ${OP_SYM[n.op]} ${wrap(n.right)}`;
}

function collectSubExprs(ast) {
  const list = [], seen = new Set();
  (function walk(n) {
    if (n.op === 'VAR' || n.op === 'CONST') return;
    if (n.op === 'NOT') walk(n.arg); else { walk(n.left); walk(n.right); }
    const label = formatAST(n);
    if (!seen.has(label)) { seen.add(label); list.push({ label, node: n }); }
  })(ast);
  if (!list.length && ast.op === 'CONST') list.push({ label: formatAST(ast), node: ast });
  return list;
}

function evalAST(n, env) {
  if (n.op === 'VAR') return env[n.name];
  if (n.op === 'CONST') return n.val;
  if (n.op === 'NOT') return !evalAST(n.arg, env);
  const l = evalAST(n.left, env), r = evalAST(n.right, env);
  return n.op === 'AND' ? l && r : n.op === 'OR' ? l || r : n.op === 'XOR' ? l !== r : n.op === 'IMPL' ? !l || r : l === r;
}

function generateTruthTable() {
  const raw = $('tt-expr').value.trim();
  if (!raw) return showTTError('Syntax Error: Empty formula');
  let tokens, ast;
  try {
    tokens = tokenizeLogic(raw);
    if (!tokens.length) throw new Error('Empty formula');
    ast = parseLogic(tokens);
  } catch (err) { return showTTError(`Syntax Error: ${err.message}`); }

  const vars = [...new Set(tokens.filter(t => t.type === 'VAR').map(t => t.name))].sort();
  if (vars.length > 5) return showTTError('Max 5 variables (2^5 = 32 rows)');

  const subExprs = collectSubExprs(ast), n = vars.length, rows = 1 << n, tableRows = [];
  let trueCount = 0;
  for (let i = rows - 1; i >= 0; i--) {
    const env = {}, varVals = vars.map((v, idx) => (env[v] = Boolean(i & (1 << (n - 1 - idx)))));
    const subVals = subExprs.map(s => evalAST(s.node, env));
    if (subVals.length ? subVals[subVals.length - 1] : varVals[0]) trueCount++;
    tableRows.push({ env, varVals, subVals });
  }

  Object.assign(ttState, { vars, subExprs, ast, tableRows });
  const nextEnv = {};
  vars.forEach(v => { nextEnv[v] = Object.prototype.hasOwnProperty.call(ttState.testEnv, v) ? ttState.testEnv[v] : true; });
  ttState.testEnv = nextEnv;

  const verdict = trueCount === rows ? `<span class="tag tag-green">${SYM.MODELS} Tautology (Always True)</span>`
    : trueCount === 0 ? `<span class="tag tag-red">${SYM.BOT} Contradiction (Always False)</span>`
    : `<span class="tag tag-blue">Contingency</span>`;
  $('tt-status').innerHTML = `<div class="tt-summary-bar">${verdict}<span class="tag tag-purple">True Rows: ${trueCount} / ${rows}</span>` +
    `<span class="tag ${trueCount ? 'tag-green' : 'tag-red'}">Satisfiable: ${trueCount ? 'Yes' : 'No'}</span></div>`;
  renderTTTester(); renderTruthTableGrid();
}

function renderTTTester() {
  if (!ttState.vars.length || !ttState.ast) return ($('tt-tester').innerHTML = '');
  const res = evalAST(ttState.ast, ttState.testEnv);
  const btns = ttState.vars.map(v => {
    const val = ttState.testEnv[v];
    return `<button type="button" class="var-toggle" onclick="toggleTestVar('${v}')"><span>${v} =</span><span class="${val ? 'state-t' : 'state-f'}">${val ? 'T' : 'F'}</span></button>`;
  }).join('');
  $('tt-tester').innerHTML = `<div class="tt-tester-bar"><div class="tt-tester-vars"><span class="tt-tester-title">Test Case</span>${btns}</div><span class="tag ${res ? 'tag-green' : 'tag-red'}">Result: ${res ? 'T' : 'F'}</span></div>`;
}

function renderTruthTableGrid() {
  const { vars, subExprs, tableRows, testEnv } = ttState;
  const thV = vars.map((v, i) => `<th class="${!subExprs.length && i === vars.length - 1 ? 'col-final' : ''}">${v}</th>`).join('');
  const thS = subExprs.map((s, i) => `<th class="${i === subExprs.length - 1 ? 'col-final' : ''}">${escapeHtml(s.label)}</th>`).join('');
  const body = tableRows.map(({ env, varVals, subVals }, rIdx) => {
    const sel = vars.length && vars.every(v => env[v] === testEnv[v]) ? 'row-selected' : '';
    const tdV = varVals.map((v, i) => `<td class="${v ? 'val-t' : 'val-f'}${!subVals.length && i === varVals.length - 1 ? ' col-final' : ''}">${v ? 'T' : 'F'}</td>`).join('');
    const tdS = subVals.map((v, i) => `<td class="${v ? 'val-t' : 'val-f'}${i === subVals.length - 1 ? ' col-final' : ''}">${v ? 'T' : 'F'}</td>`).join('');
    return `<tr class="${sel}" onclick="selectTableRow(${rIdx})">${tdV}${tdS}</tr>`;
  }).join('');
  $('tt-table-wrap').innerHTML = `<table class="tt-table"><thead><tr>${thV}${thS}</tr></thead><tbody>${body}</tbody></table>`;
}

function toggleTestVar(v) { ttState.testEnv[v] = !ttState.testEnv[v]; renderTTTester(); renderTruthTableGrid(); }
function selectTableRow(i) { if (ttState.tableRows[i]) { ttState.testEnv = { ...ttState.tableRows[i].env }; renderTTTester(); renderTruthTableGrid(); } }

document.addEventListener('DOMContentLoaded', () => {
  $('tt-expr').addEventListener('keydown', e => { if (e.key === 'Enter') generateTruthTable(); });
  setupTruthTable();
});
