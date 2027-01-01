import { describe, expect, it } from 'vitest';
import { BUSINESSES } from '../src/data/businesses';
import { Game, newSave } from '../src/sim/game';
import { Sim } from '../src/sim/sim';
import { play, rng } from './bot';

/** Shared by the play tests, which run in parallel files. A bot with only the joystick and the shop buttons plays every business from zero to complete. */
export const shops = (ids: string[]) => describe.each(ids)('%s', id => {
  it.each([1, 2, 3])('can be completed in a fair time (seed %i)', seed => {
    const { g, s, b } = play(id, 60, { seed, stop: g => !!g.b().complete }); expect(g.b().complete, `stopped at ${g.b().done.length}, ${b.why}`).toBe(true); expect(s.t / 60).toBeGreaterThan(id === 'cart' ? 5 : 8); expect(s.t / 60).toBeLessThan(54); expect(b.log[0][0]).toBeLessThan(150);
    let gap = 0, last = 0; for (const [t] of b.log) { gap = Math.max(gap, t - last); last = t; } expect(gap / 60, 'longest wait between buildings').toBeLessThan(8);
  }, 30_000);
  it('a complete shop runs by itself: staff restock, serve and clean without the player', () => {
    const s = newSave(); s.cur = id; s.biz[id].open = true; s.biz[id].done = g0(id); const g = new Game(s, rng(5)), sim = new Sim(g, g.def, rng(5)); sim.player.x = .6; sim.player.z = sim.D - .6; const at: number[] = []; for (let m = 0; m < 12; m++) { for (let i = 0; i < 1200; i++) { sim.update(.05); sim.ev.length = 0; } at.push(sim.served); }
    expect(at[11] - at[8], 'customers served in the last 3 minutes').toBeGreaterThan(12); for (const a of sim.agents) expect(Number.isFinite(a.x + a.z)).toBe(true); expect(sim.agents.length).toBeLessThan(70);
  }, 30_000);
});
const g0 = (id: string) => BUSINESSES.find(b => b.id === id)!.unlocks.map(u => u.id);
