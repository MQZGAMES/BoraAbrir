import { describe, expect, it } from 'vitest';
import { AVES, BLOCKS, BOUTIQUE, EDGE, FOUNTAIN, FRONTS, HOUSES, LOTS, POSTS, PROPS, PLACES, SOLIDS, W, WALK, outside } from '../src/data/city';
import { BUSINESSES } from '../src/data/businesses';
import { CitySim } from '../src/sim/city';
import { Game, newSave } from '../src/sim/game';
import { Grid } from '../src/sim/grid';
import { rng } from './bot';

const fresh = () => new CitySim(new Game(newSave()), 'cart', rng(7));
/** Walks a path in straight legs like a thumb would. */
function walkTo(c: CitySim, x: number, z: number, limit = 60) {
  const g = new Grid(0, 0, W, 75), R = .5; for (const s of SOLIDS) g.fill(s.x0 - R, s.z0 - R, s.x1 + R, s.z1 + R, 1, g.block); for (const [px, pz, r] of POSTS) g.fill(px - r - R, pz - r - R, px + r + R, pz + r + R, 1, g.block);
  const p = g.path(c.player.x, c.player.z, [g.nearest(x, z)]); if (!p) return false; let k = 0; for (let t = 0; t < limit; t += .034) { const a = k < p.length ? p[k] : x, b = k < p.length ? p[k + 1] : z, d = Math.hypot(a - c.player.x, b - c.player.z); if (d < .35) { if (k >= p.length) return true; k += 2; continue; } c.input.x = (a - c.player.x) / d; c.input.z = (b - c.player.z) / d; c.update(.034); } return false;
}
describe('town plan', () => {
  it('has a place for every business and the clothing shop', () => { for (const b of BUSINESSES) expect(LOTS.some(l => l.id === b.id), b.id).toBe(true); expect(LOTS.some(l => l.id === BOUTIQUE)).toBe(true); });
  it('has no overlapping buildings', () => { const all = [...PLACES, ...HOUSES]; all.forEach((a, i) => all.slice(i + 1).forEach(b => expect(a.x0 < b.x1 - .01 && b.x0 < a.x1 - .01 && a.z0 < b.z1 - .01 && b.z0 < a.z1 - .01, JSON.stringify([a, b])).toBe(false))); });
  it('keeps buildings off the roads and doors free of furniture', () => {
    for (const r of [...PLACES, ...HOUSES]) { expect(BLOCKS.some(([a, b]) => r.x0 >= a - .01 && r.x1 <= b + .01)).toBe(true); for (const a of AVES) expect(r.x1 < a - 3.5 || r.x0 > a + 3.5).toBe(true); }
    for (const l of PLACES) { const o = outside(l.id); for (const [x, z, r] of POSTS) { expect(Math.hypot(x - o.x, z - o.z), l.id).toBeGreaterThan(r + .5); if (z > l.front && z < l.front + 2.2) expect(Math.abs(x - l.door), l.id).toBeGreaterThan(r + .9); } }
    for (const p of PROPS) if (p.r) for (const f of FRONTS) expect(p.z > f + 3 && p.z < f + 8, `${p.m} ${p.x},${p.z}`).toBe(false);
  });
  it('pavement lines are free', () => { for (const z of WALK.z) for (let x = WALK.x[0]; x <= WALK.x.at(-1)!; x += .25) { expect(SOLIDS.some(s => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1), `${x},${z}`).toBe(false); } });
});
describe('walking in town', () => {
  for (const l of PLACES) it(`reaches ${l.id} on foot from the square`, () => { const c = fresh(), o = outside(l.id); expect(walkTo(c, o.x, o.z), `${c.player.x.toFixed(1)},${c.player.z.toFixed(1)}`).toBe(true); expect(c.near?.id).toBe(l.id); });
  it('never walks through walls or off the map', () => { const c = fresh(), r = rng(3); for (let i = 0; i < 9000; i++) { if (i % 40 === 0) { const a = r() * 6.283; c.input.x = Math.sin(a); c.input.z = Math.cos(a); } c.update(.034); const p = c.player; expect(SOLIDS.some(s => p.x > s.x0 + .05 && p.x < s.x1 - .05 && p.z > s.z0 + .05 && p.z < s.z1 - .05), `${p.x},${p.z}`).toBe(false); expect(p.x >= EDGE.x0 && p.x <= EDGE.x1 && p.z >= EDGE.z0 && p.z <= EDGE.z1).toBe(true); expect(Math.hypot(p.x - FOUNTAIN.x, p.z - FOUNTAIN.z)).toBeGreaterThan(FOUNTAIN.r); } });
  it('enters open places only', () => {
    const c = fresh(); c.input.z = -1; for (let i = 0; i < 20; i++) c.update(.034); c.input.z = 1; for (let i = 0; i < 6; i++) c.update(.034); expect(c.ev.filter(e => e.e === 'enter')).toEqual([{ e: 'enter', id: 'cart' }]);
    const b = new CitySim(new Game(newSave()), 'burger', rng(7)); b.input.z = 1; for (let i = 0; i < 12; i++) b.update(.034); b.input.z = -1; for (let i = 0; i < 40; i++) b.update(.034); expect(b.ev.some(e => e.e === 'enter')).toBe(false); b.g.s.money = 1e6; b.g.open('burger'); b.input.z = 1; for (let i = 0; i < 14; i++) b.update(.034); b.input.z = -1; for (let i = 0; i < 40; i++) b.update(.034); expect(b.ev.some(e => e.e === 'enter')).toBe(true);
  });
  it('collects the till when passing by a shop without a manager', () => { const g = new Game(newSave()); g.s.money = 1e6; g.open('burger'); g.s.biz.burger.till = 500; const c = new CitySim(g, 'burger', rng(7)), cash = g.s.money; c.update(.034); expect(c.ev.some(e => e.e === 'till' && e.id === 'burger')).toBe(true); expect(g.s.money).toBeGreaterThanOrEqual(cash + 500); });
});
describe('street life', () => {
  it('cars never drive into each other', () => {
    let over = 0, n = 0, start = 0; for (let seed = 1; seed < 9; seed++) { const g = new Game(newSave()), c = new CitySim(g, 'cart', rng(seed)); c.player.x = 2; c.player.z = 24; const ends = (k: { x: number; z: number; yaw: number }) => [-.85, .85].map(d => [k.x + Math.sin(k.yaw) * d, k.z + Math.cos(k.yaw) * d]); for (let i = 0; i < 2400; i++) { if (i % 10 === 0) for (const [j, a] of c.cars.entries()) for (const b of c.cars.slice(j + 1)) { n++; if (ends(a).some(p => ends(b).some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.25))) { over++; if (!i) start++; } } c.update(.05); } }
    expect(start).toBe(0); expect(over / n).toBeLessThan(.0005);
  });
  it('cars flow and stop for people', () => {
    const c = fresh(); c.player.x = 2; c.player.z = 24; let moved = 0, hits = 0, n = 0; const from = c.cars.map(k => k.s); for (let i = 0; i < 6000; i++) { c.update(.05); if (i % 10) continue; for (const k of c.cars) { n++; for (const w of c.walkers) { if (w.away) continue; const dx = w.x - k.x, dz = w.z - k.z, f = dx * Math.sin(k.yaw) + dz * Math.cos(k.yaw), l = dx * Math.cos(k.yaw) - dz * Math.sin(k.yaw); if (Math.abs(f) < 1.7 && Math.abs(l) < .7 && k.v > .5) hits++; } } } c.cars.forEach((k, i) => { if (Math.abs(k.s - from[i]) > 3) moved++; });
    expect(moved).toBeGreaterThan(c.cars.length * .7); expect(hits / n).toBeLessThan(.004);
  });
  it('people keep walking and stay out of buildings', () => { const c = fresh(), far = c.walkers.map(() => 0); let bad = 0; for (let i = 0; i < 4000; i++) { const b = c.walkers.map(w => [w.x, w.z]); c.update(.05); c.walkers.forEach((w, k) => { far[k] += Math.hypot(w.x - b[k][0], w.z - b[k][1]); if (!w.away && SOLIDS.some(s => w.x > s.x0 + .3 && w.x < s.x1 - .3 && w.z > s.z0 + .3 && w.z < s.z1 - .3)) bad++; }); } expect(Math.min(...far)).toBeGreaterThan(40); expect(bad).toBe(0); });
  it('grows with the businesses', () => { const g = new Game(newSave()), a = new CitySim(g, 'cart', rng(1)).crowd; g.s.money = 1e9; for (const b of BUSINESSES) g.open(b.id); expect(new CitySim(g, 'cart', rng(1)).crowd).toBeGreaterThan(a + 20); });
});
