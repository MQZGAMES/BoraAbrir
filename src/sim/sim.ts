import { ITEMS } from '../data/items';
import { SHAPES } from '../data/shapes';
import type { BusinessDef, Recipe, Role, StationDef, UnlockDef } from '../data/types';
import { Game } from './game';
import { Grid } from './grid';

export type Anim = 'idle' | 'walk' | 'sit' | 'eat' | 'work' | 'cheer' | 'sad';
export interface Seat { st: Station; i: number; x: number; z: number; yaw: number; who: Agent | null; food: string[]; }
export interface Station {
  def: StationDef; id: string; x: number; z: number; rot: number; x0: number; z0: number; x1: number; z1: number; w: number; d: number;
  make?: Recipe; stock: Record<string, number>; inc: Record<string, number>; out: number; prog: number; busy: boolean; cash: number; queue: Agent[]; serve: number; attended: boolean; cashier: Agent | null; cook: Agent | null;
  seats: Seat[]; born: number; access: number[]; dry: number; jolt: number; /** seconds its cash has been waiting for the manager */ held?: number;
}
export interface Job { src: Station | null; dst: Station; item: string; n: number; phase: 'get' | 'put'; t: number; }
export interface Agent {
  id: number; kind: 'player' | 'staff' | 'customer' | 'car' | 'moto'; x: number; z: number; yaw: number; v: number; speed: number; path: number[]; pi: number; fin: [number, number] | null; goals: number[]; carry: string[]; cap: number; look: number; anim: Anim; t: number; born: number;
  st: string; want: Record<string, number>; q: Station | null; seat: Seat | null; wait: number; bill: number; vip: boolean; list: string[]; shelf: Station | null; gone: boolean; bag: boolean; fails: number; emote: number;
  role?: Role; at?: Station; job: Job | null; hold: number; ux?: string; /** already eaten at the table and not paid yet */ ate: string[]; rounds: number;
}
export interface Pad { u: UnlockDef; x: number; z: number; need: number; paid: number; }
export type Ev =
  | { e: 'fly'; item: string; from: string; to: string; who?: 'player' } | { e: 'gain'; x: number; z: number; n: number } | { e: 'sale'; st: Station; n: number; x: number; z: number; vip: boolean } | { e: 'built'; st: Station | null; u: UnlockDef } | { e: 'grow'; w: number }
  | { e: 'sfx'; s: string; x?: number; z?: number } | { e: 'emote'; id: number; k: string } | { e: 'rush'; on: boolean } | { e: 'hot'; item: string } | { e: 'truck' } | { e: 'exit' } | { e: 'bank'; n: number } | { e: 'pay'; pad: Pad; n: number } | { e: 'full' } | { e: 'batch'; st: Station } | { e: 'vip' } | { e: 'poof'; x: number; z: number } | { e: 'setup'; st: Station; on: boolean };
const ROLE_W: Record<string, { stock: number; order: number; dirty: number; setup: number }> = { runner: { stock: 1, order: .55, dirty: .16, setup: 3 }, waiter: { stock: .3, order: 1.6, dirty: .7, setup: 1 }, cleaner: { stock: .3, order: .5, dirty: 3.2, setup: 3 } };
const COGS = .1, MAX_PEOPLE = 36;
const rectDist = (s: { x0: number; z0: number; x1: number; z1: number }, x: number, z: number) => Math.hypot(Math.max(s.x0 - x, 0, x - s.x1), Math.max(s.z0 - z, 0, z - s.z1));
export const local = (s: { x: number; z: number; rot: number }, lx: number, lz: number): [number, number] => { const a = s.rot * Math.PI / 2, c = Math.cos(a), n = Math.sin(a); return [s.x + lx * c + lz * n, s.z - lx * n + lz * c]; };

/** One shop, running. Pure logic: reads input, moves agents, emits events for the view and the audio. */
export class Sim {
  stations: Station[] = []; byId = new Map<string, Station>(); agents: Agent[] = []; pads: Pad[] = []; ev: Ev[] = []; grid: Grid; W: number; readonly D: number; t = 0; input = { x: 0, z: 0 };
  player: Agent; rush = 0; hot = ''; aroma = 0; truck = { x: -30, phase: 0 as 0 | 1 | 2 | 3, t: 4 }; served = 0; still = 0; lastPad: Pad | null = null; recent: number[] = new Array(12).fill(0);
  /** A new shop starts with a few curious customers. */ private opening = 0; private nid = 1; private spawnT = 1; private carT = 3; private tick = 0; private rushT = 150; private hotT = 50; private vipT = 110; private wageT = 60; private bucketT = 0; private binT = 0; /** Since the player last stopped: items picked up (a bin beside the source must not swallow them) and whether the bin was used. */ private took = 0; private binned = false; private fullT = 0;
  constructor(public g: Game, public def: BusinessDef, private rnd: () => number = Math.random) {
    this.opening = g.b(def.id).served ? 0 : 4; this.D = def.depth; this.W = g.width(def.id); this.grid = new Grid(-9, -1, 42, this.D + 5);
    const b = g.b(def.id); for (const s of def.start) this.add(s, true); for (const u of def.unlocks) if (b.done.includes(u.id) && u.add) this.add(u.add, true);
    for (const s of this.stations) { const v = b.stock[s.id]; if (v) for (const k in v) if (Number.isFinite(v[k])) s.stock[k] = Math.max(0, Math.min(this.cap(s, k), Math.floor(v[k]))); else delete s.stock[k]; s.cash = Number.isFinite(b.cash[s.id]) ? b.cash[s.id] : 0; }
    this.remap(); this.player = this.agent('player', Math.min(6.2, this.W / 2), 3.4); this.player.yaw = .6;
    for (const u of def.unlocks) if (b.done.includes(u.id) && u.hire) this.hire(u.hire.role, u.hire.at, true); this.refreshPads();
  }
  /** The player walks in from the street. */
  enter() { const p = this.player; p.x = this.def.door; p.z = this.D - 1; p.yaw = Math.PI; this.out = false; }
  private out = false;

  /* ───── set-up ───── */
  private agent(kind: Agent['kind'], x: number, z: number): Agent { const a: Agent = { id: this.nid++, kind, x, z, yaw: 0, v: 0, speed: 2.5, path: [], pi: 0, fin: null, goals: [], carry: [], cap: 4, look: Math.floor(this.rnd() * 1e6), anim: 'idle', t: 0, born: this.t, st: '', want: {}, q: null, seat: null, wait: 0, bill: 0, vip: false, list: [], shelf: null, gone: false, bag: false, fails: 0, emote: 0, job: null, hold: 0, ate: [], rounds: 0 }; this.agents.push(a); return a; }
  private add(d: StationDef, quiet = false) {
    const sh = SHAPES[d.model]; if (!sh) throw new Error('no shape for ' + d.model); const rot = d.rot ?? 0, [fw, fd] = sh.foot, w = rot & 1 ? fd : fw, dd = rot & 1 ? fw : fd;
    const s: Station = { def: d, id: d.id, x: d.x, z: d.z, rot, x0: d.x - w / 2, x1: d.x + w / 2, z0: d.z - dd / 2, z1: d.z + dd / 2, w: fw, d: fd, make: d.make, stock: {}, inc: {}, out: 0, prog: 0, busy: false, cash: 0, queue: [], serve: 0, attended: !!d.auto, cashier: null, cook: null, seats: [], born: quiet ? -99 : this.t, access: [], dry: 0, jolt: 0 };
    if (sh.seats) sh.seats.forEach(([sx, sz, yaw], i) => { const [x, z] = local(s, sx, sz); s.seats.push({ st: s, i, x, z, yaw: yaw + rot * Math.PI / 2, who: null, food: [] }); });
    else if (d.seats) { const r = 1.12, P: [number, number, number][] = [[0, r, Math.PI], [0, -r, 0], [r, 0, -Math.PI / 2], [-r, 0, Math.PI / 2]]; for (let i = 0; i < d.seats; i++) { const [x, z] = local(s, P[i][0], P[i][1]); s.seats.push({ st: s, i, x, z, yaw: P[i][2] + rot * Math.PI / 2, who: null, food: [] }); } }
    if (d.make?.truck) s.stock[d.make.out!] = this.cap(s, d.make.out!) >> 1;
    this.stations.push(s); this.byId.set(s.id, s); return s;
  }
  private remap() {
    const g = this.grid, W = this.W, D = this.D; g.block.fill(0); g.cost.fill(0); g.fill(-99, -99, 99, .2); g.fill(-99, -99, .2, D + .3); g.fill(W - .2, -99, 99, D + .3); g.fill(-99, D - .3, this.def.door - 1.2, D + .3); g.fill(this.def.door + 1.2, D - .3, 99, D + .3); g.fill(-99, D + 2.1, 99, 99);
    for (const s of this.stations) g.fill(s.x0 - .22, s.z0 - .22, s.x1 + .22, s.z1 + .22);
    for (const s of this.stations) { if (s.def.kind === 'counter' || s.def.kind === 'checkout') for (let i = 0; i < 6; i++) { const [x, z] = this.spot(s, i); if (!s.def.vehicle) g.fill(x - .5, z - .5, x + .5, z + .5, 4, g.cost); } s.access = this.ring(s, .7, s.def.kind === 'counter' ? -1 : 0); if (!s.access.length) s.access = this.ring(s, 1.1, 0); }
    g.version++; for (const a of this.agents) { if (a.kind === 'car' || a.kind === 'moto') continue; if (a.path.length && a.goals.length) { const goals = a.goals.filter(c => !g.block[c]); const p = g.path(a.x, a.z, goals.length ? goals : a.goals.map(c => g.nearest(g.x(c), g.z(c))).filter(c => c >= 0)); if (p) { a.path = p; a.pi = 0; } } }
    for (const s of this.stations) s.queue.forEach((a, i) => !s.def.vehicle && this.toSpot(a, s, i));
  }
  /** Free cells around a station; side −1 = worker side, 1 = customer side, 0 = any. */
  private ring(s: Station, r: number, side: number) { const g = this.grid, out: number[] = [], a = s.rot * Math.PI / 2, fx = Math.sin(a), fz = Math.cos(a); for (let z = s.z0 - r - .5; z <= s.z1 + r + .5; z += g.cs) for (let x = s.x0 - r - .5; x <= s.x1 + r + .5; x += g.cs) { const c = g.at(x, z); if (c < 0 || g.block[c]) continue; const cx = g.x(c), cz = g.z(c); if (rectDist(s, cx, cz) > r) continue; const f = (cx - s.x) * fx + (cz - s.z) * fz; if (side && f * side < s.d / 2 - .1) continue; if (!out.includes(c)) out.push(c); } return out; }
  /** Position of the i-th customer in the queue. */
  spot(s: Station, i: number): [number, number] {
    if (s.def.vehicle) return [s.x + .2 - i * (s.def.vehicle === 'car' ? 3.5 : 2.3), this.D + 3.1];
    const l = s.def.line ?? 'front', f = s.d / 2 + .8; return l === 'front' ? local(s, 0, f + i * .95) : local(s, (l === 'left' ? -i : i) * .95, f);
  }
  cashSpot(s: Station): [number, number] { if (s.def.kind === 'table') return [s.x, s.z]; if (s.def.auto && !s.def.vehicle) return local(s, 0, -.85); return local(s, -s.w / 2 + .55, -s.d / 2 - .55); }
  workSpot(s: Station): [number, number] { return s.def.kind === 'checkout' ? local(s, -.5, -s.d / 2 - .5) : local(s, s.def.vehicle ? .9 : 0, -s.d / 2 - .5); }
  hire(role: Role, at?: string, quiet = false) {
    const s = at ? this.byId.get(at) : undefined, home = s ? this.post(role, s) : [this.W * .45 + this.rnd() * 2, 3.3]; const c = this.grid.nearest(home[0], home[1], 12), a = quiet ? this.agent('staff', s ? home[0] : this.grid.x(c), s ? home[1] : this.grid.z(c)) : this.agent('staff', this.def.door, this.D + 1);
    a.role = role; a.at = s; a.st = 'post'; if (s && role === 'cashier') s.cashier = a; if (s && role === 'cook') s.cook = a; if (s) { if (quiet) a.yaw = s.rot * Math.PI / 2 + (role === 'cook' ? Math.PI : 0); else this.go(a, home[0], home[1]); } return a;
  }
  private post(role: Role, s: Station): [number, number] { return role === 'cook' ? local(s, -s.w / 2 + .5, s.d / 2 + .42) : this.workSpot(s); }
  refreshPads() { const b = this.g.b(this.def.id); this.pads = this.g.available(this.def.id).slice(0, 3).map(u => ({ u, x: u.add?.kind === 'decor' ? u.add.x : u.x, z: u.z, need: this.g.cost(u, this.def), paid: b.paid[u.id] ?? 0 })); }

  /* ───── stock ───── */
  lvl(s: Station) { return this.g.eq(s.def.model, this.def.id); }
  cap(s: Station, item: string) { const m = s.make, lv = this.lvl(s) - 1; if (m?.out === item) return (m.cap ?? 6) + lv * (m.truck ? 2 : 1); if (m?.in && item in m.in) return (m.inCap ?? 5) + lv; if (s.def.holds?.includes(item)) return (s.def.cap ?? 8) + lv * 2; if (s.def.setup?.item === item) return s.def.setup.lasts; return 0; }
  /** Ready for customers: nothing to set up, or chairs and parasol already in place. */
  ready(s: Station) { const k = s.def.setup; return !k || (s.stock[k.item] ?? 0) > 0 || s.seats.some(q => q.who); }
  /** How many more units of an item this station takes. */
  room(s: Station, item: string) {
    if (s.def.kind === 'bin') return item === this.def.dirty ? 99 : 0; if (s.def.kind === 'table') return s.def.setup?.item === item ? +!this.ready(s) : this.awaiting(s, item);
    if (s.make?.in && item in s.make.in || s.def.holds?.includes(item)) return Math.max(0, this.cap(s, item) - (s.stock[item] ?? 0)); return 0;
  }
  private awaiting(s: Station, item: string) { if (this.def.mode !== 'table') return 0; let n = 0; for (const q of s.seats) if (q.who?.st === 'wait') n += q.who.want[item] ?? 0; return n; }
  /** Item this station hands out to a worker. */
  gives(s: Station) { return s.def.kind === 'table' ? this.def.dirty : s.make?.out; }
  private give(a: Agent, s: Station, item: string) {
    const i = a.carry.lastIndexOf(item); if (i < 0) return; a.carry.splice(i, 1);
    if (s.def.setup?.item === item) { s.stock[item] = s.def.setup.lasts; s.jolt = .35; this.ev.push({ e: 'setup', st: s, on: true }); this.g.progress('setup'); return; }
    if (s.def.kind === 'table') { const q = s.seats.find(q => q.who?.st === 'wait' && (q.who.want[item] ?? 0) > 0)!; const c = q.who!; c.want[item]--; q.food.push(item); this.ev.push({ e: 'fly', item, from: 'a' + a.id, to: `t${s.id}:${q.i}`, who: a.kind === 'player' ? 'player' : undefined }); if (!Object.values(c.want).some(n => n > 0)) { c.st = 'eat'; c.t = 0; c.anim = 'eat'; this.ev.push({ e: 'emote', id: c.id, k: c.wait < 14 ? 'love' : 'ok' }); } return; }
    if (s.def.kind !== 'bin') s.stock[item] = (s.stock[item] ?? 0) + 1; this.ev.push({ e: 'fly', item, from: 'a' + a.id, to: `s${s.id}:${item}`, who: a.kind === 'player' ? 'player' : undefined });
  }
  private take(a: Agent, s: Station, item: string) { s.stock[item]--; a.carry.push(item); this.ev.push({ e: 'fly', item, from: `s${s.id}:${item}`, to: 'a' + a.id, who: a.kind === 'player' ? 'player' : undefined }); }
  made() { const s = new Set<string>(); for (const x of this.stations) if (x.make?.out) s.add(x.make.out); return s; }

  /* ───── movement ───── */
  go(a: Agent, x: number, z: number, exact = true) { const c = this.grid.nearest(x, z, 10); return c >= 0 && this.goCells(a, [c], exact ? [x, z] : null); }
  goCells(a: Agent, cells: number[], fin: [number, number] | null = null) { const p = this.grid.path(a.x, a.z, cells); if (!p) { a.fails++; return false; } a.fails = 0; a.path = p; a.pi = 0; a.goals = cells; a.fin = fin; return true; }
  private toSpot(a: Agent, s: Station, i: number) { const [x, z] = this.spot(s, i); this.go(a, x, z); }
  get moving() { return Math.hypot(this.input.x, this.input.z) > .05; }
  private walk(a: Agent, dt: number) {
    if (a.pi * 2 >= a.path.length && !a.fin) { a.v = 0; return true; } const last = a.pi * 2 >= a.path.length, tx = last ? a.fin![0] : a.path[a.pi * 2], tz = last ? a.fin![1] : a.path[a.pi * 2 + 1], dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), step = a.speed * dt;
    // the last waypoint is the centre of a cell next to the exact spot: skip it once close
    if (!last && a.fin && a.pi * 2 + 2 >= a.path.length && d < .36) { a.pi++; return false; }
    if (d <= step + .02) { if (last) { a.x = tx; a.z = tz; a.fin = null; a.path = []; a.pi = 0; a.v = 0; return true; } a.pi++; if (a.pi * 2 >= a.path.length && !a.fin) { a.path = []; a.pi = 0; a.v = 0; return true; } return false; }
    a.x += dx / d * step; a.z += dz / d * step; a.v = a.speed; this.face(a, Math.atan2(dx, dz), dt * 11); return false;
  }
  private face(a: Agent, yaw: number, k: number) { let d = yaw - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); a.yaw += d * Math.min(1, k); }
  private movePlayer(dt: number) {
    const p = this.player, m = Math.min(1, Math.hypot(this.input.x, this.input.z)); p.speed = this.g.speed; p.cap = this.g.carry;
    if (m > .05) { const s = p.speed * Math.max(.45, m), n = Math.hypot(this.input.x, this.input.z); p.x += this.input.x / n * s * dt; p.z += this.input.z / n * s * dt; p.v += (s - p.v) * Math.min(1, dt * 14); this.face(p, Math.atan2(this.input.x, this.input.z), dt * 14); this.still = 0; } else { p.v *= Math.max(0, 1 - dt * 16); this.still += dt; }
    const R = .36; for (let k = 0; k < 2; k++) for (const s of this.stations) { const cx = Math.max(s.x0, Math.min(p.x, s.x1)), cz = Math.max(s.z0, Math.min(p.z, s.z1)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 1e-4) { p.x = cx + dx / d * R; p.z = cz + dz / d * R; } else { const e = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z]; if (s.z0 < .9) e[2] = 99; if (s.x0 < .9) e[0] = 99; const i = e.indexOf(Math.min(...e)); if (i === 0) p.x = s.x0 - R; else if (i === 1) p.x = s.x1 + R; else if (i === 2) p.z = s.z0 - R; else p.z = s.z1 + R; } }
    p.x = Math.max(.45, Math.min(this.W - .45, p.x)); const gap = Math.abs(p.x - this.def.door) < 1.05; if (p.z > this.D - .45 && gap) { p.x = Math.max(this.def.door - .8, Math.min(this.def.door + .8, p.x)); if (p.z > this.D + .35 && !this.out) { this.out = true; this.ev.push({ e: 'exit' }); } } else if (p.z < this.D - .7) this.out = false; p.z = Math.max(.45, Math.min(this.D + (gap ? .7 : -.45), p.z));
  }

  /* ───── frame ───── */
  update(dt: number) {
    this.t += dt; this.movePlayer(dt); this.handPlayer(dt); this.padPay(dt); this.produce(dt); this.truckStep(dt); this.spawn(dt);
    for (const s of this.stations) if (s.def.kind === 'counter' || s.def.kind === 'checkout') this.serveStep(s, dt);
    for (const a of this.agents) { a.t += dt; if (a.kind === 'staff') this.staff(a, dt); else if (a.kind === 'customer') this.customer(a, dt); else if (a.kind !== 'player') this.vehicle(a, dt); }
    this.separate(); if (this.agents.some(a => a.gone)) this.agents = this.agents.filter(a => !a.gone); this.cashStep(dt); this.events(dt); this.g.background(dt, this.def.id); this.g.s.played += dt;
  }
  private separate() {
    const L = this.agents; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.kind === 'car' || a.kind === 'moto' || a.st === 'eat' || a.st === 'wait') continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.kind === 'car' || b.kind === 'moto' || b.st === 'eat' || b.st === 'wait') continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 > .3 || d2 < 1e-6) continue; const d = Math.sqrt(d2), k = (.55 - d) * .12; const A = a.v > 0 && a.kind !== 'player', B = b.v > 0 && b.kind !== 'player'; /* sidestep: also slides perpendicular so head-on walkers pass each other */ const nx = dx / d, nz = dz / d; if (A) this.nudge(a, -nx * k - nz * k * .6, -nz * k + nx * k * .6); if (B) this.nudge(b, nx * k + nz * k * .6, nz * k - nx * k * .6); } }
  }
  private nudge(a: Agent, x: number, z: number) { if (this.grid.free(a.x + x, a.z + z)) { a.x += x; a.z += z; } }

  /* ───── player hands, wallet and pads ───── */
  private handPlayer(dt: number) {
    const p = this.player; this.tick -= dt; this.fullT -= dt; if (this.still < .1) { this.took = 0; this.binned = false; } if (this.tick > 0) return;
    const near: [number, Station][] = []; for (const s of this.stations) { const d = rectDist(s, p.x, p.z); if (d < .86) near.push([d, s]); } near.sort((a, b) => a[0] - b[0]);
    for (const [, s] of near) {
      for (let i = p.carry.length - 1; i >= 0; i--) if (this.room(s, p.carry[i]) > 0) { this.give(p, s, p.carry[i]); this.ev.push({ e: 'sfx', s: 'drop' }); this.tick = .075; return; }
      if (s.def.kind === 'bin' && p.carry.length && this.still > .9 && p.carry.length > this.took) { this.binned = true; this.binT += .12; const item = p.carry.splice(p.carry.length - 1 - this.took, 1)[0]; this.ev.push({ e: 'fly', item, from: 'a' + p.id, to: `s${s.id}:${item}` }, { e: 'sfx', s: 'trash' }); this.tick = .12; return; }
      const it = this.gives(s); if (it && (s.stock[it] ?? 0) >= 1 && !this.binned) { if (p.carry.length < p.cap) { this.took++; this.take(p, s, it); this.ev.push({ e: 'sfx', s: 'pick' }); this.tick = .075; if (s.def.kind === 'table' && !s.stock[it]) { this.g.stat('cleaned'); this.g.progress('clean'); } return; } if (this.fullT <= 0) { this.fullT = 2.5; this.ev.push({ e: 'full' }); } }
    }
  }
  private cashStep(dt: number) {
    const p = this.player, r = this.g.magnet;
    for (const s of this.stations) if (s.cash > 0) { const [x, z] = this.cashSpot(s), d = s.def.kind === 'table' ? rectDist(s, p.x, p.z) : Math.hypot(p.x - x, p.z - z); if (d < (s.def.kind === 'table' ? r * .65 : r)) { const n = s.cash; s.cash = 0; this.g.collect(n); this.ev.push({ e: 'gain', x, z, n }); } }
  }
  private padPay(dt: number) {
    const p = this.player; this.lastPad = null; for (const pad of this.pads) { if (Math.abs(p.x - pad.x) > 1 || Math.abs(p.z - pad.z) > .95) continue; this.lastPad = pad; if (this.still < .3 || this.g.s.money < 1) break; const before = this.g.s.money, done = this.g.invest(pad.u, Math.max(1, pad.need * dt / 1.1)); pad.paid = this.g.b(this.def.id).paid[pad.u.id] ?? pad.need; if (before !== this.g.s.money || done) this.ev.push({ e: 'pay', pad, n: before - this.g.s.money }); if (done) this.build(pad.u); break; }
  }
  build(u: UnlockDef) {
    let st: Station | null = null; if (u.grow) { this.W = Math.max(this.W, u.grow); this.ev.push({ e: 'grow', w: this.W }); } if (u.add) st = this.add(u.add); this.remap(); if (u.hire) this.hire(u.hire.role, u.hire.at); this.refreshPads(); this.ev.push({ e: 'built', st, u });
    for (const a of this.agents) if (a.kind !== 'car' && a.kind !== 'moto' && a.kind !== 'player' && !a.path.length && !a.seat && st && rectDist(st, a.x, a.z) < .05) { const c = this.grid.nearest(a.x, a.z); if (c >= 0) { a.x = this.grid.x(c); a.z = this.grid.z(c); } }
  }

  /* ───── production ───── */
  private produce(dt: number) {
    for (const s of this.stations) {
      const m = s.make; s.jolt = Math.max(0, s.jolt - dt); if (!m || m.truck) continue; const out = m.out, have = out ? s.stock[out] ?? 0 : 0;
      if (!s.busy) { let ok = !out || have < this.cap(s, out); if (ok && m.in) for (const k in m.in) if ((s.stock[k] ?? 0) < m.in[k]) ok = false; if (ok) { if (m.in) for (const k in m.in) s.stock[k] -= m.in[k]; s.busy = true; s.prog = 0; s.dry = 0; } else if (m.regen && out && have < this.cap(s, out) * .6 && (s.dry += dt) > m.regen) { s.dry = 0; s.stock[out] = have + 1; } continue; }
      const sp = (1 + (this.lvl(s) - 1) * .16) * (s.cook && s.cook.v === 0 && s.cook.st === 'post' ? 1.6 : 1); s.prog += dt * sp / m.time;
      if (s.prog >= 1) { s.busy = false; s.prog = 0; s.jolt = .35; if (out) s.stock[out] = have + (m.n ?? 1); if (m.aroma) { this.aroma = 9; this.ev.push({ e: 'batch', st: s }); } else this.ev.push({ e: 'sfx', s: 'made', x: s.x, z: s.z }); }
    }
  }
  private truckStep(dt: number) {
    const k = this.def.truck; if (!k) return; const T = this.truck, P = this.stations.filter(s => s.make?.truck); T.t -= dt;
    if (T.phase === 0 && T.t <= 0) { if (P.some(s => (s.stock[s.make!.out!] ?? 0) < this.cap(s, s.make!.out!) * .7)) { T.phase = 1; T.x = -26; this.ev.push({ e: 'truck' }); } else T.t = 2; }
    else if (T.phase === 1) { T.x += Math.max(1.2, Math.min(11, (k.x - T.x) * 2)) * dt; if (T.x >= k.x - .05) { T.phase = 2; T.t = .5; } }
    else if (T.phase === 2) { if (T.t <= 0) { const s = P.filter(s => s.stock[s.make!.out!] < this.cap(s, s.make!.out!)).sort((a, b) => a.stock[a.make!.out!] - b.stock[b.make!.out!])[0]; if (s) { const it = s.make!.out!; s.stock[it]++; this.ev.push({ e: 'fly', item: it, from: 'truck', to: `s${s.id}:${it}` }); T.t = .05; } else { T.phase = 3; } } }
    else if (T.phase === 3) { T.x += (4 + (T.x - k.x) * 1.2) * dt; if (T.x > this.W + 24) { T.phase = 0; T.t = k.every / (1 + this.g.team('tspeed', this.def.id) * .06); T.x = -30; } }
  }

  /* ───── customers ───── */
  private qty() { const p = this.g.b(this.def.id).done.length / this.def.unlocks.length; return 1 + Math.floor(this.rnd() * (1 + p * 2.4)); }
  private choose(av: string[], n: number) { const out: string[] = [], pool = [...av]; if (this.hot && pool.includes(this.hot) && this.rnd() < .5) { out.push(this.hot); pool.splice(pool.indexOf(this.hot), 1); } while (out.length < n && pool.length) out.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]); return out.slice(0, n); }
  get demand() { const n = this.g.b(this.def.id).done.length; return (1 + n * .05) * (1 + this.g.team('market', this.def.id) * .09) * (this.rush > 0 ? 2 : 1) * (this.aroma > 0 ? 1.35 : 1); }
  private spawn(dt: number) {
    this.aroma -= dt; this.spawnT -= dt * this.demand; this.carT -= dt * (1 + this.g.team('market', this.def.id) * .09) * (this.rush > 0 ? 1.6 : 1); const made = this.made();
    if (this.carT <= 0) { this.carT = 6.5; const w = this.stations.find(s => s.def.vehicle); if (w && w.queue.length < (w.def.vehicle === 'car' ? 4 : 5)) { const av = w.def.holds!.filter(i => made.has(i)); if (av.length) { const a = this.agent(w.def.vehicle!, -24, this.D + 3.1); a.speed = 7; a.st = 'queue'; a.q = w; for (const i of this.choose(av, 1 + Math.floor(this.rnd() * 2))) a.want[i] = 1 + this.qty(); a.list = Object.keys(a.want); w.queue.push(a); } } }
    if (this.spawnT > 0) return; this.spawnT = this.opening-- > 0 ? 1.4 : this.def.spawn * (.75 + this.rnd() * .5); if (this.agents.reduce((n, a) => n + (a.kind === 'customer' ? 1 : 0), 0) >= MAX_PEOPLE) return;
    const side = this.rnd() < .5 ? -7.5 : Math.min(32, this.W + 7.5), born = () => { const a = this.agent('customer', side, this.D + .9 + this.rnd() * .9); a.speed = 2.3 + this.rnd() * .5; if (this.vipT <= 0) { this.vipT = 130 / (1 + this.g.perk('p_vip') * .2); a.vip = true; this.ev.push({ e: 'vip' }); } return a; };
    if (this.def.mode === 'counter') {
      const c = this.stations.filter(s => s.def.kind === 'counter' && !s.def.vehicle).sort((a, b) => a.queue.length - b.queue.length || this.rnd() - .5)[0]; if (!c || c.queue.length >= 6) return; const av = c.def.holds!.filter(i => made.has(i)); if (!av.length) return;
      const a = born(); a.st = 'queue'; a.q = c; for (const i of this.choose(av, 1 + Math.floor(this.rnd() * Math.min(2.6, av.length)))) a.want[i] = this.qty() + (a.vip ? 2 : 0); a.list = Object.keys(a.want); c.queue.push(a); this.toSpot(a, c, c.queue.length - 1);
    } else if (this.def.mode === 'shelf') {
      const sh = this.stations.filter(s => s.def.kind === 'shelf'), av = [...new Set(sh.flatMap(s => s.def.holds!))].filter(i => made.has(i) && (sh.some(s => s.stock[i] > 0) || this.agents.filter(a => a.st === 'shop' && a.ux === i).length < 3)); if (!av.length || this.agents.filter(a => a.st === 'shop').length > 4 + sh.length * 2) return; if (this.stations.filter(s => s.def.kind === 'checkout').every(s => s.queue.length >= 7)) return;
      const a = born(); a.st = 'shop'; for (const i of this.choose(av, 1 + Math.floor(this.rnd() * Math.min(3.4, av.length)))) a.want[i] = this.qty() + (a.vip ? 2 : 0); a.list = Object.keys(a.want); this.nextShelf(a);
    } else {
      const seat = this.freeSeat(); if (!seat) { this.spawnT = .8; return; } const av = [...made].filter(i => !ITEMS[i].raw); const a = born(); a.st = 'toSeat'; a.seat = seat; seat.who = a; if (seat.st.def.setup) seat.st.stock[seat.st.def.setup.item]--; for (const i of this.choose(av, 1 + (this.rnd() < .45 ? 1 : 0))) a.want[i] = 1; if (a.vip) for (const i in a.want) a.want[i]++; a.list = Object.keys(a.want); this.toSeat(a);
    }
  }
  private freeSeat() { const S: Seat[] = []; for (const s of this.stations) if (s.def.kind === 'table' && !(s.stock[this.def.dirty ?? ''] > 0) && s.cash < 1e12 && (!s.def.setup || s.stock[s.def.setup.item] > 0)) for (const q of s.seats) if (!q.who) S.push(q); return S.length ? S[Math.floor(this.rnd() * S.length)] : null; }
  private toSeat(a: Agent) { const q = a.seat!, s = q.st, dx = q.x - s.x, dz = q.z - s.z, d = Math.hypot(dx, dz); const c = this.grid.nearest(s.x + dx / d * 1.9, s.z + dz / d * 1.9, 10); if (c < 0 || !this.goCells(a, [c], [q.x, q.z])) this.leave(a); }
  private nextShelf(a: Agent) {
    const waiting = (s: Station) => this.agents.reduce((n, o) => n + (o !== a && o.st === 'shop' && o.shelf === s ? 1 : 0), 0);
    for (const i of a.list) if ((a.want[i] ?? 0) > 0) { const S = this.stations.filter(s => s.def.kind === 'shelf' && s.def.holds!.includes(i)).sort((x, y) => (y.stock[i] ?? 0) - (x.stock[i] ?? 0) + (waiting(x) - waiting(y)) * 2 + (this.rnd() - .5) * 4), s = S[0]; if (!s) { a.want[i] = 0; continue; } const C = this.ring(s, .95, 1); if (!C.length) { a.want[i] = 0; continue; } let c = C[0]; for (let k = 0; k < 6; k++) { c = C[Math.floor(this.rnd() * C.length)]; const x = this.grid.x(c), z = this.grid.z(c); if (!this.agents.some(o => o !== a && o.kind === 'customer' && Math.hypot(o.x - x, o.z - z) < .6)) break; } a.shelf = s; a.ux = i; a.wait = 0; if (this.goCells(a, [c])) return; a.want[i] = 0; }
    a.shelf = null; if (!a.carry.length) return this.leave(a, 'sad'); const K = this.stations.filter(s => s.def.kind === 'checkout').sort((x, y) => x.queue.length + (x.def.auto ? .5 : 0) - y.queue.length - (y.def.auto ? .5 : 0)); a.q = K[0]; a.st = 'queue'; a.wait = 0; K[0].queue.push(a); this.toSpot(a, K[0], K[0].queue.length - 1);
  }
  /** Somebody comfortable in the shade may order one more thing. */
  private again(a: Agent) { if (a.rounds > 1 || this.rnd() > (this.def.again ?? 0)) return false; const i = this.choose([...this.made()].filter(i => !ITEMS[i].raw), 1)[0]; if (!i) return false; a.rounds++; a.want = { [i]: 1 }; a.list = [i]; a.st = 'wait'; a.wait = 0; a.anim = 'sit'; return true; }
  private leave(a: Agent, mood?: string) { if (a.seat) { const s = a.seat.st; if (a.seat.who === a) { a.seat.who = null; if (!this.ready(s)) this.ev.push({ e: 'setup', st: s, on: false }); } a.seat = null; } if (a.q) { const i = a.q.queue.indexOf(a); if (i >= 0) { a.q.queue.splice(i, 1); const q = a.q; if (!q.def.vehicle) q.queue.forEach((b, k) => k >= i && this.toSpot(b, q, k)); } a.q = null; } a.st = 'leave'; a.t = 0; a.anim = 'walk'; if (mood) this.ev.push({ e: 'emote', id: a.id, k: mood }); if (a.kind === 'customer') this.go(a, this.rnd() < .5 ? -8 : Math.min(32, this.W + 8), this.D + .9 + this.rnd() * .9); }
  private customer(a: Agent, dt: number) {
    const done = this.walk(a, dt); a.anim = a.v > 0 ? 'walk' : 'idle';
    switch (a.st) {
      case 'queue': a.wait += dt; if (done && a.q) { const [x, z] = a.q.queue[0] === a ? [a.q.x, a.q.z] : this.spot(a.q, Math.max(0, a.q.queue.indexOf(a) - 1)); this.face(a, Math.atan2(x - a.x, z - a.z), dt * 8); } break;
      case 'shop': if (!done || !a.shelf) break; { const s = a.shelf, i = a.ux!; this.face(a, Math.atan2(s.x - a.x, s.z - a.z), dt * 8); a.wait += dt; a.hold -= dt; if (a.want[i] > 0 && (s.stock[i] ?? 0) > 0 && a.hold <= 0) { this.take(a, s, i); a.bill += 0; a.want[i]--; a.hold = .28; a.wait = 0; } if (a.want[i] <= 0) this.nextShelf(a); else if (a.wait > 22) { a.want[i] = 0; this.ev.push({ e: 'emote', id: a.id, k: 'miss' }); this.nextShelf(a); } } break;
      case 'toSeat': if (done) { a.yaw = a.seat!.yaw; a.t = 0; a.wait = 0; if (this.def.mode === 'table') { a.st = 'wait'; a.anim = 'sit'; } else { a.st = 'eat'; a.anim = 'eat'; a.seat!.food = a.carry.splice(0); } } break;
      case 'wait': a.anim = 'sit'; a.yaw = a.seat!.yaw; a.wait += dt; break;
      case 'eat': a.anim = 'eat'; a.yaw = a.seat!.yaw; if (a.t > 6.5) { const q = a.seat!, s = q.st, d = this.def.dirty!; if (this.def.mode === 'table') { a.ate.push(...q.food); if (this.again(a)) { s.stock[d] = (s.stock[d] ?? 0) + q.food.length; q.food = []; break; } this.pay(a, s, a.ate, s.def.setup?.item); } else { const tip = a.bill * (.18 + this.g.team('charm', this.def.id) * .06); this.income(s, tip, true); } s.stock[d] = (s.stock[d] ?? 0) + (this.def.mode === 'table' ? q.food.length : 1); q.food = []; this.leave(a, 'love'); } break;
      case 'leave': if (done) { if (a.t < 1 && a.fails) this.leave(a); else a.gone = true; if (a.fails > 4) a.gone = true; } break;
    }
  }
  private vehicle(a: Agent, dt: number) {
    a.yaw = Math.PI / 2; if (a.st === 'leave') { a.v = Math.min(9, a.v + dt * 7); a.x += a.v * dt; if (a.x > this.W + 22) a.gone = true; return; } const q = a.q!, i = q.queue.indexOf(a), [x] = this.spot(q, i), d = x - a.x; a.v = d > .04 ? Math.min(a.speed, d * 2.4 + .3) : 0; a.x = Math.min(x, a.x + a.v * dt); if (i === 0 && a.v === 0) a.wait += dt;
  }
  private serveStep(s: Station, dt: number) {
    const p = this.player, [wx, wz] = this.workSpot(s), byPlayer = Math.hypot(p.x - wx, p.z - wz) < 1.25, byStaff = !!s.cashier && s.cashier.v === 0 && Math.hypot(s.cashier.x - wx, s.cashier.z - wz) < .4; s.attended = !!s.def.auto || byPlayer || byStaff;
    const a = s.queue[0]; if (!a || (!s.attended && !(s.def.kind === 'counter' && a.bill === 0 && a.list.every(i => !(a.want[i] > 0))))) return; /* an order already handed over finishes by itself */ if (a.v > 0 || a.path.length || a.fin) return; s.serve -= dt * (byPlayer ? 1.25 : 1) * (byStaff || s.def.auto ? 1 + this.g.team('tspeed', this.def.id) * .1 : 1); if (s.serve > 0) return;
    if (s.def.kind === 'checkout') { if (a.hold < a.carry.length) { if (a.hold < 0) a.hold = 0; a.hold++; s.serve = s.def.auto ? .5 : .3; s.jolt = .15; this.ev.push({ e: 'sfx', s: 'beep', x: s.x, z: s.z }); return; } this.pay(a, s, a.carry); a.carry = []; a.bag = true; this.dismiss(a, s); return; }
    for (const i of a.list) if (a.want[i] > 0 && (s.stock[i] ?? 0) > 0) { this.take(a, s, i); a.want[i]--; s.serve = .26; if (!a.list.some(k => a.want[k] > 0)) s.serve = .3; return; }
    if (a.list.some(i => a.want[i] > 0)) return;
    const items = a.carry; this.pay(a, s, items); if (s.def.vehicle) { a.carry = []; this.g.stat('delivered'); return this.dismiss(a, s); }
    const seat = this.rnd() < .85 ? this.freeSeat() : null; if (seat) { s.queue.shift(); a.q = null; s.queue.forEach((b, k) => this.toSpot(b, s, k)); a.seat = seat; seat.who = a; a.st = 'toSeat'; this.toSeat(a); } else { a.carry = []; a.bag = true; this.dismiss(a, s); } s.serve = .35;
  }
  private dismiss(a: Agent, s: Station) { s.serve = .35; this.leave(a, a.wait < 25 ? 'love' : a.wait < 50 ? 'ok' : undefined); }
  private pay(a: Agent, s: Station, items: string[], rent?: string) {
    let sum = 0; for (const i of items) { sum += this.g.price(this.def, i) * (i === this.hot ? 1.5 : 1); this.g.stat('sold'); this.g.progress('sell', 1, i); } let hire = rent ? this.g.price(this.def, rent) : 0; if (a.vip) { sum *= 3; hire *= 3; this.g.stat('vip'); this.g.s.stars++; } a.bill = sum + hire;
    const L = this.g.s.ledger; L.gross += sum; L.cogs += sum * COGS; const mood = Math.max(0, 1 - a.wait / 45), tip = sum * mood * (.1 + this.g.team('charm', this.def.id) * .06); this.income(s, sum * (1 - COGS) + hire); L.rent += hire; this.income(s, tip, true); this.served++; const b = this.g.b(this.def.id); b.served++; this.g.stat('served'); this.g.progress('serve'); this.g.xp(a.vip ? 4 : 1); this.ev.push({ e: 'sale', st: s, n: sum + hire + tip, x: a.x, z: a.z, vip: a.vip });
  }
  private income(s: Station, n: number, tip = false) { s.cash += n; this.recent[0] += n; if (tip) { this.g.s.ledger.tips += n; this.g.stat('tips', n); } }

  /* ───── staff ───── */
  private staff(a: Agent, dt: number) {
    a.speed = this.g.teamSpeed(this.def.id) * (a.role === 'runner' ? 1.08 : 1); a.cap = this.g.teamCarry(this.def.id); const done = this.walk(a, dt); a.anim = a.v > 0 ? 'walk' : 'idle'; if (a.role === 'manager') return this.manager(a, dt, done);
    if (a.at) { const [x, z] = this.post(a.role!, a.at); if (done) { if (Math.hypot(a.x - x, a.z - z) > .3) this.go(a, x, z); this.face(a, a.at.rot * Math.PI / 2 + (a.role === 'cook' ? Math.PI : 0), dt * 8); const on = a.role === 'cook' ? a.at.busy : a.at.queue.length > 0; if (on) a.anim = 'work'; } return; }
    a.hold -= dt; if (!a.job) { if (a.hold > 0) return; a.hold = .25; this.findJob(a); if (!a.job && done && a.t > 4 && !a.carry.length) { a.t = 0; if (this.rnd() < .5) this.go(a, 2 + this.rnd() * (this.W - 4), 3.1 + this.rnd() * .5, false); } return; }
    const j = a.job; j.t += dt; if (j.t > 25) return this.drop(a); if (!done) return; const s = j.phase === 'get' ? j.src! : j.dst; this.face(a, Math.atan2(s.x - a.x, s.z - a.z), dt * 9); if (rectDist(s, a.x, a.z) > 1.25) { if (!this.goCells(a, s.access)) this.drop(a); return; }
    if (a.hold > 0) return; a.hold = .13;
    if (j.phase === 'get') {
      if (j.n > 0 && a.carry.length < a.cap && (s.stock[j.item] ?? 0) >= 1) { this.take(a, s, j.item); s.out--; j.n--; if (j.n > 0 && a.carry.length < a.cap) return; }
      else if (j.n > 0 && a.carry.length && a.carry.length < a.cap && s.busy && j.t < 6 && s.def.kind !== 'table' && s.make!.time < 3) return;
      s.out = Math.max(0, s.out - j.n); j.n = 0; if (!a.carry.length) return this.drop(a);
      if (s.def.kind === 'table' && a.carry.length < a.cap) { const k = this.stations.filter(o => o.def.kind === 'table' && (o.stock[j.item] ?? 0) - o.out > 0).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0]; if (k) { j.src = k; j.n = Math.min(a.cap - a.carry.length, k.stock[j.item] - k.out); k.out += j.n; this.goCells(a, k.access); return; } }
      j.phase = 'put'; if (!this.goCells(a, j.dst.access)) this.drop(a); return;
    }
    if (a.carry.includes(j.item) && this.room(s, j.item) > 0) { this.give(a, s, j.item); return; } this.release(a); a.job = null; a.hold = 0;
  }
  /** The manager goes round the piles of cash and banks them. */
  private manager(a: Agent, dt: number, done: boolean) {
    a.speed *= 1.25; a.hold -= dt; for (const s of this.stations) if (s.cash > 0) { const [x, z] = this.cashSpot(s), near = s.def.kind === 'table' ? rectDist(s, a.x, a.z) : Math.hypot(a.x - x, a.z - z); s.held = (s.held ?? 0) + dt; if (near < 1.3 || s.held > 14) { const n = s.cash; s.cash = 0; s.held = 0; this.g.collect(n); a.t = 0; this.ev.push({ e: 'gain', x, z, n }, { e: 'bank', n }); } }
    if (!done || a.hold > 0) return; a.hold = .5; const go = this.stations.filter(s => s.cash > 0).sort((p, q) => q.cash - p.cash)[0]; if (go) { const [x, z] = this.cashSpot(go); if (!this.go(a, x, z, false)) go.held = 99; return; }
    const d = this.byId.get('desk'); if (d) { const [x, z] = local(d, .15, -d.d / 2 - .2); if (Math.hypot(a.x - x, a.z - z) > .5) { if (a.t > 2) this.go(a, x, z); } else { this.face(a, d.rot * Math.PI / 2, 1); a.anim = 'work'; } } else if (a.t > 6) { a.t = 0; this.go(a, 2 + this.rnd() * (this.W - 4), this.D - 2.4, false); }
  }
  private release(a: Agent) { const j = a.job; if (!j) return; if (j.src && j.phase === 'get') j.src.out = Math.max(0, j.src.out - j.n); j.dst.inc[j.item] = Math.max(0, (j.dst.inc[j.item] ?? 0) - a.cap); this.recount(); }
  private drop(a: Agent) { this.release(a); a.job = null; a.hold = .4; a.path = []; a.fin = null; }
  /** Reservations are recomputed from live jobs, so they can never leak. */
  private recount() { for (const s of this.stations) { s.inc = {}; s.out = 0; } for (const a of this.agents) if (a.job) { const j = a.job, n = a.carry.filter(c => c === j.item).length + (j.phase === 'get' ? j.n : 0); j.dst.inc[j.item] = (j.dst.inc[j.item] ?? 0) + n; if (j.phase === 'get' && j.src) j.src.out += j.n; } }
  private findJob(a: Agent) {
    for (const o of this.agents) if (o === a) o.job = null; this.recount(); const w = ROLE_W[a.role!] ?? ROLE_W.runner, made = this.made(), dist = (x: number, z: number, s: Station) => Math.hypot(s.x - x, s.z - z);
    type N = [Station, string, number, number]; const needs: N[] = [], dirty = this.def.dirty;
    for (const s of this.stations) {
      const m = s.make; if (m?.in) { const full = m.out && (s.stock[m.out] ?? 0) >= this.cap(s, m.out); for (const i in m.in) { if (i === dirty) continue; const n = this.cap(s, i) - (s.stock[i] ?? 0) - (s.inc[i] ?? 0); if (n > 0) needs.push([s, i, n, (full ? .25 : (s.stock[i] ?? 0) < m.in[i] ? 1.9 : .8) * w.stock]); } }
      if (s.def.holds) for (const i of s.def.holds) if (made.has(i)) { const have = s.stock[i] ?? 0, n = this.cap(s, i) - have - (s.inc[i] ?? 0); if (n > 0) needs.push([s, i, n, (.9 + 1.6 * (1 - have / this.cap(s, i)) + (have === 0 ? .8 : 0)) * w.stock]); }
      if (s.def.kind === 'table' && this.def.mode === 'table') { const c: Record<string, number> = {}; for (const q of s.seats) if (q.who?.st === 'wait') for (const i in q.who.want) c[i] = (c[i] ?? 0) + q.who.want[i]; for (const i in c) { const n = c[i] - (s.inc[i] ?? 0); if (n > 0) needs.push([s, i, n, 3 * w.order]); } const k = s.def.setup?.item; if (k && !this.ready(s) && !(s.inc[k] > 0)) needs.push([s, k, 1, w.setup]); }
    }
    const D = dirty ? this.stations.filter(s => s.def.kind === 'bin' || s.make?.in && dirty in s.make.in).filter(s => !(this.stations.some(o => o.make?.in && dirty in o.make.in) && s.def.kind === 'bin')) : [];
    if (a.carry.length) { // leftovers first
      let best: N | null = null, bs = 0; for (const n of needs) if (a.carry.includes(n[1])) { const sc = n[3] / (1 + dist(a.x, a.z, n[0]) * .08); if (sc > bs) { bs = sc; best = n; } } if (!best && dirty && a.carry.includes(dirty) && D.length) { const s = D.sort((p, q) => dist(a.x, a.z, p) - dist(a.x, a.z, q)).find(s => this.room(s, dirty) > 0); if (s) best = [s, dirty, 9, 1]; }
      if (best) { a.fails = 0; a.job = { src: null, dst: best[0], item: best[1], n: 0, phase: 'put', t: 0 }; best[0].inc[best[1]] = (best[0].inc[best[1]] ?? 0) + a.carry.length; if (!this.goCells(a, best[0].access)) this.drop(a); } else if (++a.fails > 20) { a.fails = 0; a.carry = []; this.ev.push({ e: 'poof', x: a.x, z: a.z }); } return;
    }
    let best: Job | null = null, bs = .02; for (const [s, i, n, pr] of needs) for (const o of this.stations) { if (o.make?.out !== i) continue; const av = (o.stock[i] ?? 0) - o.out; if (av < 1) continue; const total = s.def.kind === 'table' ? needs.reduce((t, x) => t + (x[1] === i && x[0].def.kind === 'table' ? x[2] : 0), 0) : n, k = Math.min(total, av, a.cap), sc = pr * (.4 + .6 * k / a.cap) / (1 + (dist(a.x, a.z, o) + dist(o.x, o.z, s)) * .045); if (sc > bs) { bs = sc; best = { src: o, dst: s, item: i, n: k, phase: 'get', t: 0 }; } }
    if (dirty && D.length) for (const o of this.stations) if (o.def.kind === 'table') { const av = (o.stock[dirty] ?? 0) - o.out; if (av < 1) continue; const s = [...D].sort((p, q) => dist(o.x, o.z, p) - dist(o.x, o.z, q)).find(s => this.room(s, dirty) > 0); if (!s) continue; const sc = 2 * w.dirty / (1 + dist(a.x, a.z, o) * .05); if (sc > bs) { bs = sc; best = { src: o, dst: s, item: dirty, n: Math.min(av, a.cap), phase: 'get', t: 0 }; } }
    if (!best) return; a.job = best; best.src!.out += best.n; best.dst.inc[best.item] = (best.dst.inc[best.item] ?? 0) + best.n; if (!this.goCells(a, best.src!.access)) this.drop(a);
  }

  /* ───── events, economy clock, persistence ───── */
  private events(dt: number) {
    const b = this.g.b(this.def.id), n = b.done.length; if (this.rush > 0) { this.rush -= dt; if (this.rush <= 0) this.ev.push({ e: 'rush', on: false }); } else if (n >= 4 && (this.rushT -= dt) <= 0) { this.rushT = 190; this.rush = 30; this.ev.push({ e: 'rush', on: true }); }
    if (n >= 3 && (this.hotT -= dt) <= 0) { this.hotT = 150; const L = this.g.sellable(this.def.id).filter(i => i !== this.hot); if (L.length) { this.hot = L[Math.floor(this.rnd() * L.length)]; this.ev.push({ e: 'hot', item: this.hot }); } }
    if (n >= 4) this.vipT -= dt;
    if ((this.wageT -= dt) <= 0) { this.wageT = 60; const staff = this.agents.filter(a => a.kind === 'staff').length, w = Math.min(this.g.s.money * .05, staff * .9 * this.def.scale); this.g.s.money -= w; this.g.s.ledger.wages += w; }
    if ((this.bucketT += dt) >= 10) { this.bucketT = 0; this.recent.unshift(0); this.recent.pop(); } if (this.t > 30) { const span = Math.min(this.t, 110 + this.bucketT), m = this.recent.reduce((a, c) => a + c, 0) / span * 60; b.rate += (m - b.rate) * Math.min(1, dt * (m > b.rate ? .06 : .006)); }
  }
  persist() { const b = this.g.b(this.def.id); b.stock = {}; b.cash = {}; for (const s of this.stations) { const v: Record<string, number> = {}; for (const k in s.stock) if (s.stock[k] > 0) v[k] = s.stock[k]; if (Object.keys(v).length) b.stock[s.id] = v; if (s.cash > 0) b.cash[s.id] = s.cash; } }
}
