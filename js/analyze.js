// The sums: net price, how the letter reached its own figure, the ten checks, and the questions to ask.
import { sourceOf } from './classify.js';

// 2026-27 federal rules for a first-year dependent student. Sources are listed in the README.
export const RULES = { year: '2026–27', first: 5500, firstSub: 3500, firstIndep: 9500, plusYear: 20000, plusAll: 65000, rate: 6.52, plusRate: 9.07 };
export const money = (n) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const sum = (xs) => xs.reduce((a, x) => a + x.amount, 0);
export const monthly = (p, rate, years = 10) => { const r = rate / 1200, n = years * 12; return p * r / (1 - (1 + r) ** -n); };
const NAMES = { gift: 'gift aid', loan: 'student loans', plus: 'the parent loan', work: 'work-study' };

/** `typed` is a yearly cost that a person entered, used when the letter gives none. */
export function analyze({ items, text }, typed = 0) {
  const of = (t) => items.filter((i) => i.type === t);
  const gift = sum(of('gift')), loan = sum(of('loan')), plus = sum(of('plus')), work = sum(of('work')), unsure = sum(of('unsure'));
  const costs = of('cost'), itemized = sum(costs), kinds = new Set(costs.flatMap((c) => (c.costs ?? []).map((k) => k.kind)));
  const billed = (c) => (c.costs ?? []).some((k) => k.bill === 'direct');
  const totals = of('total').filter((t) => t.of === 'cost');
  const alls = totals.filter((t) => t.part === 'all'), top = Math.max(0, ...alls.map((t) => t.amount));
  // Two columns that each end in "Total costs" are two parts, not one full total.
  const stated = alls.length > 1 && top < itemized - 2 && Math.abs(sum(alls) - itemized) <= 2 ? 0 : top;
  const directLine = totals.find((t) => t.part === 'direct')?.amount ?? 0;
  const direct = directLine || sum(costs.filter(billed));
  const inLetter = Math.max(stated, itemized, directLine);
  const coa = Math.max(inLetter, typed);

  // Which kinds of cost does the letter leave out? A full total with no breakdown is not "missing" costs.
  const need = [['tuition', ['tuition', 'fees']], ['housing', ['housing']], ['food', ['food']], ['books', ['books']], ['living extras such as transport', ['transport', 'personal']]];
  const missing = need.filter(([, k]) => !k.some((x) => kinds.has(x))).map(([n]) => n);
  const namedTotal = stated > 0 && stated >= itemized - 2;
  const complete = typed > 0 || (inLetter > 0 && (!missing.length || (namedTotal && !costs.length)));

  const net = coa ? coa - gift : null;
  const claims = of('claim').filter((c) => c.amount > 0 || /net|remaining|balance|owe/i.test(c.label)).map((c) => ({ ...c, ...explain(c.amount) }));

  // Work backwards: which costs, minus which aid, gives the letter's figure?
  function explain(amount) {
    const bases = [['the full cost', stated], ['only the costs the college bills', direct], ['the costs it lists', itemized]].filter(([, v], i, a) => v > 0 && a.findIndex((b) => b[1] === v) === i);
    const parts = [['gift', gift], ['loan', loan], ['plus', plus], ['work', work]].filter(([, v]) => v > 0);
    let best = null;
    for (const [name, base] of bases) for (let m = 0; m < 1 << parts.length; m++) {
      const used = parts.filter((_, i) => m >> i & 1);
      if (Math.abs(base - used.reduce((a, [, v]) => a + v, 0) - amount) <= 2 && (!best || used.length < best.used.length)) best = { base: name, value: base, used: used.map(([k]) => k) };
    }
    if (!best) return { solved: null };
    const extra = best.used.filter((k) => k !== 'gift');
    return { solved: best, fair: !extra.length && best.used.includes('gift') && best.value >= coa - 2 && complete, extra };
  }

  const aid = items.filter((i) => ['gift', 'loan', 'plus', 'work'].includes(i.type));
  const checks = tenChecks();
  function tenChecks() {
    const plain = text.replace(/\s+/g, ' ');
    const typeWord = { gift: /grant|scholarship|waiver|gift|remission/i, loan: /\bloans?\b/i, plus: /\bloans?\b/i, work: /work/i };
    const runs = aid.filter((a, i) => !i || a.type !== aid[i - 1].type).map((a) => a.type), kindsOfAid = new Set(aid.map((a) => a.type));
    const mixed = runs.length > kindsOfAid.size || (kindsOfAid.size > 1 && new Set(aid.map((a) => a.under)).size === 1 && !items.some((i) => i.type === 'total' && ['gift', 'loan'].includes(i.of)));
    const noType = aid.filter((a) => !typeWord[a.type].test(a.label)), noSource = aid.filter((a) => !sourceOf(a.label));
    const list = (xs) => xs.slice(0, 3).map((x) => `“${x.label}”`).join(', ') + (xs.length > 3 ? ` and ${xs.length - 3} more` : '');
    const fairClaim = claims.some((c) => c.fair), award = /\baward(s|ed)?\b(?! years?\b)/i.exec(plain);
    const details = /\brepa(id|y|yment)\b|\binterest\b|\brenew\w*|\bGPA\b|not guaranteed|contingent upon/i.exec(plain);
    const next = /\b(accept|decline|deadline|log ?in|next steps?)\b/i.exec(plain);
    return [
      ['Lists each cost, billed and not billed', !missing.length, missing.length ? (kinds.size ? `Not found: ${missing.join(', ')}.` : 'No costs are listed.') : 'Tuition, housing, food, books and living costs are all there.', 55],
      ['Gives one full yearly cost', namedTotal && !missing.length || (namedTotal && !costs.length), !namedTotal ? 'No full cost of attendance was found.' : missing.length && costs.length ? 'The total leaves out the costs above.' : `It says ${money(stated)}.`, 55],
      ['Takes only gift aid off the cost', fairClaim, claims.length ? (fairClaim ? 'Its net price is the full cost minus gift aid.' : claims[0].solved ? `It took off ${words(claims[0]) || 'nothing'}${claims[0].solved.value < coa - 2 || !complete ? ', from costs that are not complete' : ''}.` : 'Its figure could not be matched to its own numbers.') : 'It never says what is left to pay.', 91],
      ['Keeps gifts, loans and work apart', !mixed, mixed ? 'Different kinds of aid share one list.' : 'Each kind has its own place.', 15],
      ['Leaves out a parent loan, or sets it apart', !plus, plus ? `It counts ${money(plus)} that a parent would have to borrow.` : 'No parent loan is counted.', 21],
      ['Says what type each aid is', !noType.length, noType.length ? `The type is missing from ${list(noType)}.` : 'Every line names its type.', 24],
      ['Says who each aid comes from', !noSource.length, noSource.length ? `No clear source for ${list(noSource)}.` : 'Every line names its source.', 58],
      ['Tells you what to do next', !!next, next ? `It mentions “${next[0]}”.` : 'No steps, deadline or portal were found.', 53],
      ['Explains the conditions', !!details, details ? `It mentions “${details[0]}”.` : 'Nothing about repaying, interest or keeping the aid.', 65],
      ['Does not call the offer an “award”', !award, award ? `It says “${award[0]}”. Loans are not awards.` : 'It does not use the word.', 76],
    ].map(([name, pass, note, fail]) => ({ name, pass, note, fail }));
  }

  const flags = [];
  const sub = sum(of('loan').filter((l) => l.kind === 'sub')), fed = sum(of('loan').filter((l) => ['sub', 'unsub'].includes(l.kind)));
  const hidden = of('loan').filter((l) => l.hidden);
  if (hidden.length) flags.push(`${hidden.length === 1 ? 'One loan is' : `${hidden.length} loans are`} listed without the word “loan”: ${hidden.map((h) => `“${h.label}”`).join(', ')}.`);
  if (fed > RULES.first) flags.push(`The federal student loans add up to ${money(fed)}. A first-year student who is a dependent can borrow ${money(RULES.first)} a year. More is possible if you are independent or a parent was refused a PLUS loan.`);
  if (sub > RULES.firstSub) flags.push(`It lists ${money(sub)} in subsidized loans. The first-year limit is ${money(RULES.firstSub)}.`);
  if (plus > RULES.plusYear) flags.push(`It lists ${money(plus)} in Parent PLUS loans. For new borrowers since July 1, 2026, the limit is ${money(RULES.plusYear)} a year.`);
  if (of('gift').some((g) => g.watch)) flags.push('A TEACH Grant turns into a loan if the teaching service is not finished.');
  if (stated && itemized > stated + 2) flags.push(`The costs it lists add up to ${money(itemized)}, more than the ${money(stated)} it gives as the total.`);

  const ask = [];
  if (!inLetter) ask.push('What is the full cost of attendance for one year, with tuition, fees, housing, food, books, transport and personal costs listed one by one?');
  else if (missing.length && costs.length) ask.push(`The offer does not list ${join(missing)}. What does the college estimate for ${missing.length > 1 ? 'each of these' : 'this'}?`);
  const bad = claims.find((c) => c.extra?.length);
  if (bad) ask.push(`The offer says “${bad.label}: ${money(bad.amount)}”. That figure takes off ${words(bad)}. Can you confirm the price after grants and scholarships only?`);
  const odd = claims.find((c) => !c.solved);
  if (odd && coa && gift) ask.push(`The offer says “${odd.label}: ${money(odd.amount)}”, but its own lines give ${money(net)} after grants and scholarships. Which is right?`);
  for (const u of of('unsure')) ask.push(`Is “${u.label}” (${money(u.amount)}) a grant, a loan or something else?`);
  if (hidden.length) ask.push(`Can you confirm that ${join(hidden.map((h) => `“${h.label}”`))} ${hidden.length > 1 ? 'are loans' : 'is a loan'} that I would repay?`);
  if (gift) ask.push('Which grants and scholarships renew every year, for how many years, and what grades do I need to keep them?');
  if (plus) ask.push('The offer includes a Parent PLUS loan. What are our options if my parent is refused it or does not want to borrow?');
  if (work) ask.push('Is the work-study job guaranteed, or do I have to find one? What do students here usually earn in a year?');
  ask.push('If my family’s finances have changed, how do I ask for a review of this offer?');

  return { gift, loan, plus, work, unsure, coa, inLetter, typed, direct, itemized, missing: typed ? [] : missing, complete, net, claims, checks, score: checks.filter((c) => c.pass).length, flags, ask, aid, costs };
}

export const join = (xs) => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1);
/** "gift aid, student loans and work-study" for a claim that was worked out. */
export const words = (c) => c.solved ? join(c.solved.used.map((k) => NAMES[k])) : '';
