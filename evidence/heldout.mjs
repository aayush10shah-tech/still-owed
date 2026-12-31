// Scores the reader on 50 aid lines from six published offers that were not looked at while the rules were written.
// node evidence/heldout.mjs            scores the current rules
// node evidence/heldout.mjs <folder>   scores another copy of js/, such as the frozen one (see evidence/README.md)
import { readFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const dir = pathToFileURL(resolve(process.argv[2] ?? new URL('../js', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')) + '/').href;
const { parse } = await import(dir + 'parse.js');
const docs = JSON.parse(readFileSync(new URL('heldout.json', import.meta.url), 'utf8'));
let n = 0, ok = 0, amt = 0, danger = 0; const wrong = [];
for (const d of docs) {
  const { items } = parse(d.text.join('\n')), used = new Set();
  for (const [label, amount, truth] of d.lines) {
    n++;
    const i = items.find((x) => !used.has(x) && x.amount === amount) ?? items.find((x) => !used.has(x) && label.startsWith(x.label.slice(0, 14)));
    if (i) used.add(i);
    const got = i?.type ?? 'missed';
    if (i?.amount === amount) amt++;
    if (got === truth) ok++; else wrong.push(`${d.name}: "${label}" is ${truth}, read as ${got}`);
    if (got === 'gift' && truth !== 'gift') danger++;
  }
}
console.log(`${ok} of ${n} aid lines given the right type (${(100 * ok / n).toFixed(0)}%). ${amt} of ${n} yearly amounts right. Loans or work counted as free money: ${danger}.`);
console.log(wrong.join('\n'));
export { ok, n, danger };
