// Drives the real game with touch input: node scripts/play.mjs <script.mjs>. The script receives { page, shot, bora, tap, drag }.
import { chromium } from 'playwright-core'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const errors = []; export const open = async ({ w = 390, h = 844, dsf = 2, touch = true, url = 'http://localhost:5199', save = null, name = 'p', sw = false } = {}) => {
  const cx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, hasTouch: touch, isMobile: touch, serviceWorkers: sw ? 'allow' : 'block' }); if (save) await cx.addInitScript(s => { if (!sessionStorage.seeded) { localStorage.setItem('boraabrir.save.v1', s); sessionStorage.seeded = 1; } }, JSON.stringify(save));
  const page = await cx.newPage(); page.setDefaultTimeout(4000); page.on('pageerror', e => { errors.push(name + ': ' + e.message); console.log('ERR', name, e.stack?.slice(0, 400)); }); page.on('console', m => m.type() === 'error' && console.log('CON', name, m.text().slice(0, 200))); await page.goto(url); await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 25000 });
  return { page, shot: f => page.screenshot({ path: `qa-out/${f}.png` }), tap: async s => { await page.locator(s).first()[touch ? 'tap' : 'click'](); }, wait: ms => page.waitForTimeout(ms) };
};
try { await (await import(pathToFileURL(path.resolve(process.argv[2])))).default(open); } catch (e) { console.log('FAIL', e.message); process.exitCode = 1; } console.log('errors', errors.length); await br.close();
