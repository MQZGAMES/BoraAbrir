// Dev-only: phone.html?app=banco&big=1&stage=early|mid|late&at=burger&home=conv&in=ponto&sheet=shop.filters&photos=0 shows the phone over a plain background, on a save played with the real rules.
// `app` takes any route, such as gestao/burger/equipe or loja/item/sofa. `scroll` moves the page down, `tap` presses `data-p` values separated by `;`.
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import './ui/style.css';
import { Sound } from './audio';
import { BUSINESSES } from './data/businesses';
import { ITEMS3D as ITEMS } from './data/catalog';
import { lotById } from './data/city';
import { homeById } from './data/homes';
import { loadAssets } from './gfx/assets';
import { HomeView } from './gfx/homeview';
import { Icons } from './gfx/icons';
import { makeAtlas } from './gfx/sprites';
import { Stage } from './gfx/stage';
import { Game, newSave } from './sim/game';
import { HomeSim } from './sim/homesim';
import { glyph } from './ui/glyphs';
import { centerMap, mapView } from './ui/map';
import { planSvg } from './ui/plan';
import { Phone, type AppId, type PhoneHost } from './ui/phone';

const q = new URLSearchParams(location.search), stage0 = q.get('stage') ?? 'mid', ui = document.getElementById('ui')!; let at = q.get('at') ?? '', inHome = q.get('home') ?? '';
const sound = new Sound(), g = new Game(newSave(Date.now(), 'Dani'), ((n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647)(7)), s = g.s;
/** Opens a business and builds the first `k` of what it offers, with money from outside. */
const grow = (id: string, k: number, rate: number, o: { manager?: boolean; branches?: number; eq?: number } = {}) => {
  const b = s.biz[id], d = BUSINESSES.find(x => x.id === id)!; s.money = 1e13; if (!b.open) g.open(id);
  for (let i = 0; i < Math.round(d.unlocks.length * k); i++) { const u = g.available(id).find(x => o.manager || x.hire?.role !== 'manager'); if (!u) break; g.invest(u, g.owes(u, id), id); }
  for (const m of g.equipment(id).slice(0, o.eq ?? 0)) { g.buyEquip(m.model, id); if (m.model.length % 2) g.buyEquip(m.model, id); }
  for (let i = 0; i < (o.branches ?? 0); i++) g.branch(id); b.rate = rate; b.served = Math.round(rate / 9); b.earned = rate * 38;
  b.hist = Array.from({ length: 16 }, (_, i) => Math.round(rate * (.35 + .65 * i / 15) * (.88 + .2 * Math.sin(i * 1.7 + id.length)))); for (const model in b.stock) for (const i in b.stock[model]) b.stock[model][i] = Math.round(b.stock[model][i] * .7);
};
const wait = (min: number) => { for (let i = 0; i < min * 6; i++) g.background(10); }, things = (L: [string, number, number][]) => { for (const [i, c, n] of L) if (ITEMS.some(t => t.id === i)) for (let k = 0; k < n; k++) g.shopFor(i, c); }, some = (cat: string, k: number) => ITEMS.filter(t => t.cat === cat)[k]?.id ?? '';
const fill = (id: string, model: string, n: number) => { const b = s.biz[id]; b.stock[model] = Object.fromEntries(g.sellable(id).slice(0, 3).map((x, i) => [x, Math.round(n * (1 - i * .35))])); };
if (stage0 === 'early') { grow('cart', .35, 210); s.log = []; s.flow = {}; s.hist = []; s.money = 0; g.collect(640, 'cart'); g.note('equip', -120, 'cart'); wait(6); s.money = 428; s.level = 2; }
else if (stage0 === 'mid') {
  grow('cart', 1, 751, { manager: true, eq: 2, branches: 1 }); grow('burger', .8, 3100, { manager: true, eq: 3 }); grow('bakery', .45, 7800, { eq: 1 }); fill('bakery', 'shelf', 8); fill('burger', 'counter', 9); s.biz.bakery.warn = ['Uma mesa está sem passagem']; s.log = []; s.flow = {}; s.money = 2e5; g.buyHome('conv'); g.buyHome('varanda'); g.setLet('varanda', true); things([[some('moveis', 0), 1, 1], [some('decor', 1), 0, 2], [some('luz', 0), 0, 3]]); s.money = 9e4; wait(30); g.save(12000); g.collect(8450, 'bakery'); g.collect(3120, 'burger'); g.note('equip', -2400, 'burger'); g.note('equipe', -1800, 'bakery'); g.note('salario', -640, 'bakery'); g.note('rende', 420); g.note('dono', -900); wait(3); s.money = 38650; s.hist = Array.from({ length: 30 }, (_, i) => Math.round(9000 + 190000 * (i / 29) ** 1.8 * (.94 + .07 * Math.sin(i * 1.3)))); s.hist.push(Math.round(g.worth().total)); s.level = 9; s.biz.bakery.till = 9300; s.biz.burger.till = 22000; s.biz.cart.till = 1800;
} else {
  for (const [id, r, b] of [['cart', 751, 6], ['burger', 3900, 5], ['bakery', 20900, 4], ['beach', 25900, 3], ['market', 142000, 2], ['cafe', 204000, 1]] as const) grow(id, 1, r, { manager: true, branches: b, eq: 6 }); grow('pizza', .6, 1.4e6, { manager: true, eq: 2 }); s.log = []; s.flow = {}; s.money = 1e12; for (const h of ['conv', 'varanda', 'pequena', 'jardim', 'praia', 'cobertura']) { g.buyHome(h); } g.setMain('cobertura'); g.setLet('varanda', true); g.setLet('pequena', true); for (let i = 0; i < 14; i++) things([[ITEMS[i * 9 % ITEMS.length].id, 0, 1 + i % 3]]);
  s.money = 3e8; wait(40); g.save(4.2e7); g.collect(2.2e6, 'cafe'); g.collect(3.1e6, 'market'); g.note('filial', -9e6, 'cafe'); g.note('equip', -1.3e6, 'pizza'); g.note('rende', 2.6e5); s.money = 86.4e6; s.hist = Array.from({ length: 47 }, (_, i) => Math.round(2e6 + 3.1e8 * (i / 46) ** 2.4 * (.95 + .06 * Math.sin(i * 1.1)))); s.hist.push(Math.round(g.worth().total)); s.level = 31;
}
s.ledger = { gross: s.money * 2.1, cogs: s.money * .5, wages: s.money * .22, tips: s.money * .06, invest: s.money * 1.3, rent: 0 }; s.cur = at || 'burger'; s.where = at ? 'shop' : inHome ? 'home' : 'city'; if (inHome) s.in = inHome;

await loadAssets(() => {}); await document.fonts.load('700 16px "Baloo 2"'); const stage = new Stage(document.getElementById('c') as HTMLCanvasElement), icons = new Icons(stage.r, stage.env); makeAtlas(icons, '"Baloo 2"'); stage.setQuality('low');
/** Pictures of the homes, taken like the game does it: one room from above. */
const shots = new Map<string, string>(); let asked: string[] = [], calls: string[] = []; const say = (m: string) => { calls.push(m); console.log('HOST', m); }, mini = document.createElement('canvas'); mini.width = 480; mini.height = 300;
const shoot = (id: string) => { const h = homeById(id), sim = new HomeSim(g, id, [h.W / 2, h.D / 2]), v = new HomeView(sim, stage); stage.zoom = .9; stage.snap(h.W / 2, h.D / 2); for (let i = 0; i < 3; i++) { v.update(.3); stage.follow(h.W / 2, h.D / 2, .5); } stage.render(.02); const c = stage.r.domElement, w = Math.min(c.width, c.height * 1.6); mini.getContext('2d')!.drawImage(c, (c.width - w) / 2, (c.height - w / 1.6) / 2, w, w / 1.6, 0, 0, 480, 300); shots.set(id, mini.toDataURL('image/webp', .8)); v.dispose(); };
const plan = (id: string) => planSvg(homeById(id));
const host: PhoneHost = {
  game: g, icons, sound, at: () => at, home: () => inHome, photo: id => { if (!shots.has(id) && !asked.includes(id) && q.get('photos') !== '0') asked.push(id); return shots.get(id) ?? ''; }, plan, buzz: () => {}, changed: () => {},
  goBiz: id => { say('goBiz ' + id); phone.close(); }, goHome: id => { say('goHome ' + id); phone.close(); }, visit: id => { say('visit ' + id); phone.close(); }, goTown: id => { say('goTown ' + id); phone.close(); }, buyBiz: id => { say('buyBiz ' + id); const ok = g.open(id); if (ok) phone.close(); return ok; }, recruit: (id, role) => !!g.recruit(id, role), hireManager: id => { say('hireManager ' + id); return !!g.hireManager(id); },
  place: (i, c) => say(`place ${i} ${c}`), canPlace: () => inHome || at ? '' : 'Entre na sua casa ou em um negócio seu para posicionar',
  map: el => { const o = lotById(s.cur); el.innerHTML = mapView({ open: id => id === 'boutique' || !!s.biz[id]?.open, pic: id => icons.url((s.biz[id] ? g.sellable(id) : [])[0] ?? 'burger'), can: id => !!s.biz[id] && !s.biz[id].open && s.money >= BUSINESSES.find(b => b.id === id)!.open, mine: () => [], main: s.home, me: { x: o.door, z: o.front + 1 } }) + `<div class="spots">${BUSINESSES.filter(b => s.biz[b.id].open).map(b => `<button data-a="travel:lot:${b.id}"><i style="background:${b.theme.accent}">${glyph('bag')}</i><span><b>${b.name}</b><small>${b.kind}</small></span></button>`).join('')}</div>`;  centerMap(el); },
  toast: (icon, title, text, cls = '') => { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `<span class="tile sm ${cls}">${icon}</span><span>${title}<small>${text}</small></span>`; t.onanimationend = () => t.remove(); ui.querySelector('.toasts')!.append(t); calls.push('toast ' + title); },
};
const phone = new Phone(ui, host), route = q.get('app') ?? '', big = q.get('big') === '1';
Object.assign(window, { phone, game: g, calls, where: (b: string, h = '') => { at = b; inHome = h; s.where = b ? 'shop' : h ? 'home' : 'city'; if (b) s.cur = b; if (h) s.in = h; } });
if (q.get('shut') !== '1') { phone.open(route.includes('/') ? undefined : (route || undefined) as AppId | undefined, big); if (route.includes('/')) phone.go(route, true); }
let last = performance.now(), calm = 0, step = 0; const taps = (q.get('tap') ?? '').split(';').filter(Boolean), body = () => ui.querySelector<HTMLElement>('.p-body');
const loop = (t: number) => { const dt = Math.min(.1, (t - last) / 1000); last = t; if (q.get('run') === '1') g.background(dt, at); phone.tick(dt); phone.pictures(); if (asked.length && step++ % 6 === 0) shoot(asked.shift()!);
  const busy = asked.length || [...ui.querySelectorAll<HTMLElement>('.p-load')].some(i => { const r = i.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0 && i.closest('.p-scr')!.getBoundingClientRect().bottom > r.top; }) || ui.querySelector('img[data-photo][hidden]') && q.get('photos') !== '0';
  calm = busy ? 0 : calm + 1; if (calm === 25) { const k = taps.shift(); if (k) { const e = ui.querySelector<HTMLElement>(`[data-p="${k}"]`); if (e) e.click(); else console.log('MISSING tap ' + k); calm = 0; } else if (q.get('scroll') && body()) body()!.scrollTop = +q.get('scroll')!; } if (calm > 60 || t > 15000) document.title = 'ready'; requestAnimationFrame(loop); };
requestAnimationFrame(loop);
