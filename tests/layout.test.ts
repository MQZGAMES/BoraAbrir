import { describe, expect, it } from 'vitest';
import { BUSINESSES } from '../src/data/businesses';
import { ITEMS } from '../src/data/items';
import { toStation } from '../src/data/names';
import { ACHIEVEMENTS, OWNER, PERKS, TEAM } from '../src/data/progress';
import { SHAPES } from '../src/data/shapes';
import { glyph } from '../src/ui/glyphs';
import { Game, newSave } from '../src/sim/game';
import { Sim } from '../src/sim/sim';

const world = (id: string, done: string[]) => { const s = newSave(); s.cur = id; s.biz[id].open = true; s.biz[id].done = done; const g = new Game(s, () => .5); return new Sim(g, g.def, () => .5); };
/** These checks are the safety net for anybody who adds a business: a broken layout fails here, not on a phone. */
describe.each(BUSINESSES.map(b => [b.id, b] as const))('layout of %s', (id, d) => {
  const all = d.unlocks.map(u => u.id);
  it('uses known models, products and prerequisites', () => {
    expect(new Set(all).size).toBe(all.length); const st = [...d.start, ...d.unlocks.flatMap(u => u.add ? [u.add] : [])]; expect(new Set(st.map(s => s.id)).size).toBe(st.length);
    for (const s of st) { expect(SHAPES[s.model], s.model).toBeTruthy(); expect(toStation(s.model)).toMatch(/^(para|ao?|à) /); for (const i of [...(s.holds ?? []), ...Object.keys(s.make?.in ?? {}), ...(s.make?.out ? [s.make.out] : [])]) expect(ITEMS[i], i).toBeTruthy(); }
    d.unlocks.forEach((u, i) => { for (const a of u.after ?? []) expect(all.indexOf(a), `${u.id} needs ${a}`).toBeLessThan(i); for (const a of u.after ?? []) expect(all).toContain(a); if (u.hire) expect(d.roles[u.hire.role], u.id).toBeTruthy(); if (u.hire?.at) expect(st.some(s => s.id === u.hire!.at), u.hire.at).toBe(true); });
  });
  it('every product has a source and a place to be sold', () => {
    const st = [...d.start, ...d.unlocks.flatMap(u => u.add ? [u.add] : [])], out = new Set(st.map(s => s.make?.out)); for (const s of st) for (const i of [...Object.keys(s.make?.in ?? {}), ...(s.holds ?? [])]) if (i !== d.dirty) expect(out.has(i), `${s.id} uses ${i}`).toBe(true);
    for (const o of out) if (o && ITEMS[o].raw) expect(st.some(s => s.make?.in?.[o] || s.setup?.item === o), `${o} is used`).toBe(true); else if (o && d.mode !== 'table') expect(st.some(s => s.holds?.includes(o)), `${o} is sold`).toBe(true);
  });
  it('stations never overlap and stay inside the room', () => {
    const s = world(id, all); for (const a of s.stations) { expect(a.x0, a.id).toBeGreaterThanOrEqual(-.05); expect(a.x1, a.id).toBeLessThanOrEqual(s.W + .05); expect(a.z0, a.id).toBeGreaterThanOrEqual(-.05); for (const b of s.stations) if (a.id < b.id) expect(a.x0 < b.x1 - .01 && b.x0 < a.x1 - .01 && a.z0 < b.z1 - .01 && b.z0 < a.z1 - .01, `${a.id} × ${b.id}`).toBe(false); }
  });
  it('at every step all stations, work spots and building marks can be reached', () => {
    for (let n = 0; n <= all.length; n++) {
      const s = world(id, all.slice(0, n)), g = s.grid, to = (x: number, z: number, r = 1) => { const c = g.nearest(x, z, r); return c >= 0 && !!g.path(s.player.x, s.player.z, [c]); };
      for (const a of s.stations) { if (a.def.kind === 'decor') continue; expect(a.access.length, `${n}: ${a.id}`).toBeGreaterThan(0); expect(g.path(s.player.x, s.player.z, a.access), `${n}: path to ${a.id}`).toBeTruthy(); if (a.def.kind === 'counter' || a.def.kind === 'checkout') { const [x, z] = s.workSpot(a); expect(to(x, z), `${n}: work ${a.id}`).toBe(true); } for (const q of a.seats) expect(to(q.x, q.z, 3), `${n}: seat ${a.id}`).toBe(true); }
      for (const p of s.pads) { expect(g.free(p.x, p.z) && to(p.x, p.z), `${n}: pad ${p.u.id}`).toBe(true); expect(p.x, p.u.id).toBeLessThan(s.W); }
    }
  });
});
it('every icon used by the progress data exists', () => { for (const u of [...OWNER, ...TEAM, ...PERKS, ...ACHIEVEMENTS]) expect(glyph(u.icon), u.icon).toMatch(/<path|<circle|<rect|<g/); });
