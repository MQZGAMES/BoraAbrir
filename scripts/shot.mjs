// Takes screenshots of several URLs in parallel: node scripts/shot.mjs out.png url [w h] , out2.png url2 [w h]
// Stops waiting as soon as a page reports an error, so a broken build fails in a second.
import { chromium } from 'playwright-core';
const jobs = process.argv.slice(2).join(' ').split(' , ').map(s => s.trim().split(' '));
const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
await Promise.all(jobs.map(async ([out, url, w = 1400, h = 1000]) => {
  const p = await br.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DSF ?? 1) }); let bad; const failed = new Promise(ok => { bad = m => { console.log(out, 'ERR', m); setTimeout(ok, 300); }; });
  p.on('pageerror', e => e.message !== 'done' && bad(e.message)); if (process.env.LOG) p.on('console', m => /^(SIZE|MISSING|TRIS)/.test(m.text()) && (process.env.LOG === '2' || !m.text().startsWith('TRIS')) && console.log(m.text())); p.on('response', r => r.status() >= 400 && !r.url().includes('favicon') && bad(r.status() + ' ' + r.url()));
  await p.goto(url); await Promise.race([failed, p.waitForFunction(() => document.title.startsWith('ready'), null, { timeout: 20000 }).catch(() => console.log(out, 'not ready'))]); await p.screenshot({ path: out });
}));
await br.close();
