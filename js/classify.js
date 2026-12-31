// Decides what one line of a college aid offer is. No AI: a list of rules, tried in order,
// and every answer carries the reason, so a person can check it.
//
// Types: gift (never repaid), loan (student repays), plus (a parent repays), work (earned later),
//        cost, total (a sum the letter worked out), claim (what the letter says is left to pay),
//        unsure (counted as nothing until a person decides).

const has = (re, s) => { const m = re.exec(s); return m ? m[0].trim() : null; };

const CLAIM = /\bnet (price|cost|costs|amount|balance|due)\b|\b(remaining|outstanding|unmet|uncovered)\b.*\b(cost|costs|balance|need|amount|expenses?)\b|\b(cost|costs|balance|need|amount|expenses?)\b.*\b(remaining|outstanding|not covered|left)\b|\bremaining\b\s*$|out[- ]of[- ]pocket|\bbalance (due|owed)\b|\b(estimated|total) (balance|bill|amount due)\b|\b(costs?|balance|price|amount|total)\b.*[ (](after|less|minus) .*(aid|awards?|grants?|scholarships?|loans?|gift)|(amount|what) you(r family)? (will |may |would )?(pay|owe)|\bfamily (pays|responsibility|obligation)\b|\bunmet need\b/i;
const NEED = /\b(EFC|SAI)\b|expected family contribution|\b(parent|student|family)\w*(\(s\))?['’]?s?['’]? (contribution|share)\b|student aid index|estimated family contribution|\b(financial|initial|demonstrated) need\b|^\s*need\s*:?\s*$/i;
const COA = /cost of attendance|\bCOA\b|\btotal\b.*\b(cost|costs|expenses|budget)\b|\btotal (estimated )?(cost|costs|expenses|budget)\b|\b(estimated|student) (student )?budget\b/i;
const TOTAL = /\b(sub-?)?totals?\b|\ball aid\b|\bsum of\b/i;

const FEE = /\b(loan|origination)s?\b.*\bfees?\b/i;
const TEACH = /\bTEACH\b/;
const PLUS = /\bplus\b/i;
const WORK = /^work$|work[- ]?study|\bwork ?st\w*|\bfws(p)?\b|\b(student|campus) (employment|job)s?\b|\bemployment\b/i;
const GIFT_LOANWORD = /\b(no[- ]loan|loan[- ](replacement|free))\b.*\b(grant|scholarship|award)\b/i;
const LOAN = /\bloans?\b|\bloa\b|\bln\b|\blo\s*$|\bstafford\b|\bstaf+r?d?\.?\b|\bunsub\w*|\bun-?sub\w*|\bdunsub\b|\busub\b|\bsubsid(i[sz]ed|zd|ize)?\b|\bsub\b|\bperkins\b|\bdirect uns\b|\buns stafford\b|\bborrow\w*/i;
const GIFT = /\bsupp?\w*\.? ed\w*\.? ?op\w*|\bfed\w*\.? supp\w* ed\w*|(?<!i)grants?\b|\bgrnt\b|\bscholar\w*|\bschlr?s?h?p?\b|\bpell\b|\bf?seog\b|\bwaivers?\b|\bremission\b|\bmerit\b|\bfellowship\b|\bbursary\b|\b(tuition (exchange|discount|award|benefit|assistance|credit)|assistance program|TAP)\b|\bdiscount\b|\bgift\b|\bpromise\b/i;

const COSTS = [
  ['tuition', 'direct', /\btuition\b/i],
  ['fees', 'direct', /\bfees?\b/i],
  ['housing', 'direct', /\bhousing\b|\broom\b|\brent\b|\bresidence\b|\bliving\b|\bdorm\b|\blodging\b/i],
  ['food', 'direct', /\bfood\b|\bmeals?\b|\bboard\b|\bdining\b/i],
  ['books', 'indirect', /\bbooks?\b|\bsupplies\b|\bcourse materials\b|\btextbooks?\b|\bequipment\b|\bcomputer\b|\btechnology\b/i],
  ['transport', 'indirect', /\btransport\w*\b|\btravel\b/i],
  ['personal', 'indirect', /\bpersonal\b|\bmisc\w*\b|\bother education\w* costs?\b|\bincidentals?\b/i],
  ['insurance', 'indirect', /\bhealth insurance\b|\binsurance\b/i],
];

const SOURCES = [
  ['federal', /\bfed\w*\b|\bfdrl\b|\bpell\b|\bf?seog\b|\bstafford\b|\bdirect\b|\bplus\b|\bperkins\b|\bfws\b|\bteach\b/i],
  ['state', /\bstate\b|\b(alabama|alaska|arizona|arkansas|california|cal grant|colorado|connecticut|delaware|florida|fl|georgia|hawaii|idaho|illinois|il|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|tex|utah|vermont|virginia|washington|wisconsin|wyoming|phea+|map grant|tops)\b/i],
  ['college', /\buniversity\b|\bcollege\b|\binstitut\w*\b|\bcampus\b|\bpresident\w*\b|\bdean\w*\b|\bprovost\w*\b|\bchancellor\w*\b|\btrustee\w*\b|\balumni\b/i],
  ['private', /\bprivate\b|\boutside\b|\bexternal\b/i],
];
// Initials such as "USF Scholars Gold Award" name the college.
const INITIALS = /\b(?!SEOG|EST|PLUS|TEACH|LN|LO|DL|GPA|UG)[A-Z]{2,5}\b/;
export const sourceOf = (label) => SOURCES.find(([, re]) => re.test(label))?.[0] ?? (label !== label.toUpperCase() && INITIALS.test(label) ? 'college' : null);

export const costsIn = (label) => COSTS.filter(([, , re]) => re.test(label)).map(([kind, bill]) => ({ kind, bill }));

/** What a heading says about the lines under it: 'gift', 'loan', 'work', 'cost', 'mixed' or null. */
export function headingType(text) {
  const t = text.replace(/not (including|counting).*$/i, '');
  if (t.split(/\s+/).length > 14) return null;
  const g = GIFT.test(t), l = /\bloans?\b/i.test(t), w = WORK.test(t);
  if (g + l + w > 1) return 'mixed';
  if (g) return 'gift'; if (l) return 'loan'; if (w) return 'work';
  if (/self[- ]help|\bawards?\b|\baid\b|\bfund\b/i.test(t)) return 'mixed';
  if (/\bcosts?\b|\bexpenses\b|\bcharges\b|\bbudget\b/i.test(t)) return 'cost';
  return null;
}

/** Classify a label. `under` is the type of the nearest heading above it; `table` means the line sits in a table of terms. */
export function classify(raw, under = null, table = false) {
  const s = raw.replace(/\s+/g, ' ').replace(/[*†‡]+/g, '').trim();
  const r = (type, why, extra = {}) => ({ type, why, ...extra });
  let w;
  if (NEED.test(s)) return r('info', 'A formula number, not money you are given or charged.');
  if ((w = has(CLAIM, s))) return r('claim', 'The letter’s own figure for what is left to pay.');
  if (COA.test(s) && !GIFT.test(s) && !/\bloans?\b(?! fees?)/i.test(s)) {
    const part = /\bindirect\b|non-?bill|\bother (estimated )?(costs|expenses)\b|payable to others/i.test(s) ? 'indirect'
      : /\bdirect\b|\bbill(ed|able)\b|payable to|\bcharges\b/i.test(s) ? 'direct' : 'all';
    return r('total', 'A total of costs, worked out by the college.', { of: 'cost', part });
  }
  if (TOTAL.test(s)) {
    const g = GIFT.test(s), l = /\bloans?\b/i.test(s), k = WORK.test(s);
    if (!g && !l && !k && under === 'cost') return r('total', 'A total of costs, worked out by the college.', { of: 'cost', part: 'all' });
    return r('total', 'A total, so it is not counted a second time.', { of: g && !l && !k ? 'gift' : l && !g ? 'loan' : 'aid' });
  }
  if (FEE.test(s)) return r('cost', 'A fee charged for borrowing.', { costs: [{ kind: 'loan fees', bill: 'indirect' }] });
  if (GIFT_LOANWORD.test(s)) return r('gift', 'A grant given in place of a loan.');
  if (TEACH.test(s) && /grant/i.test(s)) return r('gift', 'A TEACH Grant. It turns into a loan if you do not finish the teaching service it requires.', { watch: true });
  if (PLUS.test(s) && /\b(parent|loans?|lo|ln|direct|fed\w*)\b/i.test(s)) return r('plus', '“PLUS” is a federal loan. A parent applies for it, may be turned down, and repays it.');
  if ((w = has(WORK, s))) return r('work', `“${w}” is pay for a job you still have to find. It does not lower the bill.`);
  if ((w = has(LOAN, s))) {
    if (/\bparent\b/i.test(s)) return r('plus', 'A loan in a parent’s name. The parent repays it.');
    const says = /\bloans?\b/i.test(s);
    const kind = /\bun-?s|\bunsub|\busub\b|\bdunsub\b/i.test(s) ? 'unsub' : /\bsub/i.test(s) ? 'sub' : 'other';
    const more = kind === 'unsub' ? ' Interest starts right away.' : '';
    return r('loan', says ? `The name says “${w}”. It must be repaid.${more}`
      : `“${w}” is a name used for federal student loans. The line never says “loan”. It must be repaid.${more}`, { kind, hidden: !says });
  }
  if ((w = has(GIFT, s))) return r('gift', `“${w}” is money you do not repay.`);
  const costs = costsIn(s);
  if (costs.length && !(table && under === 'gift')) return r('cost', 'A cost of going.', { costs });
  if (under === 'gift') return r('gift', 'It sits under a heading for grants and scholarships.', { byHeading: true });
  if (under === 'loan') return r('loan', 'It sits under a heading for loans, so it is counted as one.', { kind: 'other', hidden: true, byHeading: true });
  if (under === 'work') return r('work', 'It sits under a heading for work-study.', { byHeading: true });
  return r('unsure', 'Nothing in this name says whether it is repaid. It is not counted as free money until you decide.');
}
