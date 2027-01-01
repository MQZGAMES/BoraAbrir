import * as THREE from 'three';
import { SKINS } from '../data/progress';
import { SHAPES, type Pile } from '../data/shapes';
import { fmt } from '../sim/game';
import { local, type Agent, type Ev, type Sim, type Station } from '../sim/sim';
import { Crowd, handSpot, randomLook, type Look, type Pose } from './characters';
import type { Icons } from './icons';
import { itemH, Items } from './items';
import { model } from './models';
import { uber } from './material';
import { Pads } from './pads';
import { Room } from './room';
import { Sprites } from './sprites';
import type { Stage } from './stage';

const PI = Math.PI, LEVELS = 6;
interface Flight { item: string; fx: number; fy: number; fz: number; to: string; t: number; d: number; wait: number; spin: number; cash?: boolean; }
interface Part { id: string; x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; t: number; d: number; s0: number; s1: number; c: string; a: number; rot: number; vr: number; over: boolean; drag: number; }
interface Body { look: Look; phase: number; lx: number; lz: number; vx: number; vz: number; px: number; pz: number; squash: number; emote: string; et: number; bub: number; lean: number; n: number; }
interface Float { text: string; x: number; y: number; z: number; t: number; c: string; s: number; }
const SMOKE: Record<string, { x: number; y: number; z: number; c: string; every: number; s: number }> = {
  grill: { x: -.3, y: 1.2, z: 0, c: '#ffffff', every: .22, s: .5 }, fryer: { x: -.2, y: 1.2, z: 0, c: '#fff6dc', every: .3, s: .42 }, donutfryer: { x: -.35, y: 1.25, z: 0, c: '#fff6dc', every: .35, s: .42 }, bakeoven: { x: -.5, y: 2.3, z: -.2, c: '#ffffff', every: .3, s: .6 }, pizzaoven: { x: -.5, y: 2.5, z: -.4, c: '#e8e0e0', every: .22, s: .7 }, roastoven: { x: -.5, y: 2, z: 0, c: '#ffffff', every: .35, s: .5 }, chefstove: { x: -.7, y: 1.7, z: -.1, c: '#ffffff', every: .22, s: .5 }, stewstove: { x: -.55, y: 1.8, z: -.2, c: '#fff1e0', every: .25, s: .55 }, espresso: { x: -.25, y: 1.7, z: 0, c: '#ffffff', every: .3, s: .4 }, wafflestation: { x: -.4, y: 1.35, z: 0, c: '#fff6dc', every: .35, s: .42 }, sink: { x: -.2, y: 1.2, z: .1, c: '#d4f2ff', every: .25, s: .24 }, mixer: { x: -.35, y: 1.5, z: .1, c: '#fffaf0', every: .5, s: .3 },
};
const CARS = ['c:car_hatchback', 'c:car_sedan', 'c:car_stationwagon', 'c:car_taxi', 'c:car_police'], CONF = ['#ff5f6d', '#ffcb3d', '#56c8f0', '#6ccf73', '#b58cf2', '#ff94b8'];
const seatItem = new Map<string, number>();

/** Draws one running shop. Reads the simulation every frame and reacts to its events; never changes it. */
export class ShopView {
  group = new THREE.Group(); room: Room; crowd = new Crowd(72); items = new Items(); pads: Pads; flat = new Sprites(420, { flat: true, order: 1 }); air = new Sprites(420, { order: 6 }); over = new Sprites(420, { over: true, order: 9 });
  /** Where the floating arrow points. */
  guide: { x: number; z: number; y: number } | null = null; t = 0; private mesh = new Map<string, THREE.Mesh>(); private body = new Map<number, Body>(); private fl: Flight[] = []; private parts: Part[] = []; private floats: Float[] = []; private smoke = new Map<string, number>(); private dry = new Map<string, number>(); private trim: THREE.InstancedMesh; private arrow: THREE.Mesh; private traffic = [{ x: -20, id: 1, v: 6 }, { x: 14, id: 3, v: 5.2 }]; private roomT = 9; private cashFrom: Flight[] = [];
  constructor(public sim: Sim, private stage: Stage, private icons: Icons, private font: string) {
    const th = sim.def.theme; icons.theme = { counter: th.counter, set: th.set }; stage.mood(th.sky, th.ground); this.room = new Room(sim.def, sim.W, font); this.pads = new Pads(icons, font, th.accent, r => this.uniform(r, 7), () => sim.W, sim.D); this.trim = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .25, metalness: .75 }), 40); this.trim.frustumCulled = false; this.trim.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(120), 3); this.trim.receiveShadow = true; this.arrow = new THREE.Mesh(model('arrow'), uber); this.arrow.castShadow = true;
    this.group.add(this.room.group, this.crowd.group, this.items.group, this.pads.group, this.flat.mesh, this.air.mesh, this.over.mesh, this.trim, this.arrow); stage.scene.add(this.group);
  }
  dispose() { this.stage.scene.remove(this.group); this.room.dispose(); }

  /* ───── looks ───── */
  uniform(role: string, seed: number): Look {
    const th = this.sim.def.theme, l = randomLook(seed * 977 + 31); l.size = 1; l.stripe = undefined; l.skirt = undefined; l.beard = false; l.glasses = seed % 5 === 0;
    if (role === 'manager') return { ...l, shirt: '#2f3650', pants: '#262b40', tie: th.accent, glasses: true, hat: undefined, shoes: '#2b2230' }; if (role === 'cook') return { ...l, shirt: '#ffffff', apron: th.accent, hat: 'chef', hatColor: '#ffffff', pants: '#3b3f4d' }; if (role === 'cleaner') return { ...l, shirt: '#8fd3f0', apron: '#3f8fe0', hat: 'cap', hatColor: '#3f8fe0', pants: '#3d5288' };
    return { ...l, shirt: '#fff8ee', apron: th.uniform, hat: th.hat, hatColor: th.hat === 'chef' || th.hat === 'baker' ? '#ffffff' : th.uniform, pants: '#3d4a68' };
  }
  playerLook(): Look { const k = SKINS.find(s => s.id === this.sim.g.s.skin)!; return { skin: '#f2bd93', hair: 'h_short', hairColor: '#4a2f22', shirt: k.shirt, apron: k.apron || undefined, pants: k.pants, hat: k.hat, hatColor: k.hatColor, shoes: '#ffffff', size: 1.1, tie: k.id === 'boss' ? '#ffc63a' : undefined }; }
  refreshPlayer() { const b = this.body.get(this.sim.player.id); if (b) { b.look = this.playerLook(); b.squash = .25; this.poof(this.sim.player.x, this.sim.player.z, 8); } }
  private of(a: Agent) { let b = this.body.get(a.id); if (!b) { b = { look: a.kind === 'player' ? this.playerLook() : a.kind === 'staff' ? this.uniform(a.role!, a.look % 9999) : randomLook(a.look), phase: a.id, lx: 0, lz: 0, vx: 0, vz: 0, px: a.x, pz: a.z, squash: 0, emote: '', et: 9, bub: 0, lean: 0, n: 0 }; if (a.vip) { b.look.hat = 'crown'; b.look.hatColor = '#ffc63a'; b.look.shirt = '#8a3fb5'; b.look.size = 1.04; b.look.beard = false; } this.body.set(a.id, b); } return b; }

  /* ───── events ───── */
  on(e: Ev) {
    switch (e.e) {
      case 'fly': { const p = this.at(e.from, e.item); this.fl.push({ item: e.item, fx: p[0], fy: p[1], fz: p[2], to: e.to, t: 0, d: e.from === 'truck' ? .55 : .24, wait: 0, spin: Math.random() * 6 }); break; }
      case 'gain': { const n = Math.min(12, 3 + Math.ceil(Math.log10(1 + e.n) * 3)), to = 'a' + this.sim.player.id; for (let i = 0; i < n; i++) this.cashFrom.push({ item: 'money', fx: e.x + (Math.random() - .5) * .5, fy: .1 + Math.random() * .4, fz: e.z + (Math.random() - .5) * .5, to, t: 0, d: .3, wait: i * .028, spin: Math.random() * 6, cash: true }); this.floats.push({ text: '+' + fmt(e.n), x: e.x, y: 1.2, z: e.z, t: 0, c: '#8dff8a', s: .52 }); break; }
      case 'sale': { const [x, z] = this.sim.cashSpot(e.st); for (let i = 0; i < 4; i++) this.cashFrom.push({ item: 'money', fx: e.x, fy: .9, fz: e.z, to: `p${x},${z}`, t: 0, d: .36, wait: i * .05, spin: i, cash: true }); if (e.vip) { this.confetti(e.x, 1.6, e.z, 26); } break; }
      case 'built': if (e.st) { const s = e.st; this.burst(s); this.confetti(s.x, 1.4, s.z, 22); this.stage.shake(.18); } break;
      case 'grow': { const old = this.room; this.group.remove(old.group); old.dispose(); this.room = new Room(this.sim.def, e.w, this.font); this.roomT = 0; this.group.add(this.room.group); this.stage.look(e.w - 3.4, 6, 2.2, 1.12); for (let z = .6; z < this.sim.D; z += 1.3) this.poof(e.w - .3, z, 3); for (let x = e.w - 5.5; x < e.w; x += 1.2) { this.poof(x, .5, 3); this.confetti(x, 2.4, 3 + Math.random() * 6, 8); } this.stage.shake(.3); break; }
      case 'emote': { const b = this.body.get(e.id); if (b) { b.emote = e.k; b.et = 0; b.squash = .12; if (e.k === 'love') { const a = this.sim.agents.find(a => a.id === e.id); if (a) for (let i = 0; i < 3; i++) this.part('heart', a.x, 1.7, a.z, { vx: (Math.random() - .5) * .9, vy: 1 + Math.random() * .6, vz: (Math.random() - .5) * .9, d: .9 + i * .15, s0: .16, s1: .24, over: true }); } } break; }
      case 'gift': { const p = this.sim.player; this.confetti(p.x, 1.5, p.z, 40); break; }
      case 'batch': this.burst(e.st, 5); for (let i = 0; i < 8; i++) this.part('spark', e.st.x + (Math.random() - .5) * 2, 1.2 + Math.random(), e.st.z + .5, { vy: .7, d: .7, s0: .34, s1: 0, c: '#ffe27a', over: true }); break;
      case 'poof': this.poof(e.x, e.z, 8); break;
      case 'pay': { const p = this.sim.player; if (Math.random() < .55) this.cashFrom.push({ item: 'money', fx: p.x, fy: .9, fz: p.z, to: `p${e.pad.x + (Math.random() - .5) * .8},${e.pad.z + (Math.random() - .5) * .8}`, t: 0, d: .26, wait: 0, spin: Math.random() * 6, cash: true }); break; }
    }
  }
  celebrate(n = 90) { const f = this.stage.focus; for (let i = 0; i < n; i++) this.confetti(f.x + (Math.random() - .5) * 8, 4 + Math.random() * 3, f.z + (Math.random() - .5) * 8, 1); }
  float(text: string, x: number, y: number, z: number, c = '#ffffff', s = .5) { this.floats.push({ text, x, y, z, t: 0, c, s }); }

  /* ───── particles ───── */
  private part(id: string, x: number, y: number, z: number, o: Partial<Part> = {}) { if (this.parts.length > 340) return; this.parts.push({ id, x, y, z, vx: 0, vy: 0, vz: 0, g: 0, t: 0, d: .6, s0: .3, s1: .3, c: '#ffffff', a: 1, rot: 0, vr: 0, over: false, drag: 0, ...o }); }
  private poof(x: number, z: number, n: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 7; this.part('puff', x + Math.cos(a) * .3, .2, z + Math.sin(a) * .3, { vx: Math.cos(a) * 1.5, vz: Math.sin(a) * 1.5, vy: .7 + Math.random() * .6, d: .5 + Math.random() * .25, s0: .55, s1: .95, a: .85, drag: 4 }); } }
  private burst(s: Station, n = 16) { for (let i = 0; i < n; i++) { const k = i / n * 4, e = Math.floor(k), f = k - e, x = e === 0 ? s.x0 + (s.x1 - s.x0) * f : e === 1 ? s.x1 : e === 2 ? s.x1 - (s.x1 - s.x0) * f : s.x0, z = e === 0 ? s.z0 : e === 1 ? s.z0 + (s.z1 - s.z0) * f : e === 2 ? s.z1 : s.z1 - (s.z1 - s.z0) * f; this.part('puff', x, .2, z, { vx: (x - s.x) * 1.6, vz: (z - s.z) * 1.6, vy: .5 + Math.random() * .7, d: .55 + Math.random() * .3, s0: .6, s1: 1.05, a: .9, drag: 4 }); } }
  private confetti(x: number, y: number, z: number, n: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 1 + Math.random() * 2.6; this.part('sq', x, y, z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2.5 + Math.random() * 3, g: 7.5, d: 1.3 + Math.random() * .7, s0: .17, s1: .13, c: CONF[i % CONF.length === 0 ? Math.floor(Math.random() * 6) : i % 6], rot: Math.random() * 6, vr: (Math.random() - .5) * 16, over: true, drag: 1.6 }); } }

  /* ───── product positions ───── */
  private pile(s: Station, p: Pile, item: string, i: number): [number, number, number] { const nx = p.nx ?? 1, nz = p.nz ?? 1, c = i % (nx * nz), lv = Math.floor(i / (nx * nz)), [x, z] = local(s, p.x + (c % nx) * (p.dx ?? .5), p.z + Math.floor(c / nx) * (p.dz ?? .5)); return [x, p.y + lv * itemH(item) * (p.s ?? 1), z]; }
  /** Slot i of an item kept in a station, or null when it is not drawn there. */
  private slot(s: Station, item: string, i: number): [number, number, number, number] | null {
    const sh = SHAPES[s.def.model]; if (s.def.kind === 'bin') return [s.x, .9, s.z, .8]; if (s.def.kind === 'table') { const a = i * 2.1; return [s.x + Math.cos(a) * .12 * Math.min(1, i), .96 + Math.floor(i / 2) * .09, s.z + Math.sin(a) * .12 * Math.min(1, i), 1]; }
    if (s.make?.out === item && sh.out) { const p = sh.out, max = (p.nx ?? 1) * (p.nz ?? 1) * LEVELS; if (i >= max) return null; return [...this.pile(s, p, item, i), p.s ?? 1]; }
    if (s.make?.in && sh.in) { const k = Object.keys(s.make.in).indexOf(item); if (k < 0) return null; const p = sh.in[Math.min(k, sh.in.length - 1)]; if (i >= (p.nx ?? 1) * (p.nz ?? 1) * LEVELS) return null; return [...this.pile(s, p, item, i), p.s ?? 1]; }
    const h = s.def.holds?.indexOf(item) ?? -1; if (h < 0) return null;
    if (sh.shelf) { const S = sh.shelf, n = s.def.holds!.length, rows = S.rows.filter((_, r) => n === 1 || r % n === h), c = i % S.nx, depth = Math.floor(i / S.nx), row = depth % rows.length, k = Math.floor(depth / rows.length); if (k > 2) return null; const [y, z, tilt] = rows[row], [x, zz] = local(s, (c - (S.nx - 1) / 2) * S.w / S.nx, z - k * .2 + .06); return [x, y + tilt * (k * .2) + (k ? .02 : 0), zz, Math.min(1, S.w / S.nx / (itemW(item) * .98))]; }
    const n = s.def.holds!.length, gx = n > 3 ? [-1.2, -.72, .72, 1.2] : n === 3 ? [-1.1, .2, 1.1] : n === 2 ? [-.9, .9] : [0], lv = Math.floor(i / 2); if (lv >= LEVELS) return null; const [x, z] = local(s, gx[h], (i & 1) ? .24 : -.24); return [x, 1 + lv * itemH(item) * .9, z, .9];
  }
  private stackTop(a: Agent): [number, number, number] { const b = this.of(a), [x, y, z] = handSpot(a.x, a.z, a.yaw, b.look.size); let h = y; for (const i of a.carry) h += itemH(i) * .9; return [x, h, z]; }
  private at(key: string, item: string): [number, number, number] {
    if (key === 'truck') return [this.sim.truck.x - 1, 1.2, this.sim.D + 2.4]; if (key[0] === 'p') { const [x, z] = key.slice(1).split(',').map(Number); return [x, .15, z]; } if (key[0] === 'a') { const a = this.sim.agents.find(a => 'a' + a.id === key); if (!a) return [0, 1, 0]; if (a.kind === 'car' || a.kind === 'moto') return [a.x + .1, 1, a.z - .6]; return this.stackTop(a); }
    const [id, rest] = key.slice(1).split(':'), s = this.sim.byId.get(id); if (!s) return [0, 1, 0]; if (key[0] === 't') { const q = s.seats[+rest]; return this.seatPos(s, q.x, q.z, 0); }
    const p = this.slot(s, item, Math.max(0, (s.stock[item] ?? 1) - 1)) ?? this.slot(s, item, 11) ?? this.slot(s, item, 5); return p ? [p[0], p[1], p[2]] : [s.x, 1.1, s.z];
  }
  private seatPos(s: Station, x: number, z: number, i: number): [number, number, number] { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz) || 1, side = i ? (i & 1 ? .2 : -.2) : 0; return [s.x + dx / d * .36 - dz / d * side, .965, s.z + dz / d * .36 + dx / d * side]; }

  /* ───── frame ───── */
  update(dt: number) {
    const sim = this.sim, T = this.t += dt, f = this.stage.focus; this.items.begin(); this.crowd.begin(); this.flat.begin(); this.air.begin(); this.over.begin(); this.asked.clear(); const flying = new Map<string, number>(); for (const q of this.fl) flying.set(q.to, (flying.get(q.to) ?? 0) + 1);
    this.roomT += dt; if (this.roomT < 1) { const k = this.roomT, e = 1 - Math.pow(1 - k, 3) * Math.cos(k * 9); this.room.inside.scale.y = Math.max(.01, e); } else this.room.inside.scale.y = 1;
    for (const [x, y, z, id] of this.room.lamps) { const s = sim.stations.find(s => s.def.kind === 'table' && Math.abs(s.x - x) < 1 && Math.abs(s.z - z) < 1); if (!s && sim.def.unlocks.some(u => u.add?.kind === 'table' && Math.abs(u.add.x - x) < 1 && Math.abs(u.add.z - z) < 1)) continue; this.items.add(id, x, y, z); this.flat.add('glow', x, .035, z, 5.2, 5.2, '#fff2cc', .2); this.air.add('glow', x, y + .05, z, 1.1, 1.1, '#ffdf9a', .5); } this.room.bulbs.forEach((b, i) => { const on = .55 + .45 * Math.sin(T * 4 + i * 1.6); this.air.add('dot', b[0], b[1], b[2], .11, .11, '#fff2b0', 1); this.air.add('glow', b[0], b[1], b[2] + .05, .5, .5, '#ffcf5a', on * .8); });
    let trims = 0; const M = new THREE.Matrix4(), TC = new THREE.Color();
    for (const s of sim.stations) {
      let m = this.mesh.get(s.id); if (!m) { m = new THREE.Mesh(model(this.icons.variant(s.def.model)), uber); m.castShadow = m.receiveShadow = true; m.rotation.y = s.rot * PI / 2; m.position.set(s.x, 0, s.z); this.mesh.set(s.id, m); this.group.add(m); }
      const age = sim.t - s.born, k = Math.min(1, age / .75), pop = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 10) : 1, j = s.jolt > 0 ? Math.sin(s.jolt * 30) * .035 * (s.jolt / .35) : 0, work = s.busy && s.def.kind === 'producer' ? Math.sin(T * 22 + s.x) * .0035 : 0; m.scale.set(pop * (1 - j), Math.max(.01, pop * (1 + j + work)), pop * (1 - j)); const w = s.x1 - s.x0, d = s.z1 - s.z0;
      this.flat.add('ao', s.x, .022, s.z, w * 1.5 + .35, d * 1.5 + .35, '#ffffff', (s.def.kind === 'table' ? .38 : .62) * Math.min(1, pop)); const lv = sim.lvl(s); if (lv >= 4 && trims < 40 && s.def.kind !== 'table') { M.makeScale(w + .1, .09, d + .1).setPosition(s.x, .045, s.z); this.trim.setMatrixAt(trims, M); this.trim.setColorAt(trims++, TC.set(lv >= 10 ? '#ffc63a' : lv >= 7 ? '#e6ecf5' : '#d98d52')); }
      this.goods(s, flying); this.signals(s, dt, T); const smoke = SMOKE[s.def.model]; if (smoke && s.busy && Math.abs(s.x - f.x) + Math.abs(s.z - f.z) < 20) { let n = (this.smoke.get(s.id) ?? 0) - dt; if (n <= 0) { n = smoke.every * (.7 + Math.random() * .6); const [x, z] = local(s, smoke.x + (Math.random() - .5) * .4, smoke.z + (Math.random() - .5) * .3); this.part('puff', x, smoke.y, z, { vy: .75, vx: .12, vz: -.1, d: 1.25, s0: smoke.s * .35, s1: smoke.s * 1.15, c: smoke.c, a: .5 }); } this.smoke.set(s.id, n); } if (s.def.model === 'pizzaoven') { const [x, z] = local(s, -.5, 1); this.air.add('glow', x, .95, z, 1.7 + Math.sin(T * 11 + s.x) * .12, 1.3, '#ff8f2e', .55 + Math.sin(T * 17) * .08); }
      if (s.cash > 0) this.cash(s); if ((s.def.kind === 'counter' || s.def.kind === 'checkout') && !s.def.auto && !s.cashier) { const [x, z] = sim.workSpot(s), want = s.queue.length > 0 && !s.attended; this.flat.add('ring', x, .04, z, want ? 1.15 + Math.sin(T * 5) * .13 : 1.05, undefined, want ? '#ffb41f' : '#ffffff', want ? .95 : .5); this.flat.add('foot', x, .045, z, .5, .5, want ? '#ffffff' : '#ffffff', .85, PI / 4); }
    }
    this.trim.count = trims; this.trim.visible = trims > 0; if (trims) { this.trim.instanceMatrix.needsUpdate = true; this.trim.instanceColor!.needsUpdate = true; }
    for (const a of sim.agents) this.agent(a, dt, T, flying); if (this.body.size > 90) { const live = new Set(sim.agents.map(a => a.id)); for (const k of this.body.keys()) if (!live.has(k)) this.body.delete(k); }
    if (sim.truck.phase) { const v = sim.truck.phase === 2 ? 0 : 1; this.items.add('truck', sim.truck.x, v * Math.abs(Math.sin(T * 14)) * .02, sim.D + 3.05, PI / 2); this.flat.add('ao', sim.truck.x, .03, sim.D + 3.05, 6.2, 3.1, '#ffffff', .7); }
    for (const c of this.traffic) { c.x -= c.v * dt; if (c.x < -32) { c.x = 46 + Math.random() * 16; c.id = Math.floor(Math.random() * 5); c.v = 4.6 + Math.random() * 2; } this.items.add(CARS[c.id], c.x, .2, sim.D + 4.3, -PI / 2, 2.7); this.flat.add('ao', c.x, .03, sim.D + 4.3, 4.1, 2.3, '#ffffff', .7); }
    if (sim.gift) { const g = sim.gift, k = Math.min(1, (sim.t - g.born) * 2), y = Math.abs(Math.sin(T * 3.4)) * .18; this.items.add('giftbox', g.x, y, g.z, T * .8, k); this.flat.add('ring', g.x, .04, g.z, 1.5 + Math.sin(T * 4) * .12, undefined, '#ff9dbd', .8); this.air.add('glow', g.x, .5 + y, g.z, 2, 2, '#ffd0e0', .5); if (Math.random() < dt * 5) this.part('spark', g.x + Math.random() - .5, .6, g.z + Math.random() - .5, { vy: .8, d: .7, s0: .26, s1: 0, c: '#fff3a8', over: true }); }
    this.pads.update(sim.pads, sim.lastPad, sim.g.s.money, T, dt); this.fly(dt); this.step(dt); this.point(T);
    this.items.end(); this.crowd.end(); this.flat.end(); this.air.end(); this.over.end();
  }
  private goods(s: Station, flying: Map<string, number>) {
    const draw = (item: string, n: number, yawed = true) => { n -= flying.get(`s${s.id}:${item}`) ?? 0; for (let i = 0; i < Math.min(n, 40); i++) { const p = this.slot(s, item, i); if (!p) break; this.items.add(item, p[0], p[1], p[2], s.rot * PI / 2 + (yawed ? ((i * 37) % 11 - 5) * .025 : 0), p[3]); } };
    if (s.def.kind === 'table') { const d = this.sim.def.dirty; if (d) draw(d, s.stock[d] ?? 0); for (const q of s.seats) { const gone = flying.get(`t${s.id}:${q.i}`) ?? 0; for (let i = 0; i < q.food.length - gone; i++) { const p = this.seatPos(s, q.x, q.z, q.food.length > 1 ? i + 1 : 0), eat = q.who?.st === 'eat' ? Math.max(.35, 1 - q.who.t / 9) : 1; this.items.add(q.food[i], p[0], p[1], p[2], q.yaw, .88, 0, 0, eat); } } return; }
    const ids = [...(s.make?.out ? [s.make.out] : []), ...(s.make?.in ? Object.keys(s.make.in) : []), ...(s.def.holds ?? [])]; for (const i of ids) { const n = s.stock[i] ?? 0; if (n > 0) draw(i, n, !s.def.holds); }
  }
  /** Progress of slow machines and bubbles that say what is missing. */
  private signals(s: Station, dt: number, T: number) {
    const sh = SHAPES[s.def.model], m = s.make; if (m && !m.truck && s.busy && m.time >= 2.8) { const y = sh.h + .55, w = 1.05; this.over.add('sq', s.x, y, s.z, w * 1.34, .3, '#4a2a3c', .75); const k = Math.max(.02, s.prog); this.over.add('sq', s.x, y, s.z, w * 1.26 * k, .2, '#ffc63a', 1, 0, -(1 - k) / (2 * k) * .8 , 0); }
    let miss = ''; if (m?.in && !s.busy && !(m.out && (s.stock[m.out] ?? 0) >= this.sim.cap(s, m.out))) for (const i in m.in) if (i !== this.sim.def.dirty && (s.stock[i] ?? 0) < m.in[i]) { miss = i; break; } if (!miss && s.def.holds) { const made = this.made; for (const i of s.def.holds) if (!(s.stock[i] > 0) && made.has(i)) { miss = i; break; } }
    const d = miss ? (this.dry.get(s.id) ?? 0) + dt : 0; this.dry.set(s.id, d); if (d > 1.2) { const k = Math.min(1, (d - 1.2) * 5), y = sh.h + .55 + Math.sin(T * 3 + s.x) * .05; this.over.add('bub1', s.x, y, s.z, 1.06 * k, .72 * k, '#ffffff', .96, 0, 0, .5); this.icon(miss, s.x, y, s.z, 0, .44 * k, .46 * k); this.over.add('alert', s.x, y, s.z, .27 * k, undefined, '#ffffff', 1, 0, 1.55, 2.3); }
  }
  private made = new Set<string>(); private madeT = 0;
  private icon(id: string, x: number, y: number, z: number, dx: number, dy: number, s: number) { this.over.add(id, x, y, z, s, s, '#ffffff', 1, 0, dx / s, dy / s); }
  private cash(s: Station) { const [x, z] = this.sim.cashSpot(s), n = Math.min(30, 1 + Math.floor(s.cash / (3 * this.sim.def.scale))), y0 = s.def.kind === 'table' ? .96 : .03, t = s.def.kind === 'table'; for (let i = 0; i < n; i++) { const c = i % 6, l = Math.floor(i / 6), px = (c % 3 - 1) * .38, pz = (c > 2 ? .11 : -.11) * 1.1, [lx, lz] = t ? [px * .6, pz] : [px, pz], a = s.rot * PI / 2, ca = Math.cos(a), sa = Math.sin(a); this.items.add('money', x + lx * ca + lz * sa, y0 + l * .047, z - lx * sa + lz * ca, a + ((i * 31) % 7 - 3) * .03, t ? .7 : 1); } if (!t) this.flat.add('glow', x, .03, z, 1.9, 1.5, '#8dff8a', .5); }

  private agent(a: Agent, dt: number, T: number, flying: Map<string, number>) {
    if (a.kind === 'car' || a.kind === 'moto') return this.vehicle(a, T); const f = this.stage.focus; const b = this.of(a); const far = Math.abs(a.x - f.x) + Math.abs(a.z - f.z) > 27; const seated = a.st === 'wait' || a.st === 'eat';
    const inv = 1 / Math.max(dt, .004), vx = (a.x - b.px) * inv, vz = (a.z - b.pz) * inv; b.px = a.x; b.pz = a.z; const sp = Math.min(6, Math.hypot(vx, vz)); b.vx += (vx - b.vx) * Math.min(1, dt * 12); b.vz += (vz - b.vz) * Math.min(1, dt * 12); b.lx += (-b.vx - b.lx) * Math.min(1, dt * 7); b.lz += (-b.vz - b.lz) * Math.min(1, dt * 7); if (far && a.kind !== 'player') return;
    const moving = a.kind === 'player' ? a.v > .5 : a.v > 0, run = moving ? Math.min(1, sp / 2.6 + .25) : 0; if (moving) { const before = Math.floor(b.phase / PI); b.phase += dt * (5.6 + sp * 1.9); if (a.kind === 'player' && Math.floor(b.phase / PI) !== before && a.v > 3) this.part('puff', a.x, .08, a.z, { vy: .35, vx: -b.vx * .08, vz: -b.vz * .08, d: .4, s0: .2, s1: .42, a: .5, drag: 2 }); } b.squash += (0 - b.squash) * Math.min(1, dt * 9); b.et += dt; b.lean += ((moving && a.kind === 'player' ? .07 : 0) - b.lean) * Math.min(1, dt * 8);
    const born = a.kind === 'staff' && this.sim.t > 1 ? Math.min(1, (this.sim.t - a.born) * 2.2) : 1, blink = (T + a.id * 1.37) % 3.7 < .12 ? 1 : 0, mood = a.kind === 'customer' ? (b.et < 2.5 ? (b.emote === 'sad' || b.emote === 'miss' ? -1 : 1) : a.wait > 32 ? -1 : 0) : a.kind === 'player' ? 1 : .6; const show = a.carry.length - (flying.get('a' + a.id) ?? 0), cheer = a.kind === 'customer' && b.et < 1 && b.emote === 'love' && !seated && !a.carry.length;
    const pose: Pose = { x: a.x, y: 0, z: a.z, yaw: a.yaw, scale: born, squash: b.squash, anim: seated ? (a.st === 'eat' ? 'eat' : 'sit') : moving ? 'walk' : cheer ? 'cheer' : a.anim === 'work' ? 'work' : 'idle', phase: b.phase, t: T + a.id * .7, carry: a.carry.length, run, blink, mood, bag: a.bag, broom: a.role === 'cleaner', lean: b.lean }; this.crowd.draw(b.look, pose); this.flat.add('blob', a.x, .028, a.z, .95, undefined, '#ffffff', .7);
    if (!seated && show > 0) { const [x, y, z] = handSpot(a.x, a.z, a.yaw, b.look.size); let h = 0; const bounce = b.n !== show ? (b.n = show, b.squash = Math.max(b.squash, .05), 1) : 0; void bounce; for (let i = 0; i < show; i++) { const k = Math.pow(h, 1.35) * .032, it = a.carry[i]; this.items.add(it, x + b.lx * k, y + h + (moving ? Math.abs(Math.sin(b.phase)) * .03 : 0), z + b.lz * k, a.yaw, .9); h += itemH(it) * .9; } } else b.n = 0;
    if (a.kind === 'player') { this.flat.add('ring', a.x, .032, a.z, 1.15, undefined, '#ffffff', .55); if (a.carry.length >= a.cap) { const top = this.stackTop(a); this.text('MAX', a.x, top[1] + .42, a.z, '#ffd24a', .34, 1); } }
    if (a.vip) this.air.add('glow', a.x, 1, a.z, 2.2, 2.6, '#ffd24a', .35); this.bubble(a, b, dt, T); if (b.et < 1.5) { const k = Math.min(1, b.et * 7), out = b.et > 1.2 ? (1.5 - b.et) / .3 : 1; this.over.add(b.emote, a.x, (seated ? 1.75 : 1.98) + Math.min(.3, b.et * .5), a.z, .58 * k * (1 + .25 * Math.max(0, 1 - b.et * 5)), undefined, '#ffffff', out); }
  }
  /** One bubble per product and shelf, so a busy shop stays readable. */
  private asked = new Set<string>();
  private bubble(a: Agent, b: Body, dt: number, T: number) {
    let L: [string, number][] = []; if (a.kind === 'customer' && b.et > 1.4) { if (a.st === 'wait') L = a.list.filter(i => a.want[i] > 0).map(i => [i, a.want[i]]); else if (a.st === 'queue' && a.q?.queue[0] === a && !a.path.length && a.q.def.kind === 'counter') L = a.list.filter(i => a.want[i] > 0).map(i => [i, a.want[i]]); else if (a.st === 'shop' && a.ux && a.want[a.ux] > 0 && !this.asked.has(a.shelf?.id + a.ux)) { this.asked.add(a.shelf?.id + a.ux); L = [[a.ux, a.want[a.ux]]]; } }
    b.bub += ((L.length ? 1 : 0) - b.bub) * Math.min(1, dt * 14); if (!L.length || b.bub < .05) return; this.order(L, a.x, a.st === 'wait' ? 1.62 : 1.82, a.z, b.bub, a.wait, T);
  }
  private order(L: [string, number][], x: number, y: number, z: number, k: number, wait: number, T: number) { const n = Math.min(3, L.length), w = [1.06, 1.78, 2.5][n - 1] * k, late = wait > 28, sx = late ? Math.sin(T * 24) * .012 : 0; this.over.add('bub' + n, x, y, z, w, .72 * k, late ? '#ffd2c8' : '#ffffff', 1, 0, sx, .5); L.slice(0, n).forEach(([id, q], i) => { const dx = (i - (n - 1) / 2) * .7 * k; this.icon(id, x, y, z, dx - .05 * k, .43 * k, .5 * k); this.text('' + q, x, y, z, '#ffffff', .27 * k, 1, dx + .2 * k, .28 * k); }); }
  private vehicle(a: Agent, T: number) {
    const b = this.of(a), v = Math.min(1, a.v), y = Math.abs(Math.sin(T * 13)) * .015 * v; if (a.kind === 'car') { this.items.add(CARS[a.look % 4], a.x, .2 + y, a.z, PI / 2, 2.7); this.flat.add('ao', a.x, .03, a.z, 4.1, 2.3, '#ffffff', .7); } else { this.items.add('moto', a.x, y, a.z, PI / 2, .95); b.look.hat = 'cap'; b.look.hatColor = '#ffcb3d'; b.look.skirt = undefined; this.crowd.draw(b.look, { x: a.x - .08, y: .28 + y, z: a.z, yaw: PI / 2, scale: 1, squash: 0, anim: 'sit', phase: 0, t: T, carry: 1, run: 0, blink: 0, mood: 1, lean: .1 }); this.flat.add('blob', a.x, .03, a.z, 2.2, 1.1, '#ffffff', .8); }
    b.et += 1 / 60; if (a.q?.queue[0] === a && a.v === 0) { const L = a.list.filter(i => a.want[i] > 0).map(i => [i, a.want[i]] as [string, number]); if (L.length) this.order(L, a.x, 1.55, a.z, 1, a.wait, T); } if (b.et < 1.5) this.over.add(b.emote, a.x, 2 + b.et * .3, a.z, .6, undefined, '#ffffff', Math.min(1, (1.5 - b.et) * 4));
  }
  /** Numbers in the world. */
  text(s: string, x: number, y: number, z: number, c: string, size: number, a = 1, dx = 0, dy = 0) { const cells: string[] = []; for (let i = 0; i < s.length; i++) { const r = s.slice(i); if (r.startsWith(' ')) { const suf = r.trim(); cells.push(suf === 'mil' ? 'nm' : suf === 'mi' ? 'nM' : suf === 'bi' ? 'nB' : 'nT'); break; } const h = s[i]; if (h === '.') continue; cells.push(h === ',' ? 'n.' : h === 'M' ? 'nMAX' : 'n' + h); if (h === 'M') break; } const adv = size * .58, w = (cells.length - 1) * adv; cells.forEach((id, i) => this.over.add(id, x, y, z, id === 'nMAX' ? size * 2 : size, size, c, a, 0, (dx + i * adv - w / 2) / (id === 'nMAX' ? size * 2 : size), dy / size)); }
  private fly(dt: number) {
    const go = (L: Flight[]) => L.filter(q => { if (q.wait > 0) { q.wait -= dt; if (q.cash) this.items.add(q.item, q.fx, q.fy, q.fz, q.spin); return true; } q.t += dt / q.d; if (q.t >= 1) return false; const e = this.at(q.to, q.item), k = q.t, s = k * (2 - k), arc = Math.sin(k * PI) * (.5 + Math.hypot(e[0] - q.fx, e[2] - q.fz) * .22); this.items.add(q.item, q.fx + (e[0] - q.fx) * s, q.fy + (e[1] - q.fy) * s + arc, q.fz + (e[2] - q.fz) * s, q.spin * (1 - k), q.cash ? 1 - k * .3 : .9, q.cash ? k * 6 : 0); return true; }); this.fl = go(this.fl); this.cashFrom = go(this.cashFrom);
  }
  private step(dt: number) {
    if ((this.madeT -= dt) <= 0) { this.madeT = .5; this.made = this.sim.made(); }
    this.parts = this.parts.filter(p => { p.t += dt; if (p.t >= p.d) return false; const k = p.t / p.d, dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vz *= dr; if (p.g) p.vy = Math.max(-2.6, p.vy - p.g * dt); p.x += p.vx * dt; p.y = Math.max(.06, p.y + p.vy * dt); p.z += p.vz * dt; p.rot += p.vr * dt; const s = p.s0 + (p.s1 - p.s0) * k; (p.over ? this.over : this.air).add(p.id, p.x, p.y, p.z, s, p.id === 'sq' ? s * (.35 + .65 * Math.abs(Math.sin(p.rot * 1.7))) : s, p.c, p.a * (k > .65 ? (1 - k) / .35 : 1), p.rot); return true; });
    this.floats = this.floats.filter(f => { f.t += dt; if (f.t > 1.25) return false; const k = Math.min(1, f.t * 8), e = f.t < .22 ? 1 + Math.sin(f.t / .22 * PI) * .28 : 1; this.text(f.text, f.x, f.y + f.t * .9, f.z, f.c, f.s * k * e, f.t > .9 ? (1.25 - f.t) / .35 : 1); return true; });
  }
  private point(T: number) {
    const g = this.guide, a = this.arrow; a.visible = !!g; if (!g) return; const y = g.y + .25 + Math.abs(Math.sin(T * 4)) * .3; a.position.set(g.x, y, g.z); a.rotation.y = T * 2.2; a.scale.setScalar(.95); const p = this.sim.player, dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz); this.flat.add('ring', g.x, .042, g.z, 1.3 + Math.sin(T * 5) * .18, undefined, '#ffc63a', .75);
    if (d > 2.4) { const ang = Math.atan2(-dz, dx) - PI / 2; for (let i = 0; i < 3; i++) { const r = .95 + i * .32 + (T * 1.1 % 1) * .32; this.flat.add('chev', p.x + dx / d * r, .05, p.z + dz / d * r, .42, undefined, '#ffc63a', .95 - Math.abs(i + (T * 1.1 % 1) - 1.4) * .42, ang); } }
  }
}
function itemW(id: string) { let w = seatItem.get(id); if (w === undefined) { const b = model(id).boundingBox!; seatItem.set(id, w = Math.max(.2, b.max.x - b.min.x)); } return w; }
