import { describe, expect, it } from 'vitest';
import { BUSINESSES, bizById } from '../src/data/businesses';
import type { Role } from '../src/data/types';
import { Game, newSave, readSave } from '../src/sim/game';
import { Sim } from '../src/sim/sim';
import { ShopSite } from '../src/sim/shopsite';
import { Build } from '../src/sim/build';

const setup = (id = 'cart') => {
  const save = newSave();
  save.cur = id; save.where = 'shop'; save.biz[id].open = true; save.money = 1e12;
  return new Game(save, () => .5);
};

describe('unlimited recruitment', () => {
  it.each(BUSINESSES)('reloads large teams of every available role at $id', def => {
    const g = setup(def.id), roles = Object.keys(def.roles) as Role[];
    for (const role of roles) for (let n = 0; n < 18; n++) expect(g.recruit(def.id, role)).toBeTruthy();
    expect(g.recruit(def.id, 'toString' as Role)).toBeNull();
    if (def.id !== 'burger') expect(g.recruit('burger', 'cashier')).toBeNull();
    const saved = new Game(readSave(JSON.stringify(g.s)));
    for (const role of roles) expect(saved.teamRoster(def.id).filter(s => s.role === role)).toHaveLength(18);
    expect(new Set(saved.teamRoster(def.id).map(s => s.id)).size).toBe(18 * roles.length);
    expect(saved.hasManager(def.id)).toBe(true);
    expect(saved.b(def.id).done).toEqual(['mgr']);
    saved.s.money = 0;
    expect(saved.recruit(def.id, roles[0])).toBeNull();
  });

  it('gives each specialist a distinct post and calls reserves as equipment is installed', () => {
    const g = setup(), d = g.def;
    for (let n = 0; n < 6; n++) for (const role of ['cashier', 'cook'] as const) g.recruit(d.id, role);
    const s = new Sim(g, d), workers = (role: Role) => s.agents.filter(a => a.role === role);
    expect(workers('cashier')).toHaveLength(1);
    expect(workers('cook')).toHaveLength(1);
    const lay = s.lay;
    lay.extra.push({ id: 'x99', of: 'dog1' }); lay.pos.x99 = [7, 1.4, 0];
    s.sync();
    expect(workers('cook')).toHaveLength(2);
    expect(new Set(workers('cook').map(a => a.at?.id))).toEqual(new Set(['dog1', 'x99']));
    lay.off.push('x99'); s.sync();
    expect(workers('cook')).toHaveLength(1);
    expect(g.teamRoster(d.id).filter(a => a.role === 'cook')).toHaveLength(6);
  });

  it('puts grocers to work restocking deliveries without a cooking station', () => {
    const g = setup('market');
    expect(g.recruit('market', 'cook')).toBeTruthy();
    const sim = new Sim(g, g.def);
    const clerk = sim.agents.find(a => a.role === 'cook');
    expect(clerk).toBeDefined();
    expect(clerk!.at).toBeUndefined();
    let stocked = false;
    for (let i = 0; i < 32 * 30 && !stocked; i++) {
      sim.update(1 / 32);
      stocked = sim.stations.some(s => s.def.kind === 'shelf' && Object.values(s.stock).some(n => n > 0));
    }
    expect(stocked).toBe(true);
  });

  it('banks separate cash piles once with several managers on shift', () => {
    const g = setup('burger'), d = bizById('burger');
    for (let n = 0; n < 16; n++) g.recruit(d.id, 'manager');
    g.b().done.push('t1', 't2');
    const s = new Sim(g, d, () => .5), targets = s.stations.filter(o => o.def.kind === 'counter' || o.def.kind === 'table');
    expect(s.agents.filter(a => a.role === 'manager').length).toBeGreaterThan(1);
    targets.forEach((o, i) => { o.cash = 4 + i; });
    const total = targets.reduce((n, o) => n + o.cash, 0);
    const before = g.s.money;
    s.player.x = 1; s.player.z = s.D - 1;
    for (let i = 0; i < 32 * 16; i++) s.update(1 / 32);
    expect(g.s.money - before).toBeCloseTo(total, 6);
    expect(targets.every(o => !o.cash)).toBe(true);
  });
});

describe('shop purchases', () => {
  it('purchases a table before the first floor marker and keeps its parasol folded through saves', () => {
    const g = setup(), sim = new Sim(g, g.def), site = new ShopSite(sim), build = new Build(site);
    expect(build.copy('t1', 7.75, 7)).toBe(true);
    const key = build.confirm();
    expect(key).toMatch(/^s:x/);
    const id = key.slice(2), table = sim.byId.get(id)!;
    expect(table.seats).toHaveLength(2);
    expect(g.b().done).not.toContain('t1');
    expect(sim.toggleParasol(id)).toBe(false);
    sim.player.x = table.x + .9; sim.player.z = table.z;
    expect(sim.toggleParasol(id)).toBe(true);
    const reopened = new Game(readSave(JSON.stringify(g.s)));
    const reload = new Sim(reopened, reopened.def);
    expect(reload.lay.shut).toEqual([id]);
    expect(reload.byId.get(id)?.def.parasol).toBe(true);
    reload.player.x = table.x + .9; reload.player.z = table.z;
    expect(reload.toggleParasol(id)).toBe(true);
    expect(reload.lay.shut).toEqual([]);
  });

  it('adds products and machine upgrades from directly purchased equipment', () => {
    const g = setup(), s = new Sim(g, g.def), build = new Build(new ShopSite(s));
    expect(build.copy('pastel1', 5.5, 1.5)).toBe(true);
    expect(build.confirm()).toBeTruthy();
    expect(g.sellable('cart')).toContain('pastel');
    expect(g.equipment().map(e => e.model)).toContain('pastelstand');
    expect(g.b().done).not.toContain('pastel1');
  });
});
