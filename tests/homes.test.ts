import { describe, expect, it } from 'vitest';
import { ITEM } from '../src/data/catalog';
import { HOMES, areaOf, roomAt } from '../src/data/homes';
import { STARTERS } from '../src/data/starters';
import { Game, newSave } from '../src/sim/game';
import { HomeSim } from '../src/sim/homesim';
import { HomeSite } from '../src/sim/homesite';

const site = (id: string) => new HomeSite(new Game(newSave(0)), id);
describe.each(HOMES.map(h => [h.id, h] as const))('home %s', (id, h) => {
  it('has rooms that cover the plan once', () => { for (let z = .25; z < h.D; z += .5) for (let x = .25; x < h.W; x += .5) expect(h.rooms.filter(({ r }) => x > r[0] && x < r[2] && z > r[1] && z < r[3]).length, `${x},${z}`).toBe(1); expect(areaOf(h)).toBeGreaterThan(30); });
  it('lets a person reach every room from the exit', () => { const s = site(id); for (const r of h.rooms) { const seen = new Set<string>(); for (let z = r.r[1] + .1; z < r.r[3]; z += .2) for (let x = r.r[0] + .1; x < r.r[2]; x += .2) if (s.open(x, z)) seen.add(roomAt(h, x, z)!.id); expect([...seen], r.name).toContain(r.id); } });
  it('comes furnished with pieces that exist and fit', () => { for (const [i, , , , c = 0] of STARTERS[id]) { expect(ITEM.has(i), i).toBe(true); expect(c).toBeLessThan(Math.max(1, ITEM.get(i)!.tints?.length ?? 1)); } expect(site(id).audit()).toEqual([]); });
  it('can be walked through and left by the door', () => { const g = new Game(newSave(0)), s = new HomeSim(g, id); const start = s.player.z; s.input.z = -1; for (let i = 0; i < 20; i++) s.update(.033); expect(s.player.z).toBeLessThan(start); s.input.z = 1; s.player.x = h.door; for (let i = 0; i < 200; i++) s.update(.033); expect(s.ev.some(e => e.e === 'exit')).toBe(true); });
});
