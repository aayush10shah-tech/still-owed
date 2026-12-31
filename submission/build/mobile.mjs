// Checks the phone layout of the compare section on the live site.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 1 });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
await p.goto(process.argv[2] || 'https://aayush10shah-tech.github.io/still-owed/', { waitUntil: 'networkidle' });
console.log('sideways', await p.evaluate(() => document.documentElement.scrollWidth), errs);
await p.screenshot({ path: 'work/mobile.png', fullPage: true });
await b.close();
