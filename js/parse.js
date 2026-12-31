// Turns the text of an offer into lines with one label and one yearly amount.
import { classify, headingType } from './classify.js';

// Money: a $ sign, a thousands comma, cents, or a bare 3 to 6 digit number that sits in its own column.
const MONEY = /\(?-?\s?\$\s?-?\d[\d,]*(?:\.\d{1,2})?\)?|\$\s?\.\d\d|(?<![\w.,/#-])-?\d{1,3}(?:,\d{3})+(?:\.\d\d)?(?![\w%/-])|(?<![\w.,/#-])\d+\.\d\d(?![\w%])|(?<=\t|^\s*|\s{2})\d{3,6}(?=\t|\s{2}|\s*$)/g;
const num = (m) => Math.abs(parseFloat(m.replace(/[^\d.]/g, '')) || 0);
const isYear = (m) => /^\s*(19|20)\d\d\s*$/.test(m);
const TERM = /\b(fall|autumn|winter|spring|summer|semester|term|quarter)\b/gi;
const GENERIC = /^(?:(?:your|total|estimated|offered|student|federal|gift|aid|and|or|other|scholarships?|grants?|waivers?|loans?|work|study|awards?|self|help)\s*)+$/i;
const clean = (s) => s.replace(/^\s*\(?[a-z0-9]{1,2}[).]\s+/i, '').replace(/[.·•\uFFFD_]{2,}/g, ' ').replace(/^[\s•·\uFFFD\-–—*:|=+]+|[\s:|=\-–—+(]+$/g, '').replace(/\s+/g, ' ').trim();

/** Split one physical line into [label, amounts] pairs. "Tuition $9 Books $2" is two pairs. */
export function segments(line) {
  const out = []; let label = '', amounts = [], at = 0, sure = false;
  for (const m of line.matchAll(MONEY)) {
    if (isYear(m[0])) continue;
    const before = line.slice(at, m.index);
    if (/[a-z]{2,}/i.test(before.replace(/\b(or|and|x)\b/gi, ''))) {
      if (amounts.length) { out.push({ label: clean(label), amounts, sure }); amounts = []; label = ''; sure = false; }
      label += before;
    }
    amounts.push(num(m[0])); sure ||= /[$,.]/.test(m[0]) || /\$\s*$/.test(before); at = m.index + m[0].length;
  }
  const rest = line.slice(at);
  if (amounts.length) out.push({ label: clean(label), amounts, sure, after: clean(rest) });
  else if (clean(line)) out.push({ label: clean(line), amounts: [] });
  return out;
}

/** One yearly figure from the amounts on a line, and how it was chosen. */
export function yearly(amounts, header) {
  const n = amounts.length, last = amounts[n - 1], sum = amounts.slice(0, -1).reduce((a, b) => a + b, 0);
  if (n === 1) return { amount: last, how: 'one' };
  if (header && !header.total && n === header.terms) return { amount: sum + last, how: 'added' };
  if (n === 2 && sum === last) return { amount: last, how: header?.total ? 'column' : 'guess' };
  if (Math.abs(sum - last) <= 2) return { amount: last, how: 'total' };
  if (n > 2 && Math.abs(amounts[0] - (sum + last - amounts[0])) <= 2) return { amount: amounts[0], how: 'total' };
  if (header?.total) return { amount: last, how: 'column' };
  return { amount: last, how: 'guess' };
}

// "($91,956 minus $77,800)" shows the working, not a new amount.
const FORMULA = /\([^()]*\$[^()]*(?:minus|less|[-–−+])\s*\$[^()]*\)/gi;
const ENDS = /\b(is|are|was|were|be|to|of|this amount|per month|monthly|per month payment)$/i;
const MORE = /^(subsidized|unsubsidized|loan|fee|grant|insurance|scholarship|opportunity|waiver|optional)\b/i;
const STOP = /^(of|per|or|and|the|to|a|an|is|for|minus|less|plus|from|at|by|in|on|with|only|approximately|about|\W)+$/i;
const PROSE = /\b(up to|you (can|may|must|will)|please|contact|click|visit|if you|subject to|in order to)\b/i;

/** Read a whole offer. Returns { items, skipped, text }. */
export function parse(text) {
  const items = [], skipped = []; let under = null, header = null, pending = null;
  text.replace(/\r/g, '').split('\n').forEach((raw, row) => {
    if (!raw.trim()) return;
    const line = raw.replace(FORMULA, ' ');
    const terms = new Set((line.match(TERM) ?? []).map((t) => t.toLowerCase())).size;
    const segs = segments(line);
    if (terms >= 2 && !segs.some((s) => s.amounts.length)) {
      header = { terms, total: /\b(total|annual|year|full|amount)\b/i.test(line.replace(/award year|aid year/gi, '')) };
      const h = headingType(line); if (h) under = h; pending = null; return;
    }
    for (const s of segs) {
      if (!s.amounts.length) {
        // "Federal Direct Parent  $665" and then "Loan (01)" on the next line: one name on two lines.
        const prev = items.at(-1);
        if (prev && row - prev.rows.at(-1) === 1 && s.label.split(' ').length <= 5 && MORE.test(s.label)) {
          const label = `${prev.label} ${s.label}`;
          prev.rows.push(row); Object.assign(prev, { label, kind: undefined, hidden: undefined }, classify(label, prev.under, prev.amounts.length > 2)); prev.read = prev.type; continue;
        }
        const h = headingType(s.label), c = classify(s.label);
        if (h && s.label.split(' ').length <= 14 && !(c.type !== 'unsure' && /\b(federal|direct|pell|stafford)\b/i.test(s.label))) under = h;
        pending = s.label.split(' ').length <= (c.type === 'claim' ? 20 : 9) ? { label: s.label, row } : null; continue;
      }
      let label = s.label, rows = [row];
      if (!/[a-z]{2,}/i.test(label)) {
        if (pending && row - pending.row <= 2) { label = pending.label; rows = [pending.row, row]; } else { skipped.push({ row, text: clean(line) }); continue; }
      }
      pending = null;
      const c = classify(label, under, s.amounts.length > 2), words = label.split(' ').length;
      const sentence = words > (['total', 'claim'].includes(c.type) ? 20 : 11) || /[a-z]{4,}[.;] [A-Z]/.test(label) || (words > 6 && PROSE.test(label)) || (ENDS.test(label) && !['total', 'claim', 'info'].includes(c.type));
      const bare = !s.sure && ['unsure', 'info'].includes(c.type);   // "Page 344" is not money
      if (bare || /^[a-z].*\.$/.test(label) || sentence || STOP.test(label.replace(/\s/g, '') && label) || /\bup to\b/i.test(label) || /^(per|an?) (credit|hour|unit|month|week)/i.test(s.after ?? '')) { skipped.push({ row, text: clean(line) }); continue; }
      const y = yearly(s.amounts, header);
      items.push({ id: items.length, label, rows, amounts: s.amounts, amount: y.amount, how: y.how, under, ...c, read: c.type });
    }
  });
  // "Scholarships and Grants $18,766" next to the grants themselves is their total, not one more grant.
  for (const i of items) {
    const generic = GENERIC.test(i.label.replace(/[^a-z ]/gi, ' ').trim());
    if (generic && ['gift', 'loan', 'work'].includes(i.type) && items.some((o) => o !== i && o.type === i.type && !GENERIC.test(o.label.replace(/[^a-z ]/gi, ' ').trim())))
      Object.assign(i, { type: 'total', read: 'total', of: i.type, why: 'A total of the lines of this kind, so it is not counted a second time.' });
  }
  return { items, skipped, text };
}
