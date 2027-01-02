// Takes the pictures of the homes shown in the phone: node scripts/photos.mjs [id…]   (needs `npm run dev` on port 5173)
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { mkdirSync, statSync } from 'node:fs';
const all = { flat: [7, 6], conv: [10, 8], varanda: [12, 9.5], pequena: [13, 11.5], alto: [16, 14], jardim: [19, 15], piscina: [21, 15], praia: [20, 16], cobertura: [20, 17], luxo: [26, 18], mansao: [32, 22] }, ids = process.argv.slice(2), todo = Object.keys(all).filter(k => !ids.length || ids.includes(k));
mkdirSync('public/homes', { recursive: true }); const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const one = async id => { const [W, D] = all[id], p = await br.newPage({ viewport: { width: 1200, height: 900 } }); p.on('pageerror', e => console.log(id, e.message)); await p.goto(`http://localhost:5173/homes.html?id=${id}&who=0&zoom=${Math.sqrt((W + D) * (+process.env.K || .05)).toFixed(3)}`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 30000 }); await sharp(await p.screenshot()).resize(800, 600).webp({ quality: 80 }).toFile(`public/homes/${id}.webp`); await p.close(); console.log(id, Math.round(statSync(`public/homes/${id}.webp`).size / 1024) + ' KB'); };
await Promise.all([0, 1].map(async () => { while (todo.length) await one(todo.shift()); })); await br.close();
