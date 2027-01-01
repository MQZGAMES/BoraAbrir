import { describe, expect, it } from 'vitest';
import { Game, fmt, newSave, readSave } from '../src/sim/game';
import { Sim } from '../src/sim/sim';
import { play } from './bot';

describe('saving', () => {
  it('survives damaged, foreign and hostile data', () => {
    for (const raw of [null, '', '{', '[]', 'null', '{"v":2}', '{"v":1}', '{"v":1,"biz":{"burger":null}}', '{"v":1,"biz":{},"money":"<img>","missions":[{"kind":"x"}],"stats":{"a<b":1,"served":"<b>"},"ach":{"rich":"<i>"},"cur":"nowhere","set":{"music":"9","quality":"<x>"}}']) { const s = readSave(raw), g = new Game(s); expect(g.s.cur).toBe('burger'); expect(Number.isFinite(g.s.money)).toBe(true); expect(JSON.stringify(g.s)).not.toContain('<'); new Sim(g, g.def); }
  });
  it('restores a shop exactly: money, buildings, staff, upgrades and stock', () => {
    const { g, s } = play('burger', 7), raw = JSON.stringify(g.s), g2 = new Game(readSave(raw)), s2 = new Sim(g2, g2.def); expect(JSON.parse(JSON.stringify(g2.s))).toEqual(JSON.parse(raw)); expect(s2.stations.map(x => x.id).sort()).toEqual(s.stations.map(x => x.id).sort()); const staff = (x: Sim) => x.agents.filter(a => a.kind === 'staff').map(a => a.role).sort(); expect(staff(s2)).toEqual(staff(s)); expect(s2.stations.reduce((a, b) => a + b.cash, 0)).toBeCloseTo(s.stations.reduce((a, b) => a + b.cash, 0), 3); for (const a of s.stations) expect(s2.byId.get(a.id)!.stock[a.make?.out ?? ''] ?? 0, a.id).toBe(a.stock[a.make?.out ?? ''] ?? 0);
  });
  it('keeps partial payments on a building mark', () => { const s = newSave(); s.money = 10; const g = new Game(s), sim = new Sim(g, g.def), p = sim.pads[0]; sim.player.x = p.x; sim.player.z = p.z; for (let i = 0; i < 200; i++) sim.update(.033); expect(g.s.money).toBeLessThan(1); const again = new Sim(new Game(readSave(JSON.stringify(s))), g.def); expect(again.pads[0].paid).toBeCloseTo(10, 0); });
});
describe('offline and economy rules', () => {
  const rich = () => { const s = newSave(0); s.biz.burger.rate = 1000; s.biz.burger.done = ['t1', 'mgr', 'a', 'b'].slice(0, 2); return new Game(s, () => .5); };
  it('pays half of the profit with a manager, capped by hours, and nothing for clock tricks', () => { const g = rich(); expect(g.offline(60_000)).toBeNull(); g.s.seen = 0; expect(g.offline(60 * 60_000)!.cash).toBe(30_000); g.s.seen = 0; expect(g.offline(1e12)!.cash).toBe(1000 * .5 * 60 * g.offlineHours()); g.s.seen = 2e12; expect(g.offline(1e12)).toBeNull(); });
  it('never spends what the player does not have', () => { const g = new Game(newSave(), () => .5); expect(g.buy('owner', 'speed')).toBe(false); expect(g.buyEquip('grill')).toBe(false); expect(g.open('bakery')).toBe(false); expect(g.branch('burger')).toBe(false); expect(g.buySkin('boss')).toBe(false); expect(g.s.money).toBe(0); });
  it('upgrades raise price, speed and capacity', () => { const s = newSave(); s.money = 1e9; const g = new Game(s, () => .5), p = g.price(g.def, 'burger'), v = g.speed, c = g.carry; g.buyEquip('grill'); g.buy('owner', 'income'); g.buy('owner', 'speed'); g.buy('owner', 'carry'); expect(g.price(g.def, 'burger')).toBeGreaterThan(p * 1.15); expect(g.speed).toBeGreaterThan(v); expect(g.carry).toBe(c + 1); });
  it('daily reward: one per day, streak grows, a missed day restarts', () => { const g = rich(); expect(g.takeDaily('d1', 'd0')!.day).toBe(0); expect(g.takeDaily('d1', 'd0')).toBeNull(); expect(g.takeDaily('d2', 'd1')!.day).toBe(1); expect(g.takeDaily('d9', 'd8')!.day).toBe(0); });
  it('missions always offer three different goals that fit the shop', () => { const g = rich(); g.s.biz.market.open = true; for (const id of ['burger', 'market', 'burger']) { g.s.cur = id; g.fitMissions(); expect(g.s.missions).toHaveLength(3); for (const m of g.s.missions) if (m.item) expect(g.sellable(id)).toContain(m.item); } for (let i = 0; i < 60; i++) { const m = g.s.missions[i % 3]; m.got = m.need; expect(g.claim(i % 3)).toBeTruthy(); expect(new Set(g.s.missions.map(x => x.kind + x.item)).size).toBe(3); } });
  it('formats numbers the Brazilian way', () => { expect([0, 999, 1234, 45200, 1_500_000, 2.34e9].map(fmt)).toEqual(['0', '999', '1.234', '45,2 mil', '1,5 mi', '2,3 bi']); });
});
