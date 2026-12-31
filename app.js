import { parse } from './js/parse.js'; import { analyze, money, monthly, join, RULES } from './js/analyze.js'; import { SAMPLES } from './js/samples.js'; import { readPdf } from './js/pdf.js';
const $ = (id) => document.getElementById(id), esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const TYPE = { gift: 'Free money', loan: 'Student loan', plus: 'Parent loan', work: 'Work-study', cost: 'Cost', unsure: 'Not sure', claim: 'The letter’s figure', total: 'A total', info: 'Formula number', ignore: 'Ignore' };
const TAG = { gift: 'Free', loan: 'Loan', plus: 'Parent loan', work: 'Job', cost: 'Cost', unsure: 'Unclear', claim: 'Says' };
const make = (o, sample) => ({ ...o, sample, typed: o.typed ?? 0, doc: parse(o.text) });
let offers = SAMPLES.map((s) => make(s, true)), at = 0;

const A = (o) => analyze(o.doc, o.typed);
const claimOf = (a) => a.claims.filter((c) => c.amount < (a.coa || Infinity)).sort((x, y) => (y.extra?.length ?? 0) - (x.extra?.length ?? 0) || x.amount - y.amount)[0] ?? null;

function draw() {
  const o = offers[at], a = A(o);
  $('tabs').innerHTML = offers.map((x, i) => `<button data-tab="${i}" aria-current="${i === at}">${esc(x.name)}${x.note ? `<span>${esc(x.note)}</span>` : ''}</button>`).join('');
  drawPaper(o); drawAnswer(o, a); drawLines(o); drawClear(o, a); drawChecks(a); drawAsk(a); drawCompare();
}
function drawPaper(o) {
  const by = new Map(); for (const i of o.doc.items) for (const r of i.rows) if (!by.has(r) || i.type !== 'total') by.set(r, i);
  $('paper').innerHTML = (o.sample ? '<p class="eg">A made-up example. Real letters do each of these things.</p>' : '') + o.text.split('\n').map((l, r) => {
    const i = by.get(r), t = i && TAG[i.type], cut = l.search(/\t|\s{2,}\$?\d/), a = cut > 0 ? l.slice(0, cut) : l, b = cut > 0 ? l.slice(cut).trim().replace(/\t/g, '  ') : '';
    const show = i && i.amounts.length > 1 && t ? money(i.amount) : b;
    return `<div class="${t ? i.type : ''}"${t ? ` title="${esc(i.why)}"` : ''}><span>${esc(a)}</span><span class="n">${esc(show)}</span>${t ? `<span class="tag">${t}</span>` : ''}</div>`;
  }).join('');
}
function drawAnswer(o, a) {
  const c = claimOf(a), wrong = c && !c.fair && c.solved, left = a.coa - a.gift - a.loan - a.plus - a.work;
  const parts = [['gift', 'Free money, never repaid', a.gift], ['loan', 'Student loans, repaid by you', a.loan], ['plus', 'Parent loan, repaid by a parent', a.plus], ['work', 'Work-study, if you find the job', a.work], ['unsure', 'Not clear from the letter', a.unsure], ['left', 'Not covered at all', Math.max(0, left - a.unsure)]].filter(([, , v]) => v > 0);
  let h = '';
  if (c) h += `<p class="says">The letter says <b>${wrong ? `<s>${money(c.amount)}</s>` : money(c.amount)}</b> is left.</p>`;
  else h += `<p class="says">The letter never says what is left to pay.</p>`;
  if (a.net === null) h += `<p class="price"><small>The yearly price after free money</small>Unknown</p><p class="how">It lists aid, but no costs. Find “cost of attendance” on the college’s website and type it here.</p>`;
  else {
    h += `<p class="price"><small>${a.complete ? 'The yearly price after free money' : 'The yearly price after free money is at least'}</small>${money(a.net)}</p><p class="how">`;
    if (c?.extra?.length) h += `The letter reached ${money(c.amount)} by also taking off ${esc(join(c.solved.used.filter((k) => k !== 'gift').map((k) => ({ loan: 'student loans', plus: 'a parent loan', work: 'pay from a job' })[k])))}.`;
    else if (c && !c.solved) h += `The lines in the letter add up to a different price than the ${money(c.amount)} it gives. Ask the college which is right.`;
    else if (c?.fair) h += 'The letter does this right. Its price is the full cost minus free money only.';
    if (!a.complete) h += ` It also leaves out ${esc(join(a.missing))}.`;
    h += '</p>';
  }
  if (parts.length) h += `<div id="bar" aria-hidden="true">${parts.map(([k, , v]) => `<i class="${k}" style="flex:${v} 0 0"></i>`).join('')}</div><ul id="key">${parts.map(([k, n, v]) => `<li><i class="${k}"></i>${n}<b>${money(v)}</b></li>`).join('')}</ul>`;
  if (!a.inLetter || !a.complete || a.typed) h += `<div class="need"><label for="cost">Full yearly cost, from the college’s website</label><input id="cost" inputmode="numeric" value="${a.typed || ''}" placeholder="$"><button id="cost-ok">Use it</button></div>`;
  const pay = []; if (a.loan) pay.push(`One year of these student loans costs about ${money(monthly(a.loan, RULES.rate))} a month for ten years after college.`);
  if (a.plus) pay.push(`One year of the parent loan costs about ${money(monthly(a.plus, RULES.plusRate))} a month for ten years.`);
  const f = [...a.flags, ...(pay.length ? [pay.join(' ')] : [])];
  if (f.length) h += `<div class="flags">${f.map((x) => `<p>${esc(x)}</p>`).join('')}</div>`;
  $('answer').innerHTML = h;
}
function drawLines(o) {
  const HOW = { added: 'The terms were added up.', guess: 'Check the amount: it was not clear which column is the year.' };
  $('lines').innerHTML = o.doc.items.map((i) => `<div class="row"><span class="nm">${esc(i.label)}</span>
    <select id="t${i.id}" data-i="${i.id}" class="${i.type}" aria-label="What ${esc(i.label)} is">${Object.entries(TYPE).map(([k, n]) => `<option value="${k}"${k === i.type ? ' selected' : ''}>${n}</option>`).join('')}</select>
    <input id="a${i.id}" data-a="${i.id}" inputmode="decimal" value="${Math.round(i.amount).toLocaleString('en-US')}" aria-label="Yearly amount of ${esc(i.label)}">
    <span class="why">${i.mine ? 'You set this.' : esc(i.why)}${i.hidden && !i.mine ? ' <b>Easy to miss.</b>' : ''}${HOW[i.how] && !i.mine ? ` ${HOW[i.how]}` : ''}</span></div>`).join('')
    + (o.doc.skipped.length ? `<details><summary>${o.doc.skipped.length} other number${o.doc.skipped.length > 1 ? 's' : ''} in the text, not counted</summary><ul>${o.doc.skipped.map((s) => `<li>${esc(s.text)}</li>`).join('')}</ul></details>` : '')
    || '<p style="padding:16px 0">No amounts were found. Paste the part of the offer with dollar amounts in it.</p>';
}
function drawClear(o, a) {
  const list = (t) => a.aid.filter((i) => i.type === t).map((i) => dl(i.label, money(i.amount))).join(''), dl = (n, v, c = '') => `<div class="${c}"><dt>${esc(n)}</dt><dd>${v}</dd></div>`;
  const unsure = o.doc.items.filter((i) => i.type === 'unsure');
  let h = `<p class="t">${esc(o.name)}: one year</p><h3>What it costs</h3><dl>${a.costs.map((c) => dl(c.label, money(c.amount))).join('')}${a.missing.map((m) => dl(m[0].toUpperCase() + m.slice(1), 'not in the letter', 'gap')).join('')}${a.coa ? dl(a.complete ? 'Full cost' : 'Cost so far', money(a.coa), 'sum') : ''}</dl>`;
  h += `<h3>Free money</h3><dl>${list('gift') || dl('None that the letter makes clear', '$0')}${a.gift ? dl('Total free money', money(a.gift), 'sum') : ''}</dl>`;
  h += `<dl>${dl(a.complete || a.net === null ? 'Your price for the year' : 'Your price for the year, at least', a.net === null ? 'unknown' : money(a.net), 'big')}</dl>`;
  if (a.loan || a.plus || a.work) h += '<h3>Ways to pay that price</h3>';
  if (a.loan) h += `<dl>${list('loan')}</dl><p>Student loans. You repay these with interest. You can say no, or take less.</p>`;
  if (a.plus) h += `<dl>${list('plus')}</dl><p>A loan a parent would apply for and repay. Approval is not certain.</p>`;
  if (a.work) h += `<dl>${list('work')}</dl><p>Wages, paid as you work, if you find a job. It does not lower the bill.</p>`;
  if (unsure.length) h += `<h3>Ask what these are</h3><dl>${unsure.map((i) => dl(i.label, money(i.amount))).join('')}</dl>`;
  $('clear').innerHTML = h;
}
function drawChecks(a) {
  $('score').textContent = `This letter does ${a.score} of 10 things a clear offer should`;
  $('checks').innerHTML = a.checks.map((c) => `<li><span class="m ${c.pass ? 'yes' : 'no'}">${c.pass ? 'Yes' : 'No'}</span><div><b>${esc(c.name)}</b>${esc(c.note)}<small>${c.fail}% of colleges miss this</small></div></li>`).join('');
}
function drawAsk(a) { $('ask').innerHTML = a.ask.map((q) => `<li>${esc(q)}</li>`).join(''); }
function drawCompare() {
  const all = offers.map((o) => { const a = A(o); return { o, a, c: claimOf(a) }; }), known = all.filter((x) => x.a.net !== null), max = Math.max(1, ...known.map((x) => x.a.net));
  known.sort((x, y) => x.a.net - y.a.net); const said = known.filter((x) => x.c).sort((x, y) => x.c.amount - y.c.amount);
  $('compare-title').textContent = said.length > 1 && said[0].o !== known[0].o ? `${said[0].o.name} looks cheapest. ${known[0].o.name} is.` : known.length > 1 ? `${known[0].o.name} costs the least` : 'Side by side';
  $('compare-note').textContent = known.length > 1 ? 'What each letter says is left to pay, and the yearly price after free money. Four years is an estimate that assumes nothing changes.' : 'Add a second offer to compare them.';
  const bar = (k, n, v, at) => `<div class="b ${k}"><i style="width:${Math.max(0.4, 62 * v / max)}%"></i><span><b>${at ? 'at least ' : ''}${money(v)}</b> &ensp;${n}</span></div>`;
  $('compare').innerHTML = [...known, ...all.filter((x) => x.a.net === null)].map(({ o, a, c }) => `<div class="cmp"><h3>${esc(o.name)}<small>${a.net === null ? 'No cost given' : `${a.complete ? 'About' : 'At least'} ${money(a.net * 4)} over four years`}</small></h3><div>${c ? bar('said', 'in the letter', c.amount) : ''}${a.net === null ? '<div class="b">The letter gives no cost, so there is no price to compare. Add it above.</div>' : bar('real', 'after free money', a.net, !a.complete)}</div></div>`).join('');
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab]'); if (t) { at = +t.dataset.tab; draw(); $('tabs').children[at].focus(); }
  if (e.target.id === 'cost-ok') useCost();
});
const num = (s) => Math.max(0, parseFloat(String(s).replace(/[^\d.]/g, '')) || 0);
function useCost() { offers[at].typed = num($('cost').value); draw(); }
$('answer').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'cost') useCost(); });
$('lines').addEventListener('change', (e) => {
  const d = e.target.dataset, i = offers[at].doc.items.find((x) => x.id === +(d.i ?? d.a)); if (!i) return;
  if (d.i) Object.assign(i, { type: e.target.value, mine: true, hidden: false, of: e.target.value === 'total' ? 'aid' : undefined, costs: i.costs ?? [] }); else Object.assign(i, { amount: num(e.target.value), mine: true });
  const id = e.target.id; draw(); $(id)?.focus();
});
$('print').onclick = () => print();
$('copy').onclick = async () => {
  const o = offers[at], text = `Hello,\n\nThank you for the financial aid offer from ${o.name}. Before I decide, I have a few questions:\n\n${A(o).ask.map((q, i) => `${i + 1}. ${q}`).join('\n')}\n\nThank you,\n`;
  try { await navigator.clipboard.writeText(text); $('copied').textContent = 'Copied'; } catch { $('copied').textContent = 'Copying is blocked here. Select the list instead.'; }
  setTimeout(() => { $('copied').textContent = ''; }, 4000);
};
const open = () => { $('form').reset(); $('f-msg').textContent = 'The file is read in this page and never sent.'; $('dlg').showModal(); };
$('add').onclick = open;
async function load(file) {
  $('f-msg').textContent = 'Reading…';
  try {
    let text;
    if (/\.txt$/i.test(file.name)) text = await file.text(); else { const pdfjs = await import('./vendor/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href; text = await readPdf(new Uint8Array(await file.arrayBuffer()), pdfjs); }
    if (text.trim().length < 20) { $('f-msg').textContent = 'This PDF is a picture, with no text inside. Copy the text from your student portal instead.'; return; }
    $('f-text').value = text; $('f-msg').textContent = `Read ${file.name}. Check the text, then press “Read it”.`;
  } catch { $('f-msg').textContent = 'That file could not be read. Paste the text instead.'; }
}
$('f-file').onchange = (e) => { if (e.target.files[0]) load(e.target.files[0]); };
addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('over'); });
addEventListener('dragleave', () => document.body.classList.remove('over'));
addEventListener('drop', (e) => { e.preventDefault(); document.body.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) { if (!$('dlg').open) open(); load(f); } });
$('form').addEventListener('submit', (e) => {
  if (e.submitter?.value !== 'ok') return;
  const text = $('f-text').value.trim(); if (!text) { e.preventDefault(); $('f-msg').textContent = 'Paste the offer first, or choose a PDF.'; $('f-text').focus(); return; }
  offers = offers.filter((o) => !o.sample);
  offers.push(make({ name: $('f-name').value.trim() || `Offer ${offers.length + 1}`, text, typed: num($('f-cost').value) }, false)); at = offers.length - 1; draw(); scrollTo(0, 0);
});
draw();
