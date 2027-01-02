import { BUSINESSES } from '../src/data/businesses';
import { Build } from '../src/sim/build';
import { Game, newSave } from '../src/sim/game';
import { ShopSite } from '../src/sim/shopsite';
import { Sim } from '../src/sim/sim';
import { rng } from './bot';

/** A complete shop with its build mode. */
export const full = (id: string, money = 1e9, seed = 3) => { const s = newSave(); s.cur = id; s.money = money; for (const b of BUSINESSES) s.biz[b.id].open = b.id === id; s.biz[id].done = BUSINESSES.find(b => b.id === id)!.unlocks.map(u => u.id); const g = new Game(s, rng(seed)), sim = new Sim(g, g.def, rng(seed)), site = new ShopSite(sim); return { g, sim, site, b: new Build(site) }; };
