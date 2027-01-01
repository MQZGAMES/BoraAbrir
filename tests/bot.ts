import { Game, newSave, readSave } from '../src/sim/game';
import { Sim } from '../src/sim/sim';
import { BUSINESSES, bizById } from '../src/data/businesses';
import { OWNER, TEAM } from '../src/data/progress';
import { ITEMS } from '../src/data/items';

export const rng = (s: number) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Plays like a reasonable person: only uses the joystick vector and the same upgrade buttons. */
export class Bot {
  target: { x: number; z: number; until: () => boolean; t: number } | null = null; path: number[] = []; think = 0; log: [number, string][] = []; upT = 0; why = '';
  constructor(public g: Game, public sim: Sim, public rnd = rng(7)) {}
  private near(id: string) { const s = this.sim.byId.get(id)!; let c = s.access[0], b = 1e9; for (const k of s.access) { const d = Math.hypot(this.sim.grid.x(k) - this.sim.player.x, this.sim.grid.z(k) - this.sim.player.z); if (d < b) { b = d; c = k; } } return { x: this.sim.grid.x(c), z: this.sim.grid.z(c) }; }
  private set(x: number, z: number, t: number, until: () => boolean, why: string) { const s = this.sim, c = s.grid.nearest(x, z, 12); this.path = s.grid.path(s.player.x, s.player.z, [c]) ?? [x, z]; this.path.push(x, z); this.target = { x, z, until, t }; this.why = why; }
  /** The side of the bin with no machine within reach. */
  private bin() { const s = this.sim, o = s.byId.get('bin')!, c = o.access.filter(k => !s.stations.some(t => s.gives(t) && Math.max(t.x0 - s.grid.x(k), s.grid.x(k) - t.x1, 0) + Math.max(t.z0 - s.grid.z(k), s.grid.z(k) - t.z1, 0) < .9)); const k = c.sort((a, b) => Math.hypot(s.grid.x(a) - s.player.x, s.grid.z(a) - s.player.z) - Math.hypot(s.grid.x(b) - s.player.x, s.grid.z(b) - s.player.z))[0]; return k === undefined ? this.near('bin') : { x: s.grid.x(k), z: s.grid.z(k) }; }
  decide() {
    const s = this.sim, p = s.player, g = this.g, pad = s.pads.find(d => g.s.money >= d.need - d.paid) ?? null;
    if (pad) return this.set(pad.x, pad.z, 4, () => !s.pads.includes(pad), 'pad ' + pad.u.id);
    if (p.carry.length) { // deliver what I hold
      let best: [number, string] | null = null; for (const o of s.stations) for (const i of new Set(p.carry)) { if (o.def.kind === 'bin' && i !== s.def.dirty) continue; const r = s.room(o, i); if (r < 1) continue; const sc = (o.stock[i] ? 1 : 3) / (2 + Math.hypot(o.x - p.x, o.z - p.z)); if (!best || sc > best[0]) best = [sc, o.id]; }
      if (best) { const o = s.byId.get(best[1])!, q = this.near(o.id); return this.set(q.x, q.z, 3, () => !p.carry.some(i => s.room(o, i) > 0), 'deliver ' + o.id); }
      const b = this.bin(); return this.set(b.x, b.z, 6, () => !p.carry.length, 'bin');
    }
    const C: [number, () => void][] = [], D = (x: number, z: number) => 2 + Math.hypot(x - p.x, z - p.z);
    for (const o of s.stations) {
      if (o.cash > 0) { const [x, z] = s.cashSpot(o); C.push([Math.min(4, o.cash / (6 * s.def.scale)) / D(x, z), () => o.def.kind === 'table' ? (() => { const q = this.near(o.id); this.set(q.x, q.z, 1, () => o.cash <= 0, 'cash'); })() : this.set(x, z, 1, () => o.cash <= 0, 'cash')]); }
      if ((o.def.kind === 'counter' || o.def.kind === 'checkout') && !o.def.auto && !o.cashier && o.queue.length && (o.def.kind === 'checkout' || o.queue[0].list.some(i => o.queue[0].want[i] > 0 && o.stock[i] > 0))) { const [x, z] = s.workSpot(o); C.push([(5 + o.queue.length) / D(x, z), () => this.set(x, z, 6, () => !o.queue.length || (o.def.kind === 'counter' && !o.queue[0].list.some(i => o.queue[0].want[i] > 0 && o.stock[i] > 0)), 'serve ' + o.id)]); }
      const it = s.gives(o); if (it && o.stock[it] >= 1) { let need = 0, sum = 0; for (const t of s.stations) { const r = s.room(t, it); if (r > 0 && t !== o) sum += r, need = Math.max(need, t.def.kind === 'table' ? 6 : it === s.def.dirty ? 3 : (t.stock[it] ?? 0) < 2 ? 5 : t.make && (t.stock[t.make.out ?? ''] ?? 0) > 4 ? .3 : 1.5); } if (need) { const q = this.near(o.id); C.push([need * Math.min(1, (o.stock[it] + 1) / 4) / D(o.x, o.z), () => this.set(q.x, q.z, 2.2, () => p.carry.length >= p.cap || p.carry.filter(i => i === it).length >= sum || (o.stock[it] < 1 && p.carry.length > 1), 'take ' + it)]); } }
    }
    C.sort((a, b) => b[0] - a[0]); if (C.length) C[0][1](); else this.target = null;
  }
  upgrades() { // spends a small share of the cash, like a player checking the panel now and then
    const g = this.g, s = this.sim, next = s.pads[0], keep = next ? next.need - next.paid : 0, L: [number, () => boolean][] = [];
    for (const u of OWNER) if (g.own(u.id) < u.max) L.push([g.ucost(u, 'owner'), () => g.buy('owner', u.id)]); for (const u of TEAM) if (g.team(u.id) < u.max && s.agents.some(a => a.kind === 'staff')) L.push([g.ucost(u, 'team'), () => g.buy('team', u.id)]); for (const e of g.equipment()) if (e.lv < 10) L.push([g.equipCost(e.model), () => g.buyEquip(e.model)]);
    L.sort((a, b) => a[0] - b[0]); if (L[0] && L[0][0] < Math.max(g.s.money * .35, next ? 0 : g.s.money) && L[0][0] < Math.max(keep * .5, 1)) L[0][1]();
    g.s.missions.forEach((m, i) => m.got >= m.need && g.claim(i));
  }
  step(dt: number) {
    const s = this.sim, p = s.player; this.think -= dt; this.upT -= dt; if (this.upT <= 0) { this.upT = 5; this.upgrades(); }
    if (!this.target || (this.target.until() && this.target.t < 99) || this.target.t <= 0) { if (this.think <= 0) { this.think = .25; this.decide(); } }
    let ix = 0, iz = 0; while (this.path.length && Math.hypot(this.path[0] - p.x, this.path[1] - p.z) < .16) this.path.splice(0, 2); if (this.path.length) { ix = this.path[0] - p.x; iz = this.path[1] - p.z; const d = Math.hypot(ix, iz), k = Math.min(1, d / (p.speed * dt)) / d; ix *= k; iz *= k; } if (this.target) this.target.t -= this.path.length ? dt * .15 : dt;
    s.input.x = ix; s.input.z = iz; s.update(dt); for (const e of s.ev) if (e.e === 'built') this.log.push([s.t, e.u.id]); s.ev.length = 0;
  }
}
export function play(id: string, minutes: number, o: { seed?: number; game?: Game; dt?: number; stop?: (g: Game, s: Sim) => boolean } = {}) {
  const r = rng(o.seed ?? 1); let g = o.game; if (!g) { g = new Game(newSave(), r); g.s.biz[id].open = true; g.s.cur = id; const k = BUSINESSES.findIndex(b => b.id === id); if (k) g.s.owner = { speed: 1 + k, carry: 1 + k, income: k * 2, magnet: 1 }; }
  const s = new Sim(g, bizById(id), r), b = new Bot(g, s), dt = o.dt ?? .05; for (let t = 0; t < minutes * 60; t += dt) { b.step(dt); if (o.stop?.(g, s)) break; } s.persist(); return { g, s, b };
}
export { readSave, ITEMS };
