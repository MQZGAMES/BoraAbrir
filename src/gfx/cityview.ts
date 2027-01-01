import { bizById } from '../data/businesses';
import { AVES, BOUTIQUE, COURT, FOUNTAIN, LOTS, PROPS, outside } from '../data/city';
import { fmt } from '../sim/game';
import type { CityEv, CitySim } from '../sim/city';
import { beachLook, lookOf, randomLook, type Look, type Pose } from './characters';
import { SHOP_THEME, type Cityscape } from './cityscape';
import type { Stage } from './stage';
import { CARS, World } from './world';

const PI = Math.PI;
interface Body { look: Look; phase: number; squash: number; seen: number; }
/** People who never leave their spot: bathers, players and the people at the kiosks. */
interface Extra { id: number; look: Look; kind: 'sun' | 'volley' | 'kick' | 'chat'; x: number; z: number; yaw: number; y: number; v: number; phase: number; size: number; }
/** The town while the player walks around in it. */
export class CityView extends World {
  private body = new Map<number, Body>(); private look: Look; private phase = 0; private squash = 0; private lean = 0; private extras: Extra[] = []; private ball = { x: 11, z: 49, vx: 0, vz: 0 }; private honks = new Map<number, number>(); private paid = new Map<string, number>(); private drip = 0; private lights = PROPS.filter(p => p.m === 'trafficlight');
  constructor(readonly sim: CitySim, stage: Stage, readonly scape: Cityscape) {
    super(stage, 110); this.group.add(scape.group); this.look = lookOf(sim.g.s.look, false); stage.mood('#a5def6', '#8ecf6b'); stage.view(1.34); this.refresh(); let id = 9000; const add = (kind: Extra['kind'], look: Look, x: number, z: number, yaw: number, y = 0) => this.extras.push({ id: ++id, look, kind, x, z, yaw, y, v: 0, phase: id, size: look.size });
    PROPS.filter(p => p.m === 'beachchair').forEach((p, i) => { if (i % 3 !== 1) add('sun', beachLook(i * 7 + 3), p.x, p.z + .12, (p.ry ?? 0), .16); }); for (const p of PROPS) if (p.m === 'kiosk') { add('chat', beachLook(p.x | 0), p.x - .7, p.z + 1.5, 2.9); add('chat', beachLook((p.x | 0) + 5), p.x + .5, p.z + 1.65, -2.7); }
    for (const s of [-1, 1]) add('volley', beachLook(s + 40), 18.8 + s * 2.6, 70.3, -s * PI / 2); for (let i = 0; i < 4; i++) { const k = randomLook(i * 31 + 5); k.size = .74; k.beard = false; k.moustache = false; k.shirt = k.stripe = i % 2 ? '#ffcb3d' : '#3d7fe0'; add('kick', k, COURT.x0 + 2 + i * 2.3, 47 + i % 2 * 3, 0); }
  }
  get me() { return this.sim.player; }
  refreshPlayer() { this.look = lookOf(this.sim.g.s.look, false); this.squash = .25; }
  /** How far a shop has grown decides the size of its building. */
  private level(id: string) { const b = this.sim.g.s.biz[id]; if (!b) return 2; return b.complete ? 3 : b.done.length / bizById(id).unlocks.length >= .5 ? 2 : 1; }
  refresh(animate = '') { for (const l of LOTS) this.scape.lot(l, this.sim.isOpen(l.id), this.level(l.id), l.id === BOUTIQUE ? 0 : bizById(l.id).open, animate === l.id); }
  /** The building goes up in front of the player. */
  build(id: string) { const l = LOTS.find(x => x.id === id)!; this.refresh(id); this.stage.look(l.door, l.front - 1.2, 2.6, 1.12); this.stage.shake(.35); for (let x = l.x0; x <= l.x1; x += .9) { this.poof(x, l.front + .2, 3); this.confetti(x, 3.4, l.front + .6, 7); } for (let z = l.z0; z < l.z1; z += 1) this.poof(l.x1 + .2, z, 3); }
  on(e: CityEv) {
    if (e.e === 'till') { const w = Math.min(16, 5 + Math.ceil(Math.log10(1 + e.n) * 3)); for (let i = 0; i < w; i++) this.part('coin', e.x + (Math.random() - .5) * 1.2, .5, e.z + .3, { vx: (this.me.x - e.x) * 1.1 + (Math.random() - .5) * 2, vz: (this.me.z - e.z) * 1.1 + (Math.random() - .5), vy: 3.6 + Math.random() * 1.6, g: 9, d: .75 + i * .02, s0: .34, s1: .28, over: true }); this.float('+' + fmt(e.n), e.x, 2.1, e.z + .8, '#8dff8a', .66); }
    if (e.e === 'honk') { const c = this.sim.cars.find(c => c.x === e.x && c.z === e.z); if (c) this.honks.set(c.id, 1.2); } if (e.e === 'bump') this.squash = .2;
  }
  private person(look: Look, id: number, x: number, z: number, yaw: number, v: number, phase: number, o: Partial<Pose> = {}) { const T = this.t; this.crowd.draw(look, { x, y: 0, z, yaw, scale: 1, squash: 0, anim: v > .2 ? 'walk' : 'idle', phase, t: T + id * .7, carry: 0, run: v > .2 ? Math.min(1, v / 2.6 + .25) : 0, blink: (T + id * 1.37) % 3.7 < .12 ? 1 : 0, mood: .6, lean: 0, ...o }); this.flat.add('blob', x, .03, z, .95 * look.size, undefined, '#ffffff', .7); }
  update(dt: number) {
    const T = this.t += dt, s = this.sim, p = s.player, f = this.stage.focus, far = (x: number, z: number, r: number) => Math.abs(x - f.x) + Math.abs(z - f.z) > r, R = Math.min(44, this.stage.dist * .68); this.begin(); this.scape.update(T, dt);
    // player
    const move = p.v > .5; if (move) { const was = Math.floor(this.phase / PI); this.phase += dt * (5.6 + Math.min(6, p.v) * 1.9); if (Math.floor(this.phase / PI) !== was) { this.part('puff', p.x, .08, p.z, { vy: .35, vx: -Math.sin(p.yaw) * .5, vz: -Math.cos(p.yaw) * .5, d: .4, s0: .2, s1: .42, a: .5, drag: 2 }); } } this.squash += (0 - this.squash) * Math.min(1, dt * 9); this.lean += ((move ? .07 : 0) - this.lean) * Math.min(1, dt * 8);
    this.person(this.look, 0, p.x, p.z, p.yaw, move ? p.v : 0, this.phase, { squash: this.squash, lean: this.lean, mood: 1 }); this.flat.add('ring', p.x, .036, p.z, 1.15, undefined, '#ffffff', .6);
    // people
    for (const w of s.walkers) { if (w.away > 0 || far(w.x, w.z, R)) continue; let b = this.body.get(w.id); if (!b) { b = { look: w.z > 60 ? beachLook(w.look) : randomLook(w.look), phase: w.id, squash: 0, seen: 0 }; this.body.set(w.id, b); } if (w.v > .1) b.phase += dt * (5.6 + w.v * 1.9); this.person(b.look, w.id, w.x, w.z, w.yaw, w.v, b.phase); }
    this.bystanders(dt, T, far, R);
    // cars
    for (const c of s.cars) { if (far(c.x, c.z, R + 6)) continue; const y = Math.abs(Math.sin(T * 13 + c.id)) * .015 * Math.min(1, c.v); this.items.add(CARS[c.kind], c.x, .2 + y, c.z, c.yaw, 2.7); this.flat.add('ao', c.x, .024, c.z, 4.1, 2.3, '#ffffff', .7, c.yaw - PI / 2); const h = this.honks.get(c.id) ?? 0; if (h > 0) { this.honks.set(c.id, h - dt); this.over.add('alert', c.x, 2.4 + Math.sin(T * 20) * .05, c.z, .7 * Math.min(1, h * 4)); } }
    for (const l of this.lights) { if (far(l.x, l.z, R)) continue; const axis = l.x > AVES[l.x > 48 ? 1 : 0] ? 1 : 0, on = s.green === axis ? 0 : s.green === -1 && s.was === axis ? 1 : 2, ry = l.ry ?? 0, [y, c] = [[2.5, '#5dff7e'], [2.75, '#ffd33d'], [3, '#ff5347']][on] as [number, string], x = l.x + Math.sin(ry) * .16, z = l.z + Math.cos(ry) * .16; this.air.add('dot', x, y, z, .19, undefined, c); this.air.add('glow', x, y, z, .8, undefined, c, .75); }
    // fountain and doors
    if ((this.drip -= dt) < 0 && !far(FOUNTAIN.x, FOUNTAIN.z, R)) { this.drip = .035; const a = Math.random() * 7; this.part('dot', FOUNTAIN.x, 1.95, FOUNTAIN.z, { vx: Math.cos(a) * 1.15, vz: Math.sin(a) * 1.15, vy: 2.3, g: 7.4, d: .95, s0: .11, s1: .07, c: Math.random() < .5 ? '#dff8ff' : '#9fe3ff', a: .95 }); }
    for (const l of LOTS) { if (far(l.door, l.front, R + 4)) continue; const open = s.isOpen(l.id), g = s.g, o = outside(l.id), c = l.id === BOUTIQUE ? SHOP_THEME.accent : bizById(l.id).theme.accent, near = s.near?.id === l.id, z = open ? l.front + 1.05 : o.z, k = near ? 1 : .7; this.flat.add('ring', l.door, .044, z, (open ? 1.35 : 1.9) + Math.sin(T * 4) * .1 * k, undefined, open ? c : '#37b352', .9 * k); if (open) this.flat.add('chev', l.door, .05, z + .1 - (T * .9 % 1) * .35, .62, undefined, '#ffffff', (1 - Math.abs((T * .9 % 1) - .5)) * .9);
      if (!open || l.id === BOUTIQUE) { if (!open && g.s.money >= bizById(l.id).open) this.over.add('check', l.door, 4.9 + Math.sin(T * 3) * .1, l.front - 1, .8); continue; } const b = g.s.biz[l.id]; if (g.hasManager(l.id)) { const pay = (this.paid.get(l.id) ?? Math.random() * 3) - dt; if (pay < 0 && g.passive(l.id) >= 1) { this.float('+' + fmt(Math.max(1, g.passive(l.id) / 15)), l.door, 2.9, l.front + .9, '#8dff8a', .46); this.part('coin', l.door, 2.5, l.front + .9, { vy: 1, d: .9, s0: .3, s1: .3, over: true }); } this.paid.set(l.id, pay < 0 ? 4 : pay); } else if (b.till >= 1) { const y = 2.95 + Math.sin(T * 2.6) * .07, str = fmt(b.till), w = 1.15 + str.replace(/[ .,]/g, '').length * .17; this.over.add('bub' + (w > 1.6 ? 2 : 1), l.door, y, l.front + 1, w * 1.08, .82, '#ffffff', 1, 0, 0, .5); this.over.add('coin', l.door, y, l.front + 1, .42, .42, '#ffffff', 1, 0, -(w / 2 - .36) / .42, 1.12); this.text(str, l.door, y, l.front + 1, '#ffffff', .33, 1, .2, .46); } }
    this.step(dt); this.point(T); this.end();
  }
  private bystanders(dt: number, T: number, far: (x: number, z: number, r: number) => boolean, R: number) {
    const b = this.ball, court = !far(11, 49, R), beach = !far(18.8, 70.3, R); if (court) { const p = this.me, kids = this.extras.filter(e => e.kind === 'kick'); b.x += b.vx * dt; b.z += b.vz * dt; const q = Math.exp(-dt * .8); b.vx *= q; b.vz *= q; if (b.x < COURT.x0 + .7 || b.x > COURT.x1 - .7) { b.vx *= -.8; b.x = Math.max(COURT.x0 + .7, Math.min(COURT.x1 - .7, b.x)); } if (b.z < COURT.z0 + .6 || b.z > COURT.z1 - .6) { b.vz *= -.8; b.z = Math.max(COURT.z0 + .6, Math.min(COURT.z1 - .6, b.z)); }
      const kick = (x: number, z: number, v: number) => { const a = Math.atan2(b.x - x, b.z - z) + (Math.random() - .5) * .9; b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; }; if (Math.hypot(p.x - b.x, p.z - b.z) < .6) kick(p.x, p.z, 7); const first = [...kids].sort((m, n) => Math.hypot(m.x - b.x, m.z - b.z) - Math.hypot(n.x - b.x, n.z - b.z)); first.forEach((k, i) => { const hx = 11 + Math.cos(k.id * 1.6) * 3.6, hz = 49 + Math.sin(k.id * 1.6) * 2.2, tx = i < 2 ? b.x + (i ? 1.1 : 0) : hx, tz = i < 2 ? b.z + (i ? .9 : 0) : hz, dx = tx - k.x, dz = tz - k.z, d = Math.hypot(dx, dz); if (!i && d < .5) { kick(k.x, k.z, 3.5 + Math.random() * 3); } k.v = d > .4 ? i < 2 ? 2.7 : 1.5 : 0; if (k.v) { k.x += dx / d * k.v * dt; k.z += dz / d * k.v * dt; } const want = Math.atan2(k.v ? dx : b.x - k.x, k.v ? dz : b.z - k.z), a = Math.atan2(Math.sin(want - k.yaw), Math.cos(want - k.yaw)); k.yaw += a * Math.min(1, dt * 8); k.phase += k.v ? dt * 11 : 0; }); this.items.add('ball', b.x, .02, b.z, T, 1, b.x * 4, b.z * 4); this.flat.add('blob', b.x, .03, b.z, .5, undefined, '#ffffff', .6); }
    const rally = T * .62 % 2, side = rally < 1 ? -1 : 1, k = rally % 1; if (beach) { const x = 18.8 - side * (1 - 2 * k) * -2.2, y = 1.35 + Math.sin(k * PI) * 2.3; this.items.add('ball', x, y, 70.3, 0, 1, T * 5); this.flat.add('blob', x, .02, 70.3, .42, undefined, '#ffffff', .5); }
    for (const e of this.extras) { if (far(e.x, e.z, R)) continue; if (e.kind === 'volley') { const mine = Math.sign(e.x - 18.8) === (k < .5 ? side : -side) && (k < .14 || k > .86); this.person(e.look, e.id, e.x, e.z, e.yaw, 0, 0, { anim: mine ? 'cheer' : 'idle', mood: 1, squash: mine ? .06 : 0 }); } else if (e.kind === 'sun') this.person(e.look, e.id, e.x, e.z, e.yaw, 0, 0, { anim: 'sit', y: e.y, mood: 1 }); else this.person(e.look, e.id, e.x, e.z, e.yaw, e.v, e.phase, { mood: 1 }); }
  }
}
