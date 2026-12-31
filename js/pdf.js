// Reads the text of a PDF in the page. The file is never sent anywhere.
// Pieces on the same height become one line. Wide gaps become tabs, so columns survive.
export function rowsFrom(pieces) {
  const rows = [];
  for (const p of pieces.filter((q) => q.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.find((r) => Math.abs(r.y - p.y) <= Math.max(2, p.h * 0.45));
    if (row) row.p.push(p); else rows.push({ y: p.y, p: [p] });
  }
  return rows.sort((a, b) => b.y - a.y).map(({ p }) => {
    p.sort((a, b) => a.x - b.x); let s = '', end = null;
    for (const q of p) { const gap = end === null ? 0 : q.x - end; s += (end === null ? '' : gap > q.h * 1.1 ? '\t' : gap > q.h * 0.12 ? ' ' : '') + q.str; end = q.x + q.w; }
    return s;
  }).join('\n');
}
export async function readPdf(data, pdfjs) {
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false, useSystemFonts: true, verbosity: 0 }).promise, pages = [];
  for (let n = 1; n <= Math.min(doc.numPages, 12); n++) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    pages.push(rowsFrom(items.map((i) => ({ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.hypot(i.transform[2], i.transform[3]) || 10 }))));
  }
  return pages.join('\n\n');
}
