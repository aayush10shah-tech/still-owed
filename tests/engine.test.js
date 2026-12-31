import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { classify, sourceOf, headingType } from '../js/classify.js'; import { parse, segments, yearly } from '../js/parse.js';
import { analyze, monthly, money, join } from '../js/analyze.js'; import { SAMPLES } from '../js/samples.js'; import { rowsFrom } from '../js/pdf.js';
const type = (s, u) => classify(s, u).type, run = (t, typed) => analyze(parse(t), typed), S = (n) => SAMPLES.find((s) => s.name.startsWith(n)).text;

test('all 136 published names for one federal loan are read as a loan', () => {
  const names = readFileSync(new URL('../evidence/unsub-names.txt', import.meta.url), 'utf8').split(/\r?\n/).filter((l) => l && l[0] !== '#');
  assert.equal(names.length, 136); assert.equal(names.filter((n) => !/loan/i.test(n)).length, 24);
  for (const n of names) { assert.equal(type(n), 'loan', n); assert.equal(classify(n).kind, 'unsub', n); }
});
test('a loan stays a loan under a heading for grants', () => { for (const n of ['Direct Unsubsidized L', 'Stafford Sub', 'Fed Direct Uns', 'Federal Perkins Loan']) assert.equal(type(n, 'gift'), 'loan'); });
test('gift aid', () => { for (const n of ['Federal Pell Grant', 'FSEOG', 'Estimated State MassGRANT', 'Tuition Waiver', 'NYS Tuition Assistance Program', 'FL Medallion Scholars', 'Loan Replacement Grant', 'Room Grant', 'Sup. Ed. Op. Grant']) assert.equal(type(n), 'gift', n); });
test('parent loans are kept apart', () => { for (const n of ['Direct Parent Plus Lo', 'Federal PLUS Loan', 'Parent Loan', 'Fed Direct Parent PLUS']) assert.equal(type(n), 'plus', n); });
test('work, costs, fees and claims', () => {
  for (const [n, t] of [['Federal Work-Study', 'work'], ['FWS', 'work'], ['Campus Employment', 'work'], ['Room and Board', 'cost'], ['Books & Supplies', 'cost'], ['Average Loan Fees', 'cost'], ['Estimated Net Price', 'claim'], ['Remaining balance after awards', 'claim'], ['Total Cost of Attendance', 'total'], ['Expected Family Contribution', 'info']]) assert.equal(type(n), t, n);
});
test('a name that says nothing is never counted as free money', () => { assert.equal(type('Harbor Heritage Award'), 'unsure'); assert.equal(type('Harbor Heritage Award', 'gift'), 'gift'); assert.equal(type('Harbor Heritage Award', 'mixed'), 'unsure'); });
test('a TEACH Grant carries a warning', () => assert.equal(classify('TEACH Grant').watch, true));
test('headings', () => { assert.equal(headingType('Loans you may choose (these must be repaid)'), 'loan'); assert.equal(headingType('Loans & Work-Study'), 'mixed'); assert.equal(headingType('Grants and Scholarships'), 'gift'); });
test('sources', () => { assert.equal(sourceOf('Federal Pell Grant'), 'federal'); assert.equal(sourceOf('Dean’s Scholarship'), 'college'); assert.equal(sourceOf('Merit Scholarship'), null); });

test('two costs on one line', () => assert.deepEqual(segments('Tuition $15,915\tBooks & Supplies $820').map((s) => [s.label, s.amounts]), [['Tuition', [15915]], ['Books & Supplies', [820]]]));
test('years, credits and phone numbers are not money', () => { for (const t of ['2026-2027 Award Year', 'Enroll in 12+ credits', 'Call 509-682-6810', 'ID 999999999', 'Maintain a 3.0 GPA', '58% of students']) assert.deepEqual(parse(t).items, [], t); });
test('terms and totals', () => {
  assert.equal(yearly([1000, 1000, 2000]).amount, 2000); assert.equal(yearly([2000, 1000, 1000]).amount, 2000);
  assert.equal(yearly([1000, 1000], { terms: 2 }).amount, 2000); assert.equal(yearly([1000, 0, 1000], { terms: 3 }).amount, 2000); assert.equal(yearly([1000, 1000]).how, 'guess'); assert.equal(yearly([0, 0, 0]).amount, 0);
});
test('a name split over two lines', () => { const [i] = parse('Federal Direct Parent\t$665.00 Accepted\nLoan (01)').items; assert.equal(i.type, 'plus'); assert.equal(i.amount, 665); });
test('a label above its amount', () => { const [i] = parse('Federal Pell Grant\n$3,700').items; assert.equal(i.type, 'gift'); assert.equal(i.amount, 3700); });
test('working shown in brackets is not an amount', () => assert.equal(parse('Net price ($91,956 minus $77,800):\t$14,156').items[0].amount, 14156));
test('"up to" is an offer to lend, not aid', () => { const p = parse('Parents may borrow up to $20,000 per year'); assert.equal(p.items.length, 0); assert.equal(p.skipped.length, 1); });
test('a repeated total is not counted twice', () => assert.equal(run('Scholarships and Grants $5,000\nPell Grant $3,000\nState Grant $2,000').gift, 5000));
test('PDF pieces on one height become one line', () => assert.equal(rowsFrom([{ str: '$5', x: 200, y: 100.4, w: 10, h: 10 }, { str: 'Pell', x: 10, y: 100, w: 20, h: 10 }, { str: 'next', x: 10, y: 80, w: 20, h: 10 }]), 'Pell\t$5\nnext'));

test('Ashgrove: "$1,900 left" is at least $30,900', () => {
  const a = run(S('Ashgrove')); assert.equal(a.gift, 21700); assert.equal(a.loan, 5500); assert.equal(a.plus, 21000); assert.equal(a.work, 2500); assert.equal(a.net, 30900); assert.equal(a.complete, false);
  assert.equal(a.claims[0].amount, 1900); assert.deepEqual(a.claims[0].solved.used, ['gift', 'loan', 'plus', 'work']); assert.equal(a.claims[0].fair, false); assert.equal(a.score, 1);
});
test('Lakemont: a clear letter passes all ten', () => { const a = run(S('Lakemont')); assert.equal(a.net, 14700); assert.equal(a.score, 10); assert.equal(a.flags.length, 0); });
test('Harbor & Pine: no cost means no price, until a person types one', () => { assert.equal(run(S('Harbor')).net, null); const a = run(S('Harbor'), 40000); assert.equal(a.net, 40000); assert.equal(a.unsure, 15500); assert.equal(a.complete, true); });
test('the way a figure was reached is found', () => {
  const t = 'Total cost of attendance $30,000\nState Grant $4,000\nDirect Subsidized Loan $3,500\n';
  assert.deepEqual(run(t + 'Net cost $22,500').claims[0].solved.used, ['gift', 'loan']); assert.equal(run(t + 'Net cost $26,000').claims[0].fair, true); assert.equal(run(t + 'Net cost $25,000').claims[0].solved, null);
});
test('2026-27 limits', () => { assert.match(run('Direct Parent PLUS Loan $24,000').flags.join(), /\$20,000/); assert.match(run('Direct Subsidized Loan $4,500\nDirect Unsubsidized Loan $2,000').flags.join(), /\$5,500.*\$3,500/s); });
test('loan payment', () => { assert.ok(Math.abs(monthly(5500, 6.52) - 62.5) < 0.2); });
test('words', () => { assert.equal(join(['a', 'b', 'c']), 'a, b and c'); assert.equal(money(-1200), '−$1,200'); });
test('held-out offers: no loan is ever counted as free money', async () => { const r = await import('../evidence/heldout.mjs'); assert.equal(r.danger, 0); assert.ok(r.ok / r.n >= 0.9, `${r.ok}/${r.n}`); });
