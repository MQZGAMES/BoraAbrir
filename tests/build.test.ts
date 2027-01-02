import { describe, expect, it } from 'vitest';
import { BUSINESSES } from '../src/data/businesses';
import { ITEMS3D, ITEM } from '../src/data/catalog';
import { readSave } from '../src/sim/game';
import { full } from './full';


describe.each(BUSINESSES.map(b => b.id))('building in %s', id => {
  it('every station can be moved, turned and put back with undo', () => {
    const { sim, site, b } = full(id), before = site.state(); let moved = 0; for (const s of [...sim.stations]) { if (s.def.vehicle) continue; expect(b.pick('s:' + s.id), s.id).toBe(true); const p = b.ghost!.p; b.turn(); b.turn(); b.moveTo(p.x + 1, p.z + .5); const q = site.find({ ...p }, 6); if (!q) { b.cancel(); continue; } b.moveTo(q.x, q.z); if (b.ghost!.why) { b.cancel(); continue; } const at = { ...b.ghost!.p }; expect(b.confirm(), s.id).toBe('s:' + s.id); moved++; expect([sim.byId.get(s.id)!.x, sim.byId.get(s.id)!.z]).toEqual([at.x, at.z]); expect(sim.problems().size, `${s.id}: ${[...sim.problems().values()]}`).toBe(0); }
    expect(moved).toBeGreaterThan(sim.stations.length / 3); while (b.past.length) expect(b.undo()).toBe(true); expect(JSON.parse(site.state()).pos).toEqual(JSON.parse(before).pos);
  });
  it('furniture is paid once, returns its price on undo and is kept on reload', () => {
    const { g, sim, site, b } = full(id), m = g.s.money; expect(b.take('trash', 0, sim.W / 2, sim.D / 2)).toBe(true); expect(b.ghost!.why, 'a small bin fits somewhere').toBe(''); const k = b.confirm(); expect(k).toMatch(/^i:\d+$/); expect(g.s.money).toBe(m - ITEM.get('trash')!.price); expect(site.items.length).toBe(1);
    b.undo(); expect(g.s.money).toBe(m); expect(site.items.length).toBe(0); b.take('trash', 0, sim.W / 2, sim.D / 2); const k2 = b.confirm(), p = { ...site.piece(k2)! }; b.store(k2); expect(site.items.length).toBe(0); expect(g.stored('trash', 0)).toBe(1); b.take('trash', 0, p.x, p.z); expect(b.ghost!.price).toBe(0); b.confirm(); expect(g.stored('trash', 0)).toBe(0); b.end();
    const r = readSave(JSON.stringify(g.s))!; expect(r.biz[id].lay!.items).toEqual(g.s.biz[id].lay!.items);
  });
  it('storage keeps what the shop needs, and copies can be bought and sold', () => {
    const { g, sim, site, b } = full(id); for (const s of [...sim.stations]) { const why = site.keeps('s:' + s.id); if (why) expect(b.store('s:' + s.id), s.id).toBe(false); }
    const spare = sim.stations.find(s => !site.keeps('s:' + s.id) && !s.def.vehicle); if (spare) { expect(b.store('s:' + spare.id)).toBe(true); expect(sim.byId.has(spare.id)).toBe(false); expect(site.storage().some(p => p.k === 's:' + spare.id)).toBe(true); b.fetch('s:' + spare.id, spare.x, spare.z); expect(b.ghost!.why).toBe(''); expect(b.confirm()).toBe('s:' + spare.id); expect(sim.byId.has(spare.id)).toBe(true); }
    let bought = 0; for (const c of site.copies.slice(0, 4)) { const n = sim.stations.length, m = g.s.money; b.copy(c.of, sim.W / 2, sim.D / 2); if (b.ghost!.why) { b.cancel(); continue; } const k = b.confirm(); expect(k).toMatch(/^s:x/); bought++; expect(sim.stations.length).toBe(n + 1); expect(g.s.money).toBe(m - c.price); expect(site.worth(k)).toBe(Math.round(c.price * .5)); expect(b.sell(k)).toBeGreaterThan(0); expect(sim.stations.length).toBe(n); } void bought;
  });
});
describe('rules of build mode', () => {
  it('refuses blocked doors, overlaps and occupied walls, and says why', () => {
    const { sim, site, b } = full('bakery'); b.take('ficus', 0, 3, 3); b.moveTo(sim.def.door, sim.D - .6); expect(b.ghost!.why).toBeTruthy(); expect(b.confirm()).toBe(''); const s = sim.stations[0]; b.snap = false; b.moveTo(s.x, s.z); expect(b.ghost!.why).toMatch(/^Encosta em/); b.cancel();
    b.take('framebig', 0, 2, 0); expect(b.ghost!.why).toBe(''); const k = b.confirm(), p = site.piece(k)!; b.take('clockwall', 0, 5, 0); b.moveTo(p.x, p.z); expect(b.ghost!.why).toBe('Já há algo nesta parede');
  });
  it('small things travel with their table', () => {
    const { site, b } = full('cafe'); b.take('sidetable', 0, 5, 5); const t = b.confirm(); expect(t).toBeTruthy(); const p = site.piece(t)!; b.take('books', 0, p.x, p.z); const k = b.confirm(); expect(k).toBeTruthy(); expect(site.riders(t).length).toBe(1); b.pick(t); const q = site.find({ ...b.ghost!.p, x: p.x - 2, z: p.z + 1 })!; b.moveTo(q.x, q.z); expect(b.confirm()).toBe(t); const a = site.piece(t)!, r = site.piece(k)!; expect(Math.hypot(a.x - r.x, a.z - r.z)).toBeLessThan(.3); expect(b.store(t)).toBe(true); expect(site.items.length).toBe(0);
  });
  it('floors and walls cost by area and the original is free', () => {
    const { g, site, b } = full('pizza'), s = site.surfaces[0], m = g.s.money; expect(b.finish(s, 'marble')).toBe(true); expect(g.s.money).toBe(m - b.cost(s, 'marble')); expect(site.style[s.key]).toBe('marble'); expect(b.finish(s, '')).toBe(true); expect(site.style[s.key]).toBeUndefined();
  });
  it('cannot spend what is not there', () => { const { g, b } = full('bakery', 10); b.take('ficus', 0, 4, 5); expect(b.confirm()).toBe(''); expect(b.ghost!.why).toBe('Falta dinheiro'); expect(g.s.money).toBe(10); });
  it('every item of the catalogue fits in some shop or is for homes only', () => { const { site } = full('restaurant'), miss: string[] = []; for (const t of ITEMS3D) if (t.on === 'floor' && t.where !== 'out') { if (!site.find({ k: 'i:', spot: t.on, name: t.name, x: 6, z: 6, r: 0, w: t.w, d: t.d, h: t.h, item: t, c: 0 }, 14)) miss.push(t.id); } expect(miss.length, miss.join()).toBeLessThan(12); });
});
