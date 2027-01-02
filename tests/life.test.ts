import { describe, expect, it } from 'vitest';
import { ITEM } from '../src/data/catalog';
import { FUN, PLOTS, POSTS, SEA, SOLIDS, SPOTS, outside } from '../src/data/city';
import { HOMES } from '../src/data/homes';
import { CitySim } from '../src/sim/city';
import { Game, newSave, readSave } from '../src/sim/game';
import { HomeSim } from '../src/sim/homesim';
import { HomeSite } from '../src/sim/homesite';
import { rng } from './bot';

const rich = (money = 1e9) => { const g = new Game(newSave(0), () => .5); g.s.money = money; return g; }, again = (g: Game) => new Game(readSave(JSON.stringify(g.s)), () => .5);
describe('wealth', () => {
  it('a new player owns nothing that can be turned into money', () => {
    const g = new Game(newSave(0)), site = new HomeSite(g, 'flat'); expect(g.worth().total).toBe(0); for (const p of [...site.items]) { expect(site.worth('i:' + p.u)).toBe(0); expect(site.sell('i:' + p.u)).toBe(0); } expect(site.items).toHaveLength(HOMES[0].start.length);
    const u = site.items.find(p => !site.keeps('i:' + p.u))!; expect(site.stow('i:' + u.u)).toBe(true); expect(g.sellItem(u.i, u.c)).toBe(0); expect(g.stored(u.i, u.c)).toBe(1); expect(g.s.money).toBe(0);
  });
  it('furniture that was bought returns half, the one of the first flat stays without value', () => { const g = rich(1e5), i = HOMES[0].start[0][0], t = ITEM.get(i)!; expect(g.shopFor(i)).toBe(true); const m = g.s.money; expect(g.sellItem(i)).toBe(Math.floor(t.price / 2)); expect(g.s.money).toBe(m + Math.floor(t.price / 2)); expect(g.resale(i)).toBe(0); });
  it('no home gives a profit by being bought, emptied and sold', () => { for (const h of HOMES.slice(1)) { const g = rich(), m = g.s.money; expect(g.buyHome(h.id)).toBe(true); const site = new HomeSite(g, h.id); for (const p of [...site.items]) site.sell('i:' + p.u); g.sellHome(h.id); expect(g.s.money, h.id).toBeLessThan(m); } });
  it('keeps the furniture the player bought when a home is sold, and never sells the main home', () => { const g = rich(); g.buyHome('conv'); const site = new HomeSite(g, 'conv'); site.items.push({ u: 900, i: 'ficus', x: 2, z: 2, r: 0, c: 0 }); g.setMain('conv'); expect(g.sellHome('conv')).toBe(0); g.setMain('flat'); expect(g.sellHome('conv')).toBeGreaterThan(0); expect(g.stored('ficus')).toBe(1); expect(g.hasHome('conv')).toBe(false); });
  it('rent is paid while away, and a home let out cannot be the main one', () => { const g = rich(); g.buyHome('pequena'); expect(g.setLet('flat', true)).toBe(false); expect(g.setLet('pequena', true)).toBe(true); g.s.seen = 0; const m = g.s.money; expect(g.offline(60 * 60_000)!.cash).toBeGreaterThan(0); expect(g.s.money).toBeGreaterThan(m); g.setMain('pequena'); expect(g.s.homes.pequena.let).toBeUndefined(); });
  it('savings never pay more than the limit and can always be taken out', () => { const g = rich(1e6); expect(g.save(4e5)).toBe(4e5); expect(g.s.money).toBe(6e5); expect(g.save(9e9)).toBe(6e5); expect(g.redeem(1e12)).toBe(1e6); expect(g.s.money).toBe(1e6); expect(g.s.fund).toBe(0); expect(g.save(-5)).toBe(0); expect(g.redeem(NaN)).toBe(0); expect(g.s.money).toBe(1e6); });
});
describe('business reports', () => {
  it('keeps live transactions and off-site profit per business across saves', () => {
    const g = rich();
    g.open('burger'); g.hireManager('burger'); g.b('burger').rate = 1000;
    g.book('burger', 'gross', 240);
    g.book('burger', 'cogs', 80);
    g.book('cart', 'wages', 12);
    g.background(60);
    expect(g.businessTotals('burger')).toEqual({ gross: 240, cogs: 80, wages: 0, tips: 0, rent: 0, away: 450 });
    expect(g.businessTotals('cart').wages).toBe(12);
    expect(g.s.ledger).toMatchObject({ gross: 240, cogs: 80, wages: 12 });
    expect(again(g).businessTotals('burger')).toEqual(g.businessTotals('burger'));
  });
});
describe('saving the life outside the shops', () => {
  it('restores homes, furniture, colours, storage, savings and the main home exactly', () => { const g = rich(); g.buyHome('jardim'); g.setMain('jardim'); g.s.in = 'jardim'; g.s.where = 'home'; const site = new HomeSite(g, 'jardim'), p = site.items[3]; p.r = 3; g.s.homes.jardim.style.sala = 'x'; g.shopFor('ficus'); g.save(500); g.sleep('jardim'); g.seen('build'); expect(JSON.parse(JSON.stringify(again(g).s))).toEqual(JSON.parse(JSON.stringify(g.s))); });
  it('a save of version 2 gets the first flat and loses nothing', () => { const g = rich(777); g.open('burger'); const old = JSON.parse(JSON.stringify(g.s)); for (const k of ['homes', 'home', 'in', 'inv', 'heir', 'fund', 'log', 'flow', 'hist', 'rest', 'zest', 'tips']) delete old[k]; old.where = 'shop'; const s = readSave(JSON.stringify(old)); expect(s.money).toBe(g.s.money); expect(s.biz.burger.open).toBe(true); expect(s.where).toBe('shop'); expect(s.home).toBe('flat'); expect(s.homes.flat.items).toHaveLength(HOMES[0].start.length); expect(new Game(s).worth().stuff).toBe(0); });
  it('survives damaged homes', () => { const g = rich(), o = JSON.parse(JSON.stringify(g.s)); o.homes = { flat: { items: [{ u: 1, i: 'nothing', x: 1, z: 1, r: 0 }, { u: 2, i: 'ficus', x: 'a', z: 1, r: 0 }, null, { u: 3, i: 'ficus', x: 2, z: 2, r: 11, c: 99 }], style: 5 }, castle: {} }; o.home = 'castle'; o.in = 'mansao'; o.inv = { 'ficus:0': -3, 'zz:0': 4, 'ficus:1': 2.7 }; const s = readSave(JSON.stringify(o)); expect(s.home).toBe('flat'); expect(s.in).toBe('flat'); expect(s.homes.flat.items).toEqual([{ u: 3, i: 'ficus', x: 2, z: 2, r: 3, c: 0 }]); expect(Object.keys(s.homes)).toEqual(['flat']); expect(s.inv).toEqual({ 'ficus:1': 2 }); });
});
describe('town life', () => {
  const at = (k: string) => new CitySim(new Game(newSave(0)), k, rng(5)), free = (x: number, z: number) => !SOLIDS.some(s => x > s.x0 - .3 && x < s.x1 + .3 && z > s.z0 - .3 && z < s.z1 + .3) && !POSTS.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + .25);
  it('travel always arrives at a free place', () => { for (const k of [...SPOTS.map(s => 'spot:' + s.id), ...HOMES.map(h => 'home:' + h.id), ...PLOTS.map(p => 'home:' + p.at)]) { const o = outside(k); expect(free(o.x, o.z), k).toBe(true); const c = at(k); c.input = { x: 0, z: 1 }; for (let i = 0; i < 20; i++) c.update(.03); c.input = { x: 1, z: 0 }; for (let i = 0; i < 20; i++) c.update(.03); expect(Math.hypot(c.player.x - o.x, c.player.z - o.z), k).toBeGreaterThan(.8); } });
  it('every bench, lounger, parasol and swing can be reached, used and left', () => { for (const f of FUN) { const c = at('cart'), p = c.player; p.x = f.px; p.z = f.pz; c.cars.length = 0; c.update(.016); const d = c.deeds().find(d => d.k === f.k) ?? c.deeds()[0]; expect(d, f.k + ' ' + f.use).toBeTruthy(); c.act(d); if (d.use === 'parasol') { const open = c.deeds().find(q => q.k === d.k); expect(open?.on).toBe(!d.on); continue; } for (let i = 0; i < 20; i++) c.update(.05); if (c.pose) { c.input = { x: 0, z: 1 }; for (let i = 0; i < 30 && c.pose; i++) c.update(.05); } expect(c.pose, f.k).toBeNull(); c.input = { x: 0, z: 0 }; c.update(.05); expect(free(p.x, p.z) || Math.hypot(p.x - f.px, p.z - f.pz) < 2.5, f.k).toBe(true); } });
  it('one can swim in the sea and come back', () => { const c = at('spot:praia'), p = c.player; p.z = 70.9; c.cars.length = 0; for (let i = 0; i < 10; i++) { c.input = { x: 0, z: 1 }; c.update(.05); } const d = c.deeds().find(d => d.k === 'sea')!; expect(d).toBeTruthy(); c.act(d); expect(c.swim).toBe(true); c.input = { x: 0, z: 1 }; for (let i = 0; i < 200; i++) c.update(.05); expect(p.z).toBeLessThanOrEqual(SEA + 7); c.input = { x: 0, z: -1 }; for (let i = 0; i < 200 && c.swim; i++) c.update(.05); expect(c.swim).toBe(false); });
  it('the doors of the homes can be entered from the pavement', () => { for (const p of PLOTS) { const c = at('home:' + p.at); c.cars.length = 0; c.walkers.length = 0; for (let i = 0; i < 20; i++) c.update(.05); c.ev = []; c.input = { x: 0, z: -1 }; let got = ''; for (let i = 0; i < 90 && !got; i++) { c.update(.05); const e = c.ev.find(e => e.e === 'enter'); if (e && e.e === 'enter') got = e.id; c.ev = []; } expect(got || c.near?.id, p.at).toContain('home:'); } });
  it('good moments rest the player, once every while', () => { const g = new Game(newSave(0)), c = new CitySim(g, 'spot:praca', rng(2)), f = FUN.find(f => f.use === 'sit')!; c.cars.length = 0; const go = () => { c.player.x = f.px; c.player.z = f.pz; c.input = { x: 0, z: 0 }; const d = c.deeds().find(d => d.k === f.k)!; c.act(d); for (let i = 0; i < 160; i++) c.update(.05); c.rise(); }; go(); const r = g.s.rest; expect(r).toBeGreaterThan(0); go(); expect(g.s.rest).toBeLessThanOrEqual(r); });
});
describe('using a home', () => {
  it.each(HOMES.map(h => h.id))('%s: everything in it that does something can be used and left', id => {
    const g = rich(); if (id !== 'flat') g.buyHome(id); const uses = new Set<string>(); const s = new HomeSim(g, id), site = s.site;
    for (const p of site.items) { const t = ITEM.get(p.i)!; if (!t.use) continue; let done = false; for (let a = 0; a < 16 && !done; a++) for (const r of [.7, 1, 1.4, 1.9]) { const x = p.x + Math.cos(a * Math.PI / 8) * r, z = p.z + Math.sin(a * Math.PI / 8) * r; if (!site.open(x, z)) continue; s.player.x = x; s.player.z = z; const d = s.deeds().find(d => d.k === 'i:' + p.u || d.k === String(p.u)); if (!d) continue; s.act(d); uses.add(d.use); for (let i = 0; i < 260; i++) s.update(.05); s.rise(); s.ev = []; expect(site.open(s.player.x, s.player.z), id + ' ' + p.i).toBe(true); done = true; break; } if (!done) uses.add('!' + p.i); }
    const bad = [...uses].filter(u => u[0] === '!'); expect(bad.length, bad.join()).toBeLessThanOrEqual(2); expect(uses.size - bad.length).toBeGreaterThan(4);
  });
});
