// Renders the 3:2 project thumbnail from the running page.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1140, height: 760 }, deviceScaleFactor: 1.5 });
await p.goto('http://127.0.0.1:8775/', { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(1200);
await p.screenshot({ path: '../thumbnail.png' });
await b.close();
