// Records the demo: the real app, timed to work/timeline.json, with cards drawn in the page.
// Needs the app served at BASE. Frames come from Chrome's screencast.
// Writes work/frames/*.jpg, work/frames.txt (ffmpeg concat list) and ../screenshots/*.png.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
const base = process.env.BASE ?? 'http://127.0.0.1:8775/';
const tl = JSON.parse(readFileSync('work/timeline.json', 'utf8'));
const S = Object.fromEntries(tl.scenes.map((s) => [s.scene, s]));
const cards = JSON.parse(readFileSync('cards.json', 'utf8'));
const W = 1280, H = 720, DPR = 1.5;
rmSync('work/frames', { recursive: true, force: true });
mkdirSync('work/frames', { recursive: true }); mkdirSync('../screenshots', { recursive: true });

const b = await chromium.launch({ channel: 'chrome' });
const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, colorScheme: 'light' });
const p = await c.newPage(), cdp = await c.newCDPSession(p), frames = [];
cdp.on('Page.screencastFrame', (f) => {
  const file = `frames/${String(frames.length).padStart(5, '0')}.jpg`;
  writeFileSync(`work/${file}`, Buffer.from(f.data, 'base64')); frames.push([f.metadata.timestamp, file]);
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await p.goto(base); await p.waitForSelector('#key li');
await p.addStyleTag({ content: `
  body { padding-bottom: 0; } .band.blue { padding-bottom: 130px; } .band { padding-top: 26px; }
  .lead { display: none; } #tabs { margin-top: 14px; } .top { margin-bottom: 8px; } h1 { font-size: 40px; } #paper { max-height: 470px; } .price { font-size: 78px; } #bar { height: 54px; }
  ::-webkit-scrollbar { display: none; }
  #cap { position: fixed; z-index: 30; left: 50%; bottom: 16px; transform: translateX(-50%); width: max-content; max-width: 1080px; background: #15172b; color: #fff; font: 600 23px/1.35 Schibsted, sans-serif; padding: 9px 20px; text-align: center; text-wrap: balance; border-radius: 6px; }
  #cap:empty { display: none; }
  #card { position: fixed; inset: 0; z-index: 20; background: #2a3bd1; color: #fff; display: flex; flex-direction: column; justify-content: center; gap: 30px; padding: 40px 90px 120px; }
  #card h1 { font-size: 130px; } #card .sub { font-size: 40px; line-height: 1.25; max-width: 24em; }
  #card .row { all: unset; display: grid; grid-template-columns: 330px 1fr; gap: 30px; align-items: center; font: 500 33px/1.25 Schibsted, sans-serif; opacity: 0; transition: opacity .35s; } #card .row b { font-size: 78px; line-height: 1; font-weight: 850; letter-spacing: -.03em; } #card .row.wide { grid-template-columns: 1fr; font-size: 40px; } #card .row.on { opacity: 1; }
  .hl { outline: 4px solid #15172b !important; outline-offset: 3px; }
  .hide-price .price, .hide-price .how, .hide-price #bar, .hide-price #key, .hide-price .need, .hide-price .flags, .hide-price .says { visibility: hidden; } .hide-price s { text-decoration: none; }` });
const card = (html) => p.evaluate((h) => { document.getElementById('card')?.remove(); const d = document.createElement('div'); d.id = 'card'; d.innerHTML = h; document.body.append(d); }, html);
const drop = () => p.evaluate(() => document.getElementById('card')?.remove());
const rows = (items) => items.map((t) => Array.isArray(t) ? `<div class="row"><b>${t[0]}</b><span>${t[1]}</span></div>` : `<div class="row wide">${t}</div>`).join('');
const to = (id, extra = 0) => p.evaluate(([i, e]) => scrollTo({ top: i ? document.getElementById(i).getBoundingClientRect().top + scrollY + e : 0, behavior: 'smooth' }), [id, extra]);
const on = (i) => p.evaluate((k) => document.querySelectorAll('#card .row')[k]?.classList.add('on'), i);
const click = (sel) => p.evaluate((q) => document.querySelector(q).click(), sel);
const hl = (sel) => p.evaluate((q) => { document.querySelectorAll('.hl').forEach((e) => e.classList.remove('hl')); if (q) document.querySelector(q).classList.add('hl'); }, sel);
const shot = async (name) => {
  await p.evaluate(() => { document.getElementById('cap').style.visibility = 'hidden'; });
  await p.screenshot({ path: `../screenshots/${name}.png` });
  await p.evaluate(() => { document.getElementById('cap').style.visibility = ''; });
};
const caps = [];
for (const s of tl.scenes) for (const l of s.lines) {
  const parts = l.text.match(/[^.?!]+[.?!]+(\s|$)/g)?.map((x) => x.trim()) ?? [l.text], merged = [];
  for (const x of parts) (merged.length && (merged.at(-1) + x).length < 90) ? merged.push(merged.pop() + ' ' + x) : merged.push(x);
  const total = merged.join('').length; let t = l.start;
  for (const x of merged) { const d = (l.end - l.start) * x.length / total; caps.push({ a: t, z: t + d, x }); t += d; }
}
await p.evaluate(() => { const d = document.createElement('div'); d.id = 'cap'; document.body.append(d); });

let t0 = 0;
const at = async (t) => { const w = t0 + t * 1000 - performance.now(); if (w > 0) await p.waitForTimeout(w); };
const line = (scene, i) => S[scene].lines[i].start;
await card('<h1>Still Owed</h1><div class="sub">The price a college aid letter doesn’t tell you.</div><div class="sub" style="font-size:28px">Aayush Shah</div>');
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W * DPR, maxHeight: H * DPR });
await p.waitForTimeout(400);
t0 = performance.now(); const wall0 = Date.now() / 1000;
await p.evaluate((list) => {
  const el = document.getElementById('cap'), s = performance.now();
  setInterval(() => { const t = (performance.now() - s) / 1000, k = list.find((q) => t >= q.a && t < q.z + 0.15), x = k ? k.x : ''; if (el.textContent !== x) el.textContent = x; }, 60);
}, caps);

await at(S.hook.start); await p.evaluate(() => document.body.classList.add('hide-price')); await drop();
await at(line('hook', 0) + 2.2); await hl('#paper .claim'); await p.evaluate(() => { const e = document.getElementById('paper'); e.scrollTo({ top: e.scrollHeight, behavior: 'smooth' }); });
await at(line('hook', 1)); await p.evaluate(() => document.body.classList.remove('hide-price')); await p.waitForTimeout(250); await shot('01-price');
await at(line('hook', 2)); await hl('');

await at(S.problem.start); await card(rows(cards.problem));
for (let i = 0; i < 3; i++) { await at(line('problem', i)); await on(i); }

await at(S.read.start); await drop(); await p.evaluate(() => document.getElementById('paper').scrollTo({ top: 110, behavior: 'smooth' }));
await at(line('read', 1)); await to('lines', 190); await p.waitForTimeout(700); await hl('#lines .row:nth-child(6)');
await at(line('read', 1) + 3.5); await shot('02-lines');
await at(S.clear.start); await hl(''); await to('rewrite-band'); await at(S.clear.start + 1.2); await shot('03-rewritten');
await at(line('clear', 0) + 5); await to('rewrite-band', 250);
await at(S.checks.start); await to('checks-band'); await at(S.checks.start + 1.2); await shot('04-checks');
await at(line('checks', 1)); await to('ask-band'); await p.waitForTimeout(900); await shot('05-questions');
await at(S.compare.start); await to('compare-band', -20); await p.waitForTimeout(900); await shot('06-compare');

await at(S.real.start); await to(null);
await at(line('real', 0) + 3); await click('#add'); await p.fill('#f-name', 'Univ. of South Florida (sample)');
await at(line('real', 0) + 7); await p.setInputFiles('#f-file', 'work/usf.pdf'); await p.waitForFunction(() => /Check the text/.test(document.getElementById('f-msg').textContent));
await at(line('real', 0) + 10.2); await click('#f-ok'); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('paper').scrollTo({ top: 480, behavior: 'smooth' })); await p.waitForTimeout(700); await shot('07-real-pdf');
await at(line('real', 1)); await hl('.how');

await at(S.test.start); await hl(''); await card(rows(cards.test));
for (const [t, i] of [[line('test', 0), 0], [line('test', 0) + 5, 1], [line('test', 1), 2]]) { await at(t); await on(i); }
await at(S.plan.start); await card(rows(cards.plan));
for (let i = 0; i < 2; i++) { await at(line('plan', i)); await on(i); }
await at(S.end.start); await card(rows(cards.end));
for (let i = 0; i < 2; i++) { await at(line('end', i)); await on(i); }
await at(line('end', 1) + 2); await on(2);
await at(tl.duration + 0.6); await cdp.send('Page.stopScreencast');

const end = wall0 + tl.duration + 0.6, keep = frames.filter((f, i) => i === frames.length - 1 || frames[i + 1][0] > wall0);
let list = '';
keep.forEach(([t, file], i) => { const a = i ? Math.max(t, wall0) : wall0, z = i + 1 < keep.length ? keep[i + 1][0] : end; if (z > a) list += `file '${file}'\nduration ${(z - a).toFixed(4)}\n`; });
writeFileSync('work/frames.txt', list + `file '${keep.at(-1)[1]}'\n`);
console.log('frames', frames.length, 'kept', keep.length);
if (end - keep.at(-1)[0] > 4) { console.error('The picture froze', (end - keep.at(-1)[0]).toFixed(1), 's before the end. Record again.'); process.exit(1); }
await b.close();
