import { describe, expect, it } from 'vitest';
import { Game, newSave, readSave } from '../src/sim/game';
import { Sim } from '../src/sim/sim';
import { rng } from './bot';

const shop = (rnd: () => number, staff = false) => { const s = newSave(); s.cur = 'beach'; s.biz.beach.open = true; const g = new Game(s, rnd); if (staff) s.biz.beach.done = g.def.unlocks.map(u => u.id); return { g, sim: new Sim(g, g.def, rnd) }; };
const run = (sim: Sim, sec: number, each?: () => void) => { for (let t = 0; t < sec; t += .05) { sim.update(.05); each?.(); sim.ev.length = 0; } };
const places = (sim: Sim) => sim.stations.filter(s => s.def.setup);
/** Stands the player next to a station so that the normal walk-up rules apply. */
const near = (sim: Sim, id: string, sec: number, each?: () => void) => { const s = sim.stations.find(s => s.def.id === id)!, c = sim.grid.nearest(s.x, s.z + 1.3, 6); sim.player.x = sim.grid.x(c); sim.player.z = sim.grid.z(c); run(sim, sec, each); };

describe('beach stall', () => {
  it('opens with closed places: nobody sits until the player brings chairs and a parasol', () => {
    const { g, sim } = shop(rng(3)); expect(places(sim).length).toBe(2); for (const s of places(sim)) expect(sim.ready(s)).toBe(false);
    run(sim, 30); expect(sim.agents.filter(a => a.seat)).toHaveLength(0); expect(g.s.ledger.rent).toBe(0);
    const on: string[] = []; near(sim, 'kits', 4); expect(sim.player.carry).toContain('kit'); near(sim, 's1', 3, () => { for (const e of sim.ev) if (e.e === 'setup' && e.on) on.push(e.st.def.id); });
    expect(on).toEqual(['s1']); expect(sim.ready(places(sim)[0])).toBe(true); sim.player.x = .6; sim.player.z = sim.D - .6; run(sim, 15); expect(sim.agents.some(a => a.seat?.st.def.id === 's1')).toBe(true); expect(sim.agents.some(a => a.seat?.st.def.id === 's2')).toBe(false);
  });
  it('a placed kit serves its number of visits and then folds with nobody on it', () => {
    const { sim } = shop(rng(7), true); const sat: Record<string, Set<number>> = {}, folds: string[] = []; const last: Record<string, number> = Object.fromEntries(places(sim).map(s => [s.def.id, s.def.setup!.lasts]));
    run(sim, 400, () => { for (const a of sim.agents) if (a.seat) (sat[a.seat.st.def.id] ??= new Set()).add(a.id); for (const e of sim.ev) if (e.e === 'setup') { const id = e.st.def.id; if (e.on) { sat[id] = new Set(); } else { folds.push(id); expect(sat[id].size, id).toBe(last[id]); expect(e.st.seats.every(q => !q.who)).toBe(true); } } });
    expect(folds.length).toBeGreaterThan(4);
  });
  it('bathers pay the rent of the place and some of them order again, at most twice', () => {
    const { g, sim } = shop(rng(11), true); let again = 0, most = 0; run(sim, 400, () => { for (const a of sim.agents) if (a.kind === 'customer') { most = Math.max(most, a.rounds); if (a.rounds) again++; } });
    expect(sim.served).toBeGreaterThan(30); expect(again).toBeGreaterThan(0); expect(most).toBeLessThanOrEqual(2); expect(g.s.ledger.rent).toBeGreaterThanOrEqual(sim.served * g.price(g.def, 'kit') * .999);
  });
  it('keeps what is placed on the sand when the game is closed and opened again', () => {
    const { g, sim } = shop(rng(5)); places(sim)[1].stock.kit = 3; g.s.ledger.rent = 42; sim.persist(); const s = readSave(JSON.stringify(g.s)), h = new Game(s, rng(5)), sim2 = new Sim(h, h.def, rng(5)); expect(places(sim2)[1].stock.kit).toBe(3); expect(sim2.ready(places(sim2)[0])).toBe(false); expect(h.s.ledger.rent).toBe(42);
  });
  it('asks to set places only where there are places to set', () => {
    const { g } = shop(rng(2)); g.s.biz.burger.open = true; for (let i = 0; i < 60; i++) { const m = g.s.missions[i % 3]; m.got = m.need; g.claim(i % 3); } g.s.missions[0] = { kind: 'setup', need: 3, got: 0, stars: 1 } as never; g.fitMissions(); expect(g.s.missions.some(m => m.kind === 'setup')).toBe(true);
    g.s.cur = 'burger'; g.fitMissions(); expect(g.s.missions.some(m => m.kind === 'setup')).toBe(false); expect(g.s.missions).toHaveLength(3);
  });
});
