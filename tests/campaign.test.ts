import { expect, it } from 'vitest';
import { BUSINESSES } from '../src/data/businesses';
import type { Game } from '../src/sim/game';
import { play } from './bot';

it('the whole game can be played in one save, from the first burger to the sixth business', () => {
  let g: Game | undefined; const mins: number[] = []; for (const [i, d] of BUSINESSES.entries()) { if (g) { g.s.money = Math.max(g.s.money, 0); let guard = 0; while (!g.open(d.id) && guard++ < 40) play(g.s.cur, 1, { game: g, seed: guard }); expect(g.s.biz[d.id].open, 'could open ' + d.id).toBe(true); mins.push(guard); g.s.cur = d.id; g.fitMissions(); } const r = play(d.id, 60, { game: g, seed: 9 + i, stop: x => !!x.s.biz[d.id].complete }); g = r.g; expect(g.s.biz[d.id].complete, d.id).toBe(true); mins.push(+(r.s.t / 60).toFixed(1)); }
  console.log('campaign, minutes (shop, wait to open next, shop …):', mins.join(' ')); expect(g!.branch('burger')).toBe(true);
}, 60_000);
