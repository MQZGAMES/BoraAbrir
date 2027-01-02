import { AVES, EDGE, FRONTS, FUN, LOTS, Lot, PLACES, PLOTS, POSTS, ROAD, ROUTES, SEA, SOLIDS, WALK, BOUTIQUE, outside } from '../data/city';
import { ACTS, type Act } from './act';
import type { Deed, HomeEv } from './homesim';
import type { Anim } from './sim';
import type { Game } from './game';

export interface Walker { id: number; look: number; x: number; z: number; yaw: number; v: number; speed: number; /** grid position on the pavement lines */ i: number; j: number; tx: number; tz: number; side: number; /** seconds hidden inside a shop */ away: number; visit: string; pause: number; /** road being crossed: 0 an avenue, 1 a street, -1 none */ cross: -1 | 0 | 1; pi: number; pj: number; }
export interface Car { id: number; kind: number; route: number; s: number; x: number; z: number; yaw: number; v: number; max: number; stuck: number; rude: number; honk: number; nudge: number; }
export type CityEv = { e: 'enter'; id: string } | { e: 'till'; id: string; n: number; x: number; z: number } | { e: 'honk'; x: number; z: number } | { e: 'step' } | { e: 'bump' } | Extract<HomeEv, { e: 'deed' | 'done' | 'up' }>;
interface Pose { k: string; use: Deed['use']; act: Act; t: number; done: boolean; back: [number, number]; }
const SWING: Act = { label: 'Balançar', icon: 'star', anim: 'sit', rest: true, sfx: 'soft' };
interface Route { pts: Float32Array; len: number; stops: { s: number; axis: 0 | 1 }[]; }
const STEP = .5, CYCLE = 20, CAR = { l: 1.95, w: .95 };

/** Turns the corners of a path into arcs and samples it at equal steps: x, z, yaw. */
function route(way: [number, number][]): Route {
  const P: [number, number][] = [way[0]]; for (let i = 1; i < way.length - 1; i++) { const [a, b, c] = [way[i - 1], way[i], way[i + 1]], r = 2.4, u = Math.hypot(b[0] - a[0], b[1] - a[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), p = [b[0] - (b[0] - a[0]) / u * r, b[1] - (b[1] - a[1]) / u * r], q = [b[0] + (c[0] - b[0]) / v * r, b[1] + (c[1] - b[1]) / v * r]; for (let k = 0; k <= 8; k++) { const t = k / 8, o = 1 - t; P.push([o * o * p[0] + 2 * o * t * b[0] + t * t * q[0], o * o * p[1] + 2 * o * t * b[1] + t * t * q[1]]); } } P.push(way[way.length - 1]);
  const out: number[] = []; let left = 0, len = 0; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], d = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az); let t = left; while (t <= d) { out.push(ax + (bx - ax) * t / d, az + (bz - az) * t / d, yaw); t += STEP; } left = t - d; len += d; }
  const pts = new Float32Array(out), stops: Route['stops'] = [], n = pts.length / 3, before = ROAD.half + 2.1 + CAR.l; for (const ax of AVES) for (const f of FRONTS) { const cz = f + (ROAD.from + ROAD.to) / 2; for (let i = 0; i < n; i++) { const dx = pts[i * 3] - ax, dz = pts[i * 3 + 1] - cz, y = pts[i * 3 + 2], along = Math.abs(Math.sin(y)) > .7; if (along ? Math.abs(dz) < ROAD.half && Math.abs(dx) < before : Math.abs(dx) < ROAD.half && Math.abs(dz) < before) { stops.push({ s: i * STEP, axis: along ? 0 : 1 }); break; } } }
  return { pts, len: n * STEP, stops };
}
const PATHS = ROUTES.map(route);

/** The town outside the shops. Headless, like the shop simulation. */
export class CitySim {
  input = { x: 0, z: 0 }; t = 0; ev: CityEv[] = []; player: { x: number; z: number; y: number; yaw: number; v: number; speed: number; anim: Anim } = { x: 0, z: 0, y: 0, yaw: 0, v: 0, speed: 6, anim: 'idle' }; pose: Pose | null = null; /** in the sea */ swim = false; /** closed parasols */ shut = new Set<string>(); private fun = new Map<string, number>(); walkers: Walker[] = []; cars: Car[] = []; /** place the player is standing next to */ near: Lot | null = null; private armed = false; private nid = 1; private bumped = 0;
  constructor(public g: Game, from = g.s.cur, private rnd: () => number = Math.random) {
    const o = outside(from); this.player.x = o.x; this.player.z = o.z; this.player.yaw = 0; this.near = this.closest();
    for (let i = 0; i < ROUTES.length * 2; i++) { let c = this.car(i % ROUTES.length, this.rnd()); for (let n = 0; n < 40 && this.cars.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 6.5); n++) c = this.car(i % ROUTES.length, this.rnd()); this.cars.push(c); } this.populate();
  }
  /** More businesses, more people in the streets. */
  get crowd() { return 26 + 6 * LOTS.filter(l => this.isOpen(l.id)).length; }
  isOpen(id: string) { return id === BOUTIQUE || !!this.g.s.biz[id]?.open; }
  private populate() { while (this.walkers.length < this.crowd) { const i = this.int(WALK.x.length), j = this.int(WALK.z.length), w: Walker = { id: this.nid++, look: this.int(1e6), x: WALK.x[i], z: WALK.z[j], yaw: 0, v: 0, speed: 1.35 + this.rnd() * .75, i, j, tx: 0, tz: 0, side: (this.rnd() - .5) * 1, away: 0, visit: '', pause: 0, cross: -1, pi: -1, pj: -1 }; this.next(w); const k = this.rnd(); if (w.cross < 0) { w.x += (w.tx - w.x) * k; w.z += (w.tz - w.z) * k; } this.walkers.push(w); } }
  private int(n: number) { return Math.floor(this.rnd() * n); }
  private car(route: number, k: number): Car { const c: Car = { id: this.nid++, kind: this.int(5), route, s: k * (PATHS[route].len - 2), x: 0, z: 0, yaw: 0, v: 4, max: 5.2 + this.rnd() * 1.8, stuck: 0, rude: 0, honk: 0, nudge: 0 }; this.place(c); return c; }
  private place(c: Car) { const { pts } = PATHS[c.route], k = Math.max(0, Math.min(pts.length / 3 - 1.001, c.s / STEP)), i = Math.floor(k), f = k - i, a = i * 3; c.x = pts[a] + (pts[a + 3] - pts[a]) * f; c.z = pts[a + 1] + (pts[a + 4] - pts[a + 1]) * f; let d = pts[a + 5] - pts[a + 2]; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; c.yaw = pts[a + 2] + d * f; }
  /** the axis that had the green light last */
  get was(): 0 | 1 { return this.t % CYCLE < 10 ? 0 : 1; }
  /** 0: streets move, 1: avenues move, -1: everybody waits. */
  get green(): -1 | 0 | 1 { const t = this.t % CYCLE; return t < 8 ? 0 : t < 10 ? -1 : t < 18 ? 1 : -1; }
  /** Seconds since the lights last changed. */
  private get since() { const t = this.t % CYCLE; return t < 10 ? t : t - 10; }

  update(dt: number) {
    this.t += dt; if (this.pose) this.stay(dt); else if (this.swim) this.float(dt); else this.move(dt); for (const c of this.cars) this.drive(c, dt); for (const w of this.walkers) this.walk(w, dt); this.places(); this.g.background(dt); this.g.s.played += dt;
  }
  /* ───── player ───── */
  private move(dt: number) {
    const p = this.player, m = Math.min(1, Math.hypot(this.input.x, this.input.z)), R = .38; p.speed = 6.4 * (1 + this.g.own('speed') * .05); this.bumped -= dt;
    if (m > .05) { const s = p.speed * Math.max(.4, m), n = Math.hypot(this.input.x, this.input.z), x = p.x, z = p.z; p.x += this.input.x / n * s * dt; p.z += this.input.z / n * s * dt; p.v += (s - p.v) * Math.min(1, dt * 12); let d = Math.atan2(this.input.x, this.input.z) - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * Math.min(1, dt * 13); this.solve(R); this.g.stat('walked', Math.hypot(p.x - x, p.z - z)); } else { p.v *= Math.max(0, 1 - dt * 14); this.solve(R); }
  }
  /* ───── benches, parasols, swings and the sea ───── */
  private stay(dt: number) {
    const q = this.pose!, p = this.player; q.t += dt; p.v = 0; if (!q.done && q.t > (q.act.dur ?? 5) && (q.act.rest || q.act.dur)) { q.done = true; this.relax(q.use, q.act.say ?? 'Que descanso', p.y + 1.7); if (q.act.dur) return this.rise(); } if (Math.hypot(this.input.x, this.input.z) > .25 && q.t > .35) this.rise();
  }
  private float(dt: number) {
    const p = this.player, n = Math.hypot(this.input.x, this.input.z), m = Math.min(1, n); p.anim = 'swim'; p.y = -.62; if (m > .05) { const s = 2.3 * Math.max(.4, m); p.x += this.input.x / n * s * dt; p.z += this.input.z / n * s * dt; p.v += (s - p.v) * Math.min(1, dt * 8); let d = Math.atan2(this.input.x, this.input.z) - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * Math.min(1, dt * 9); } else p.v *= Math.max(0, 1 - dt * 6);
    p.x = Math.max(EDGE.x0, Math.min(EDGE.x1, p.x)); p.z = Math.min(SEA + 7, p.z); if (p.z < SEA + .35) this.rise();
  }
  /** What can be used right here, best first. */
  deeds(): Deed[] {
    const p = this.player; if (this.swim) return [{ k: 'sea', use: 'up', label: 'Sair do mar', icon: 'up', x: p.x, z: p.z, y: 1 }]; const L: (Deed & { d: number })[] = [], R = this.pose ? 2.6 : 1.5;
    for (const f of FUN) { const d = Math.hypot(f.px - p.x, f.pz - p.z) - (f.k === 'fountain' ? 1.9 : 0); if (d > R || (this.pose && f.use !== 'parasol')) continue; const a = f.use === 'swing' ? SWING : ACTS[f.use], open = f.use === 'parasol' && !this.shut.has(f.k); L.push({ k: f.k, use: f.use === 'swing' ? 'sit' : f.use, label: open ? a.off! : f.label ?? a.label, icon: a.icon, x: f.px, z: f.pz, y: f.h, on: open, d: d + (f.use === 'parasol' ? .5 : 0) }); }
    if (!this.pose && p.z > EDGE.z1 - .9) L.push({ k: 'sea', use: 'pool', label: 'Entrar no mar', icon: 'drop', x: p.x, z: SEA + 1, y: .4, d: .9 }); L.sort((a, b) => a.d - b.d); const top = L.filter((o, i) => L.findIndex(q => q.use === o.use) === i); return this.pose ? this.pose.act.dur ? [] : [{ k: this.pose.k, use: 'up', label: 'Levantar', icon: 'up', x: p.x, z: p.z, y: 1.2 }, ...top.slice(0, 1)] : top.slice(0, 2);
  }
  act(d: Deed) {
    if (d.use === 'up') return this.rise(); const p = this.player; if (d.k === 'sea') { this.swim = true; p.z = SEA + 1.2; p.y = -.62; p.anim = 'swim'; this.ev.push({ e: 'deed', use: 'pool', act: ACTS.pool, x: p.x, y: 0, z: p.z }); this.relax('sea', 'Água boa!', 1.5); return; }
    const f = FUN.find(f => f.k === d.k); if (!f) return; const act: Act = f.use === 'swing' ? SWING : ACTS[f.use]; if (f.use === 'parasol') { const on = this.shut.has(f.k); if (on) this.shut.delete(f.k); else this.shut.add(f.k); this.ev.push({ e: 'deed', use: 'parasol', act, x: f.px, y: f.h, z: f.pz, on }); return; }
    const back: [number, number] = [p.x, p.z], s = [...f.seats].sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))[0]; if (s) Object.assign(p, { x: s[0], z: s[1], yaw: s[2], y: s[3] }); else p.yaw = Math.atan2(f.px - p.x, f.pz - p.z); p.v = 0; p.anim = f.use === 'lounge' ? 'sit' : act.anim; this.pose = { k: f.k, use: d.use, act: { ...act, rest: true, say: f.say ?? act.say }, t: 0, done: false, back }; this.ev.push({ e: 'deed', use: f.use === 'swing' ? 'sit' : f.use, act, x: f.px, y: f.h, z: f.pz });
  }
  rise() { const p = this.player; if (this.pose) { [p.x, p.z] = this.pose.back; this.pose = null; } if (this.swim) { this.swim = false; p.z = EDGE.z1 - .5; } p.y = 0; p.anim = 'idle'; this.ev.push({ e: 'up' }); }
  /** The same moment only counts again after ten minutes. */
  private relax(k: string, say: string, y: number) { const was = this.fun.get(k); let rest = 0; if (was === undefined || this.t - was > 600) { this.fun.set(k, this.t); rest = this.g.relax(); } const p = this.player; this.ev.push({ e: 'done', use: 'look', say, x: p.x, y, z: p.z, rest }); }
  private solve(R: number) {
    const p = this.player; for (let k = 0; k < 2; k++) {
      for (const s of SOLIDS) { if (p.x < s.x0 - R || p.x > s.x1 + R || p.z < s.z0 - R || p.z > s.z1 + R) continue; const cx = Math.max(s.x0, Math.min(p.x, s.x1)), cz = Math.max(s.z0, Math.min(p.z, s.z1)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 1e-4) { p.x = cx + dx / d * R; p.z = cz + dz / d * R; } else { const e = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], i = e.indexOf(Math.min(...e)); if (i === 0) p.x = s.x0 - R; else if (i === 1) p.x = s.x1 + R; else if (i === 2) p.z = s.z0 - R; else p.z = s.z1 + R; } }
      for (const [x, z, r] of POSTS) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = r + R * .8; if (d < m && d > 1e-4) { p.x = x + dx / d * m; p.z = z + dz / d * m; } }
    }
    for (const c of this.cars) { const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx) + Math.abs(dz) > 5) continue; const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), f = dx * sn + dz * cs, l = dx * cs - dz * sn, ox = CAR.l + R - Math.abs(f), oz = CAR.w + R - Math.abs(l); if (ox <= 0 || oz <= 0) continue; if (oz < ox) { const k = oz * Math.sign(l || 1); p.x += cs * k; p.z -= sn * k; if (this.player.v > .5) { const w = this.input.x * sn + this.input.z * cs, g = Math.sign((Math.abs(w) > .1 ? w : f) || 1) * .06; p.x += sn * g; p.z += cs * g; } } else { const k = ox * Math.sign(f || 1); p.x += sn * k; p.z += cs * k; if (this.player.v > .5) { const w = this.input.x * cs - this.input.z * sn, g = Math.sign((Math.abs(w) > .1 ? w : l) || 1) * .06; p.x += cs * g; p.z -= sn * g; } } if (this.bumped <= 0) { this.bumped = 1; this.ev.push({ e: 'bump' }); } }
    p.x = Math.max(EDGE.x0, Math.min(EDGE.x1, p.x)); p.z = Math.max(EDGE.z0, Math.min(EDGE.z1, p.z));
  }
  private closest() { const p = this.player; let best: Lot | null = null, bd = 3.1; for (const l of PLACES) { const d = Math.hypot(p.x - l.door, (p.z - l.front - 1.3) * .9); if (d < bd) { bd = d; best = l; } } return best; }
  private places() {
    const p = this.player, l = this.near = this.closest(); if (!l) { this.armed = true; return; } const biz = this.g.s.biz[l.id];
    if (biz?.open && biz.till >= 1 && !this.g.hasManager(l.id)) { const n = this.g.collectTill(l.id); if (n) this.ev.push({ e: 'till', id: l.id, n, x: l.door, z: l.front + .4 }); }
    const door = Math.abs(p.x - l.door) < .95 && p.z < l.front + .8; if (!door && p.z > l.front + 1.5) this.armed = true; if (door && this.armed && (this.isOpen(l.id) || this.mine(l.id))) { this.armed = false; this.ev.push({ e: 'enter', id: l.id }); }
  }

  /** Home that the door of a building leads to: the main one when it is there. */
  mine(id: string) { const b = PLOTS.find(p => p.id === id), s = this.g.s; if (!b) return ''; return b.homes.includes(s.home) ? s.home : b.homes.filter(h => s.homes[h] && !s.homes[h].let).pop() ?? ''; }

  /* ───── people ───── */
  private next(w: Walker) {
    const o: [number, number, -1 | 0 | 1][] = [], { i, j } = w, X = WALK.x, Z = WALK.z; if (i > 0) o.push([i - 1, j, i % 2 ? -1 : 0]); if (i < X.length - 1) o.push([i + 1, j, i % 2 ? 0 : -1]); if (j > 0) o.push([i, j - 1, j % 2 ? 1 : j === 6 ? 1 : -1]); if (j < Z.length - 1) o.push([i, j + 1, j % 2 ? -1 : 1]);
    const k = o.filter(a => a[0] !== w.pi || a[1] !== w.pj), [a, b, x] = k[this.int(k.length)] ?? o[0]; w.pi = i; w.pj = j; w.i = a; w.j = b; w.cross = x; w.tx = X[a] + w.side * .8; w.tz = Z[b] + w.side * .8; w.visit = '';
    // sometimes the trip ends at a shop door on the way
    if (x < 0 && a !== i && j % 2 === 0) { const L = LOTS.filter(l => this.isOpen(l.id) && !l.plaza && l.front + 1.75 === Z[j] && (l.door - X[i]) * (l.door - X[a]) < 0); if (L.length && this.rnd() < .45) { const l = L[this.int(L.length)]; w.visit = l.id; w.tx = l.door + w.side * .5; } }
  }
  private walk(w: Walker, dt: number) {
    if (w.away > 0) { if ((w.away -= dt) <= 0) { w.visit = ''; w.tx = WALK.x[w.i] + w.side * .8; w.tz = WALK.z[w.j] + w.side * .8; } w.v = 0; return; } if (w.pause > 0) { w.pause -= dt; w.v = 0; return; }
    const c = w.cross; if (c >= 0) { const onRoad = c === 0 ? AVES.some(a => Math.abs(w.x - a) < ROAD.half + .35) : FRONTS.some(f => w.z > f + ROAD.from - .35 && w.z < f + ROAD.to + .35); if (!onRoad && !(this.green === c && this.since < 4)) { const ahead = c === 0 ? AVES.some(a => Math.abs(w.x - a) < ROAD.half + 1 && (a - w.x) * (w.tx - w.x) > 0) : FRONTS.some(f => { const m = f + 5.5; return Math.abs(w.z - m) < ROAD.half + 1 && (m - w.z) * (w.tz - w.z) > 0; }); if (ahead) { w.v = 0; return; } } }
    let dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz); if (d < .25) { if (w.visit) { const l = LOTS.find(l => l.id === w.visit)!; if (w.z > l.front + .6) { w.tz = l.front + .2; return; } w.away = 5 + this.rnd() * 12; w.v = 0; return; } this.next(w); if (this.rnd() < .08) w.pause = 1 + this.rnd() * 3; return; }
    dx /= d; dz /= d; const p = this.player, px = p.x - w.x, pz = p.z - w.z, pd = Math.hypot(px, pz), sp = w.speed * (c >= 0 ? 1.25 : 1); let sx = 0, sz = 0; if (pd < 1.1 && pd > 1e-3) { const k = (1.1 - pd) * 2.2; sx = -px / pd * k; sz = -pz / pd * k; }
    w.x += (dx * sp + sx) * dt; w.z += (dz * sp + sz) * dt; w.v = sp; let a = Math.atan2(dx, dz) - w.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); w.yaw += a * Math.min(1, dt * 8);
  }

  /* ───── traffic ───── */
  private drive(c: Car, dt: number) {
    const P = PATHS[c.route], sn = Math.sin(c.yaw), cs = Math.cos(c.yaw); let want = c.max, who = ''; c.rude -= dt; c.honk -= dt;
    for (const k of P.stops) { const d = k.s - c.s; if (d > -.3 && d < 7 && this.green !== k.axis) { want = Math.min(want, Math.max(0, d - .1) * 1.3); who = 'light'; } }
    const see = (x: number, z: number, gap: number, side: number, id: string) => { const dx = x - c.x, dz = z - c.z, f = dx * sn + dz * cs, l = Math.abs(dx * cs - dz * sn); if (f > 0 && f < gap + 4 && l < side) { const v = Math.max(0, f - gap) * 1.5; if (v < want) { want = v; who = id; } } };
    if ((c.nudge -= dt) <= 0) see(this.player.x, this.player.z, CAR.l + 1.1, CAR.w + .55, 'you'); else want = Math.min(want, 1.1); for (const w of this.walkers) if (!w.away && Math.abs(w.x - c.x) + Math.abs(w.z - c.z) < 8) see(w.x, w.z, CAR.l + .9, CAR.w + .3, 'walker'); for (const o of this.cars) if (o !== c && (c.rude <= 0 || Math.cos(o.yaw - c.yaw) > .5) && Math.abs(o.x - c.x) + Math.abs(o.z - c.z) < 11) see(o.x, o.z, CAR.l * 2 + .9, CAR.w + .75, Math.cos(o.yaw - c.yaw) > .5 ? 'queue' : 'car');
    c.v += Math.max(-9 * dt, Math.min(3.2 * dt, want - c.v)); if (c.v < .15) { c.v = want < .15 ? 0 : c.v; c.stuck += dt; } else c.stuck = 0; if (c.stuck > 6 && who === 'car') { c.rude = 2; c.stuck = 0; } /* Nobody waits for ever: after honking, the car inches forward and the person is moved aside. */ if (who === 'you' && c.stuck > 3.2) { c.nudge = 2.5; c.stuck = 0; } if (who === 'you' && c.stuck > 1.1 && c.honk <= 0) { c.honk = 3.5; this.ev.push({ e: 'honk', x: c.x, z: c.z }); }
    c.s += c.v * dt; if (c.s >= P.len - 1.5) { if (this.cars.some(o => o !== c && o.route === c.route && o.s < 9)) c.s = P.len - 1.6; else { c.s = 0; c.kind = this.int(5); c.max = 5.2 + this.rnd() * 1.8; } } this.place(c);
  }
}
