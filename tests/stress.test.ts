import { describe, expect, it } from 'vitest';
import { BUSINESSES } from '../src/data/businesses';
import { full } from './full';
import { Watch, shuffle } from './crowd';

/** Shops rearranged at random must keep working: nobody circles, freezes or stands on a cashier, and customers are still served. */
describe.each(BUSINESSES.map(b => b.id))('%s rearranged at random', id => {
  const base = (() => { const { sim } = full(id, 1e9, 5); sim.player.x = .6; sim.player.z = sim.D - .6; for (let i = 0; i < 6 * 1200; i++) { sim.update(.05); sim.ev.length = 0; } return sim.served; });
  it.each([0, 11, 12, 13, 14])('layout %i', seed => {
    const { sim, site, b } = full(id, 1e9, seed + 5); if (seed) shuffle(sim, site, b, seed); sim.player.x = .6; sim.player.z = sim.D - .6; const w = new Watch(sim); for (let i = 0; i < 6 * 1200; i++) { sim.update(.05); sim.ev.length = 0; if (i > 200) w.step(.05); }
    expect([...sim.problems().values()]).toEqual([]); expect(w.orbit, 'circles').toEqual([]); expect(w.stuck, 'stuck').toEqual([]); expect(w.close, `manager over cashier, of ${w.total}`).toBeLessThanOrEqual(w.total * .01); if (seed) expect(sim.served).toBeGreaterThan(base() * .45);
  }, 30_000);
});
