import * as THREE from 'three';
import { SHAPES, type Pile } from '../data/shapes';
import type { Theme } from '../data/types';
import { fmt } from '../sim/game';
import { local, type Agent, type Ev, type Sim, type Station } from '../sim/sim';
import { beachLook, handSpot, lookOf, randomLook, type Look, type Pose } from './characters';
import type { Build } from '../sim/build';
import { Placed, turn } from '../sim/place';
import { ShopSite } from '../sim/shopsite';
import { Furniture, Ghost, drawOf, dress } from './furnish';
import type { Icons } from './icons';
import { itemH } from './items';
import { model } from './models';
import { uber } from './material';
import { TONES } from './beach';
import { waterline } from './beachscene';
import { Pads } from './pads';
import { Room } from './room';
import type { Stage } from './stage';
import { CARS, World } from './world';

const PI = Math.PI, LEVELS = 6;
interface Flight { item: string; fx: number; fy: number; fz: number; to: string; t: number; d: number; wait: number; spin: number; cash?: boolean; }
interface Body { look: Look; phase: number; lx: number; lz: number; vx: number; vz: number; px: number; pz: number; squash: number; emote: string; et: number; bub: number; lean: number; n: number; }
const SMOKE: Record<string, { x: number; y: number; z: number; c: string; every: number; s: number }> = {
  beachfryer: { x: -.4, y: 1.3, z: 0, c: '#fff6dc', every: .3, s: .42 }, fishpan: { x: -.42, y: 1.3, z: 0, c: '#fff6dc', every: .28, s: .46 }, shrimppan: { x: -.42, y: 1.3, z: 0, c: '#ffe9da', every: .28, s: .46 },
  grill: { x: -.3, y: 1.2, z: 0, c: '#ffffff', every: .22, s: .5 }, fryer: { x: -.2, y: 1.2, z: 0, c: '#fff6dc', every: .3, s: .42 }, donutfryer: { x: -.35, y: 1.25, z: 0, c: '#fff6dc', every: .35, s: .42 }, bakeoven: { x: -.5, y: 2.3, z: -.2, c: '#ffffff', every: .3, s: .6 }, pizzaoven: { x: -.5, y: 2.5, z: -.4, c: '#e8e0e0', every: .22, s: .7 }, roastoven: { x: -.5, y: 2, z: 0, c: '#ffffff', every: .35, s: .5 }, chefstove: { x: -.7, y: 1.7, z: -.1, c: '#ffffff', every: .22, s: .5 }, stewstove: { x: -.55, y: 1.8, z: -.2, c: '#fff1e0', every: .25, s: .55 }, espresso: { x: -.25, y: 1.7, z: 0, c: '#ffffff', every: .3, s: .4 }, wafflestation: { x: -.4, y: 1.35, z: 0, c: '#fff6dc', every: .35, s: .42 }, sink: { x: -.2, y: 1.2, z: .1, c: '#d4f2ff', every: .25, s: .24 }, mixer: { x: -.35, y: 1.5, z: .1, c: '#fffaf0', every: .5, s: .3 },
};
/** People in the water: x, distance from the sand, seed. */
const SWIM: [number, number, number][] = [[1.5, 1.6, 12], [3.1, 2.3, 27], [9.6, 1.9, 33], [14.8, 2.6, 46], [16.3, 1.8, 51], [22, 2.2, 68]];
const seatItem = new Map<string, number>();

/** Work clothes: the colours come from the shop, the face from the seed. */
export function uniformOf(th: Theme, role: string, seed: number): Look {
  const l = randomLook(seed * 977 + 31); l.size = 1; l.stripe = undefined; l.skirt = undefined; l.beard = undefined; l.glasses = seed % 5 === 0;
  if (role === 'manager') return { ...l, shirt: '#2f3650', pants: '#262b40', tie: th.accent, glasses: true, hat: undefined, shoes: '#2b2230' }; if (role === 'cook') return { ...l, shirt: '#ffffff', apron: th.accent, hat: 'chef', hatColor: '#ffffff', pants: '#3b3f4d' }; if (role === 'cleaner') return { ...l, shirt: '#8fd3f0', apron: '#3f8fe0', hat: 'cap', hatColor: '#3f8fe0', pants: '#3d5288' };
  return { ...l, shirt: '#fff8ee', apron: th.uniform, hat: th.hat, hatColor: th.hat === 'chef' || th.hat === 'baker' ? '#ffffff' : th.hat === 'straw' ? '#f0cf86' : th.uniform, pants: '#3d4a68' };
}
/** Draws one running shop. Reads the simulation every frame and reacts to its events; never changes it. */
export class ShopView extends World {
  room: Room; pads: Pads; readonly site: ShopSite; private stuff = new Furniture(); private ghost = new Ghost(); /** build mode, while it is on */ build: Build | null = null; /** key of the selected piece */ mark = ''; private roomKey = ''; private mesh = new Map<string, THREE.Mesh>(); private body = new Map<number, Body>(); private fl: Flight[] = []; private smoke = new Map<string, number>(); private dry = new Map<string, number>(); private trim: THREE.InstancedMesh; private traffic = [{ x: -20, id: 1, v: 6 }, { x: 14, id: 3, v: 5.2 }]; private roomT = 9; private cashFrom: Flight[] = [];
  constructor(public sim: Sim, stage: Stage, private icons: Icons, private font: string) {
    super(stage); this.site = new ShopSite(sim); const th = sim.def.theme; icons.theme = { counter: th.counter, set: th.set }; stage.mood(th.sky, th.ground); this.room = new Room(sim.def, sim.W, font, sim.lay); this.roomKey = this.keyOf(); this.pads = new Pads(icons, font, th.accent, r => this.uniform(r, 7), () => sim.W, sim.D); this.trim = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .25, metalness: .75 }), 40); this.trim.frustumCulled = false; this.trim.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(120), 3); this.trim.receiveShadow = true;
    this.group.add(this.room.group, this.pads.group, this.trim, this.stuff.group, this.ghost.group); this.sync();
  }
  override dispose() { super.dispose(); this.room.dispose(); this.stuff.dispose(); this.ghost.dispose(); this.pads.update([], null, 0, 0, 0); this.trim.dispose(); }
  private get sand() { return this.sim.def.outdoor === 'beach'; }
  get me() { return this.build ? this.stage.focus : this.sim.player; }
  /** What the room drawing depends on. */
  private keyOf() { const l = this.sim.lay; return JSON.stringify([this.sim.W, l.style, l.off.filter(k => k[1] === ':'), Object.entries(l.pos).filter(([k]) => k[1] === ':')]); }
  private held = () => { const g = this.build?.ghost; return g?.from === 'move' ? g.p.k : ''; };
  /** Draws again whatever changed in the layout: walls and floor, stations and furniture. */
  sync() {
    const key = this.keyOf(); if (key !== this.roomKey) { this.roomKey = key; this.rebuild(this.sim.W); } const hide = this.held(), up = new Set(hide ? this.site.riders(hide).map(q => q.u) : []); this.stuff.set(this.sim.lay.items.filter(o => 'i:' + o.u !== hide && !up.has(o.u)).map((o: Placed) => ({ id: drawOf(o), x: o.x, y: this.site.rest(o), z: o.z, yaw: turn(o.r) })));
    const live = new Set(this.sim.stations.map(s => s.id)); for (const [id, m] of this.mesh) if (!live.has(id)) { this.group.remove(m); this.mesh.delete(id); this.worn.delete(id); } for (const s of this.sim.stations) { const m = this.mesh.get(s.id); if (m) { m.position.set(s.x, 0, s.z); m.rotation.y = s.rot * PI / 2; } } this.stage.r.shadowMap.needsUpdate = true;
  }
  repaint(_key: string) { this.sync(); }
  private rebuild(w: number) { const old = this.room; this.group.remove(old.group); old.dispose(); this.room = new Room(this.sim.def, w, this.font, this.sim.lay); this.group.add(this.room.group); }
  /** A piece just set down. */
  drop(x: number, z: number) { this.poof(x, z, 8); this.stage.shake(.06); }

  /* ───── looks ───── */
  uniform(role: string, seed: number): Look { return uniformOf(this.sim.def.theme, role, seed); }
  playerLook(): Look { return lookOf(this.sim.g.s.look); }
  refreshPlayer() { const b = this.body.get(this.sim.player.id); if (b) { b.look = this.playerLook(); b.squash = .25; this.poof(this.sim.player.x, this.sim.player.z, 8); } }
  private of(a: Agent) { let b = this.body.get(a.id); if (!b) { b = { look: a.kind === 'player' ? this.playerLook() : a.kind === 'staff' ? this.uniform(a.role!, a.look % 9999) : this.sand ? beachLook(a.look) : randomLook(a.look), phase: a.id, lx: 0, lz: 0, vx: 0, vz: 0, px: a.x, pz: a.z, squash: 0, emote: '', et: 9, bub: 0, lean: 0, n: 0 }; if (a.vip) { b.look.hat = 'crown'; b.look.hatColor = '#ffc63a'; b.look.shirt = '#8a3fb5'; b.look.size = 1.04; b.look.beard = undefined; } this.body.set(a.id, b); } return b; }

  /* ───── events ───── */
  on(e: Ev) {
    switch (e.e) {
      case 'fly': { const p = this.at(e.from, e.item); this.fl.push({ item: e.item, fx: p[0], fy: p[1], fz: p[2], to: e.to, t: 0, d: e.from === 'truck' ? .55 : .24, wait: 0, spin: Math.random() * 6 }); break; }
      case 'gain': { const n = Math.min(12, 3 + Math.ceil(Math.log10(1 + e.n) * 3)), to = 'a' + this.sim.player.id; for (let i = 0; i < n; i++) this.cashFrom.push({ item: 'money', fx: e.x + (Math.random() - .5) * .5, fy: .1 + Math.random() * .4, fz: e.z + (Math.random() - .5) * .5, to, t: 0, d: .3, wait: i * .028, spin: Math.random() * 6, cash: true }); this.float('+' + fmt(e.n), e.x, 1.2, e.z, '#8dff8a', .52); break; }
      case 'sale': { const [x, z] = this.sim.cashSpot(e.st); for (let i = 0; i < 4; i++) this.cashFrom.push({ item: 'money', fx: e.x, fy: .9, fz: e.z, to: `p${x},${z}`, t: 0, d: .36, wait: i * .05, spin: i, cash: true }); if (e.vip) { this.confetti(e.x, 1.6, e.z, 26); } break; }
      case 'built': if (e.st) { const s = e.st; this.burst(s); this.confetti(s.x, 1.4, s.z, 22); this.stage.shake(.18); } break;
      case 'grow': { this.rebuild(e.w); this.roomKey = this.keyOf(); this.roomT = 0; this.stage.look(e.w - 3.4, 6, 2.2, 1.12); for (let z = .6; z < this.sim.D; z += 1.3) this.poof(e.w - .3, z, 3); for (let x = e.w - 5.5; x < e.w; x += 1.2) { this.poof(x, .5, 3); this.confetti(x, 2.4, 3 + Math.random() * 6, 8); } this.stage.shake(.3); break; }
      case 'emote': { const b = this.body.get(e.id); if (b) { b.emote = e.k; b.et = 0; b.squash = .12; if (e.k === 'love') { const a = this.sim.agents.find(a => a.id === e.id); if (a) for (let i = 0; i < 3; i++) this.part('heart', a.x, 1.7, a.z, { vx: (Math.random() - .5) * .9, vy: 1 + Math.random() * .6, vz: (Math.random() - .5) * .9, d: .9 + i * .15, s0: .16, s1: .24, over: true }); } } break; }
      case 'setup': { const s = e.st; this.burst(s, e.on ? 14 : 8); if (e.on) this.confetti(s.x, 1.9, s.z, 10); break; }
      case 'batch': this.burst(e.st, 5); for (let i = 0; i < 8; i++) this.part('spark', e.st.x + (Math.random() - .5) * 2, 1.2 + Math.random(), e.st.z + .5, { vy: .7, d: .7, s0: .34, s1: 0, c: '#ffe27a', over: true }); break;
      case 'poof': this.poof(e.x, e.z, 8); break;
      case 'layout': this.sync(); break;
      case 'order': { const b = this.body.get(e.who); if (b) { b.squash = .14; b.bub = 0; } const [x, y, z] = this.top(e.st); for (let i = 0; i < 4; i++) this.part('spark', x + (Math.random() - .5) * .8, y + .3, z + (Math.random() - .5) * .8, { vy: .9, d: .5, s0: .24, s1: .04, c: '#ffe27a', over: true }); break; }
      case 'wiped': { const [x, y, z] = this.top(e.st); for (let i = 0; i < 9; i++) this.part(i % 3 ? 'dot' : 'spark', x + (Math.random() - .5) * .9, y + .06, z + (Math.random() - .5) * .9, { vy: .5 + Math.random() * .5, d: .6 + Math.random() * .3, s0: i % 3 ? .1 : .32, s1: .02, c: i % 3 ? '#dff6ff' : '#ffffff', over: true }); break; }
      case 'pay': { const p = this.sim.player; if (Math.random() < .55) this.cashFrom.push({ item: 'money', fx: p.x, fy: .9, fz: p.z, to: `p${e.pad.x + (Math.random() - .5) * .8},${e.pad.z + (Math.random() - .5) * .8}`, t: 0, d: .26, wait: 0, spin: Math.random() * 6, cash: true }); break; }
    }
  }

  /* ───── particles ───── */
  private burst(s: Station, n = 16) { for (let i = 0; i < n; i++) { const k = i / n * 4, e = Math.floor(k), f = k - e, x = e === 0 ? s.x0 + (s.x1 - s.x0) * f : e === 1 ? s.x1 : e === 2 ? s.x1 - (s.x1 - s.x0) * f : s.x0, z = e === 0 ? s.z0 : e === 1 ? s.z0 + (s.z1 - s.z0) * f : e === 2 ? s.z1 : s.z1 - (s.z1 - s.z0) * f; this.part('puff', x, .2, z, { vx: (x - s.x) * 1.6, vz: (z - s.z) * 1.6, vy: .5 + Math.random() * .7, d: .55 + Math.random() * .3, s0: .6, s1: 1.05, a: .9, drag: 4 }); } }

  /* ───── product positions ───── */
  private pile(s: Station, p: Pile, item: string, i: number): [number, number, number] { const nx = p.nx ?? 1, nz = p.nz ?? 1, c = i % (nx * nz), lv = Math.floor(i / (nx * nz)), [x, z] = local(s, p.x + (c % nx) * (p.dx ?? .5), p.z + Math.floor(c / nx) * (p.dz ?? .5)); return [x, p.y + lv * itemH(item) * (p.s ?? 1), z]; }
  /** Slot i of an item kept in a station, or null when it is not drawn there. */
  private slot(s: Station, item: string, i: number): [number, number, number, number] | null {
    const sh = SHAPES[s.def.model]; if (s.def.kind === 'bin') return [s.x, .9, s.z, .8]; if (s.def.kind === 'table') { const a = i * 2.1, [bx, by, bz] = this.top(s); return [bx + Math.cos(a) * .12 * Math.min(1, i), by + Math.floor(i / 2) * .09, bz + Math.sin(a) * .12 * Math.min(1, i), 1]; }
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
  private seatPos(s: Station, x: number, z: number, i: number): [number, number, number] { const [bx, by, bz] = this.top(s), low = !!SHAPES[s.def.model].board, r = low ? .25 : .36, dx = x - bx, dz = z - bz, d = Math.hypot(dx, dz) || 1, side = i ? (i & 1 ? 1 : -1) * (low ? .17 : .2) : 0; return [bx + dx / d * r - dz / d * side, by + .005, bz + dz / d * r + dx / d * side]; }
  /** Centre and height of a table top. */
  private top(s: Station): [number, number, number] { const k = SHAPES[s.def.model].board; if (!k) return [s.x, .96, s.z]; const [x, z] = local(s, k[0], k[2]); return [x, k[1], z]; }
  /** Model of a station now. Places that are set up by hand look reserved until someone brings the kit; each keeps its own colours. */
  private skin(s: Station) { if (!s.def.setup) return this.icons.variant(s.def.model); return this.sim.ready(s) ? `${s.def.model}@${[...s.id].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length}` : s.def.model + '_off'; }

  /* ───── frame ───── */
  update(dt: number) {
    const sim = this.sim, T = this.t += dt, f = this.stage.focus; this.begin(); this.asked.clear(); const flying = new Map<string, number>(); for (const q of this.fl) flying.set(q.to, (flying.get(q.to) ?? 0) + 1);
    this.roomT += dt; if (this.roomT < 1) { const k = this.roomT, e = 1 - Math.pow(1 - k, 3) * Math.cos(k * 9); this.room.inside.scale.y = Math.max(.01, e); } else this.room.inside.scale.y = 1;
    const held = this.held(); for (const [lx, y, lz, id, of] of this.room.lamps) { let x = lx, z = lz; if (of) { const s = sim.byId.get(of); if (!s || held === 's:' + of) continue; x = s.x; z = s.z; } this.items.add(id, x, y, z); this.flat.add('glow', x, .035, z, 5.2, 5.2, '#fff2cc', .2); this.air.add('glow', x, y + .05, z, 1.1, 1.1, '#ffdf9a', .5); } this.room.bulbs.forEach((b, i) => { const on = .55 + .45 * Math.sin(T * 4 + i * 1.6); this.air.add('dot', b[0], b[1], b[2], .11, .11, '#fff2b0', 1); this.air.add('glow', b[0], b[1], b[2] + .05, .5, .5, '#ffcf5a', on * .8); });
    let trims = 0; const M = new THREE.Matrix4(), TC = new THREE.Color();
    for (const s of sim.stations) {
      let m = this.mesh.get(s.id); if (!m) { m = new THREE.Mesh(model(this.skin(s)), uber); m.castShadow = m.receiveShadow = true; m.rotation.y = s.rot * PI / 2; m.position.set(s.x, 0, s.z); this.mesh.set(s.id, m); this.group.add(m); } m.visible = held !== 's:' + s.id; if (!m.visible) continue;
      let age = sim.t - s.born; if (s.def.setup) { const id = this.skin(s), old = this.worn.get(s.id); if (old?.id !== id) { this.worn.set(s.id, { id, t: old ? sim.t : -9 }); m.geometry = model(id); } age = Math.min(age, sim.t - this.worn.get(s.id)!.t); } const k = Math.min(1, age / .75), pop = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 10) : 1, j = s.jolt > 0 ? Math.sin(s.jolt * 30) * .035 * (s.jolt / .35) : 0, work = s.busy && s.def.kind === 'producer' ? Math.sin(T * 22 + s.x) * .0035 : 0; m.scale.set(pop * (1 - j), Math.max(.01, pop * (1 + j + work)), pop * (1 - j)); const w = s.x1 - s.x0, d = s.z1 - s.z0;
      this.flat.add('ao', s.x, .022, s.z, w * 1.5 + .35, d * 1.5 + .35, '#ffffff', (s.def.setup && !sim.ready(s) ? .12 : s.def.kind === 'table' ? .38 : .62) * Math.min(1, pop)); const lv = sim.lvl(s); if (lv >= 4 && trims < 40 && s.def.kind !== 'table') { M.makeScale(w + .1, .09, d + .1).setPosition(s.x, .045, s.z); this.trim.setMatrixAt(trims, M); this.trim.setColorAt(trims++, TC.set(lv >= 10 ? '#ffc63a' : lv >= 7 ? '#e6ecf5' : '#d98d52')); }
      if (s.def.parasol) {
        const on = !sim.lay.shut.includes(s.id);
        this.items.add(drawOf({ i: 'umbrella', c: 0, on: on ? 1 : undefined }), s.x, 0, s.z, m.rotation.y);
        if (on) this.flat.add('blob', s.x + .15, .028, s.z + .1, 2.55, undefined, '#ffffff', .42);
      }
      this.goods(s, flying); this.signals(s, dt, T); const smoke = SMOKE[s.def.model]; if (smoke && s.busy && Math.abs(s.x - f.x) + Math.abs(s.z - f.z) < 20) { let n = (this.smoke.get(s.id) ?? 0) - dt; if (n <= 0) { n = smoke.every * (.7 + Math.random() * .6); const [x, z] = local(s, smoke.x + (Math.random() - .5) * .4, smoke.z + (Math.random() - .5) * .3); this.part('puff', x, smoke.y, z, { vy: .75, vx: .12, vz: -.1, d: 1.25, s0: smoke.s * .35, s1: smoke.s * 1.15, c: smoke.c, a: .5 }); } this.smoke.set(s.id, n); } if (s.def.model === 'pizzaoven') { const [x, z] = local(s, -.5, 1); this.air.add('glow', x, .95, z, 1.7 + Math.sin(T * 11 + s.x) * .12, 1.3, '#ff8f2e', .55 + Math.sin(T * 17) * .08); }
      if (s.cash > 0) this.cash(s); if ((s.def.kind === 'counter' || s.def.kind === 'checkout') && !s.def.auto && !s.cashier) { const [x, z] = sim.workSpot(s), want = s.queue.length > 0 && !s.attended; this.flat.add('ring', x, .04, z, want ? 1.15 + Math.sin(T * 5) * .13 : 1.05, undefined, want ? '#ffb41f' : '#ffffff', want ? .95 : .5); this.flat.add('foot', x, .045, z, .5, .5, want ? '#ffffff' : '#ffffff', .85, PI / 4); }
    }
    this.trim.count = trims; this.trim.visible = trims > 0; if (trims) { this.trim.instanceMatrix.needsUpdate = true; this.trim.instanceColor!.needsUpdate = true; }
    for (const a of sim.agents) this.agent(a, dt, T, flying); if (this.body.size > 90) { const live = new Set(sim.agents.map(a => a.id)); for (const k of this.body.keys()) if (!live.has(k)) this.body.delete(k); }
    if (sim.truck.phase) { const v = sim.truck.phase === 2 ? 0 : 1; this.items.add('truck', sim.truck.x, v * Math.abs(Math.sin(T * 14)) * .02, sim.D + 3.05, PI / 2); this.flat.add('ao', sim.truck.x, .03, sim.D + 3.05, 6.2, 3.1, '#ffffff', .7); }
    if (this.room.shore) { this.room.shore.update(T); this.bathers(T, dt); } else for (const c of this.traffic) { c.x -= c.v * dt; if (c.x < -32) { c.x = 46 + Math.random() * 16; c.id = Math.floor(Math.random() * 5); c.v = 4.6 + Math.random() * 2; } this.items.add(CARS[c.id], c.x, .2, sim.D + 4.3, -PI / 2, 2.7); this.flat.add('ao', c.x, .03, sim.D + 4.3, 4.1, 2.3, '#ffffff', .7); }
    dress(this.flat, this.air, sim.lay.items, o => this.site.rest(o), T, (x, z) => Math.abs(x - f.x) + Math.abs(z - f.z) < 24); this.plan(T);
    this.pads.update(this.build ? [] : sim.pads, sim.lastPad, sim.g.s.money, T, dt); this.fly(dt); if ((this.madeT -= dt) <= 0) { this.madeT = .5; this.made = sim.made(); } this.step(dt); this.point(T);
    this.end();
  }
  /** Life on the water: people enjoying the waves and a boat passing by. They are only scenery. */
  private bathers(T: number, dt: number) {
    const z = waterline(this.sim.D); SWIM.forEach(([x, d, seed], i) => { const k = T * .9 + i * 2.1, up = Math.sin(k) * .07, px = x + Math.sin(T * .16 + i) * .5; this.crowd.draw(this.swim[i] ??= { ...beachLook(seed), hat: undefined }, { x: px, y: -.5 - d * .09 + up, z: z + d, yaw: Math.sin(T * .2 + i * 1.7) * 1.4 + (i & 1 ? PI : 0), scale: 1, squash: 0, anim: Math.sin(T * .35 + i * 2) > .35 ? 'cheer' : 'idle', phase: 0, t: T + i, carry: 0, run: 0, blink: 0, mood: 1, lean: 0 }); this.flat.add('ring', px, .05, z + d, 1.1 + Math.sin(k) * .12, undefined, '#ffffff', .5); });
    const c = this.traffic[0]; c.x -= 1.5 * dt; if (c.x < -30) c.x = 46; this.items.add('boat', c.x, -.1 + Math.sin(T * 1.4) * .05, z + 6.6, -PI / 2, 1.1); this.flat.add('ao', c.x + 1.9, .05, z + 6.6, 2.6, 1.3, '#ffffff', .25);
  }
  /** What build mode adds to the picture: the piece held and the one selected. */
  private plan(T: number) {
    const b = this.build, g = b?.ghost, p = g?.p; let id = ''; if (p) { const s = this.sim.byId.get(p.k.slice(2)); id = p.item ? drawOf({ i: p.item.id, c: p.c ?? 0, on: 1 }) : s && p.station ? this.skin(s) : p.station ? p.def?.setup ? p.model! + '_off' : this.icons.variant(p.model!) : p.model!; }
    this.ghost.show(p ?? null, { id, y: p?.item ? this.site.rest({ i: p.item.id, x: p.x, z: p.z, r: p.r, c: p.c ?? 0, u: -1 }) : 0, ok: !g?.why, snap: !!b?.snap, t: T }); if (!b || g || !this.mark) return; const m = this.site.piece(this.mark); if (m && m.spot !== 'wall') { const k = .3 + Math.sin(T * 5) * .05; this.flat.add('sq', m.x, .05, m.z, m.w + k, m.d + k, '#ffd14a', .6, turn(m.r)); }
  }
  private swim: Look[] = []; private worn = new Map<string, { id: string; t: number }>();
  private goods(s: Station, flying: Map<string, number>) {
    const draw = (item: string, n: number, yawed = true) => { n -= flying.get(`s${s.id}:${item}`) ?? 0; for (let i = 0; i < Math.min(n, 40); i++) { const p = this.slot(s, item, i); if (!p) break; this.items.add(item, p[0], p[1], p[2], s.rot * PI / 2 + (yawed ? ((i * 37) % 11 - 5) * .025 : 0), p[3]); } };
    if (s.def.kind === 'table') { const d = this.sim.def.dirty; if (d) draw(d, s.stock[d] ?? 0); for (const q of s.seats) { const gone = flying.get(`t${s.id}:${q.i}`) ?? 0; for (let i = 0; i < q.food.length - gone; i++) { const p = this.seatPos(s, q.x, q.z, q.food.length > 1 ? i + 1 : 0), eat = q.who?.st === 'eat' ? Math.max(.35, 1 - q.who.t / 9) : 1; this.items.add(q.food[i], p[0], p[1], p[2], q.yaw, .88, 0, 0, eat); } } return; }
    const ids = [...(s.make?.out ? [s.make.out] : []), ...(s.make?.in ? Object.keys(s.make.in) : []), ...(s.def.holds ?? [])]; for (const i of ids) { const n = s.stock[i] ?? 0; if (n > 0) draw(i, n, !s.def.holds); }
  }
  /** Progress of slow machines and bubbles that say what is missing. */
  private signals(s: Station, dt: number, T: number) {
    const sh = SHAPES[s.def.model], m = s.make; if (m && !m.truck && s.busy && m.time >= 2.8) { const y = sh.h + .55, w = 1.05; this.over.add('sq', s.x, y, s.z, w * 1.34, .3, '#4a2a3c', .75); const k = Math.max(.02, s.prog); this.over.add('sq', s.x, y, s.z, w * 1.26 * k, .2, '#ffc63a', 1, 0, -(1 - k) / (2 * k) * .8 , 0); }
    let miss = ''; if (m?.in && !s.busy && !(m.out && (s.stock[m.out] ?? 0) >= this.sim.cap(s, m.out))) for (const i in m.in) if (i !== this.sim.def.dirty && (s.stock[i] ?? 0) < m.in[i]) { miss = i; break; } if (!miss && s.def.holds) { const made = this.made; for (const i of s.def.holds) if (!(s.stock[i] > 0) && made.has(i)) { miss = i; break; } } if (s.def.setup && !this.sim.ready(s)) miss = s.def.setup.item;
    const d = miss ? (this.dry.get(s.id) ?? 0) + dt : 0; this.dry.set(s.id, d); if (d > 1.2) { const k = Math.min(1, (d - 1.2) * 5), y = (s.def.setup ? .7 : sh.h) + .55 + Math.sin(T * 3 + s.x) * .05; this.over.add('bub1', s.x, y, s.z, 1.06 * k, .72 * k, '#ffffff', .96, 0, 0, .5); this.icon(miss, s.x, y, s.z, 0, .44 * k, .46 * k); this.over.add('alert', s.x, y, s.z, .27 * k, undefined, '#ffffff', 1, 0, 1.55, 2.3); }
  }
  private made = new Set<string>(); private madeT = 0;
  private icon(id: string, x: number, y: number, z: number, dx: number, dy: number, s: number) { this.over.add(id, x, y, z, s, s, '#ffffff', 1, 0, dx / s, dy / s); }
  private cash(s: Station) { const [x, z] = this.sim.cashSpot(s), n = Math.min(30, 1 + Math.floor(s.cash / (3 * this.sim.def.scale))), t = s.def.kind === 'table', y0 = t ? this.top(s)[1] : .03; for (let i = 0; i < n; i++) { const c = i % 6, l = Math.floor(i / 6), px = (c % 3 - 1) * .38, pz = (c > 2 ? .11 : -.11) * 1.1, [lx, lz] = t ? [px * .6, pz] : [px, pz], a = s.rot * PI / 2, ca = Math.cos(a), sa = Math.sin(a); this.items.add('money', x + lx * ca + lz * sa, y0 + l * .047, z - lx * sa + lz * ca, a + ((i * 31) % 7 - 3) * .03, t ? .7 : 1); } if (!t) this.flat.add('glow', x, .03, z, 1.9, 1.5, '#8dff8a', .5); }

  private agent(a: Agent, dt: number, T: number, flying: Map<string, number>) {
    if (a.kind === 'car' || a.kind === 'moto') return this.vehicle(a, T); const f = this.stage.focus; const b = this.of(a); const far = Math.abs(a.x - f.x) + Math.abs(a.z - f.z) > 27; const seated = a.st === 'wait' || a.st === 'eat' || a.st === 'order';
    const inv = 1 / Math.max(dt, .004), vx = (a.x - b.px) * inv, vz = (a.z - b.pz) * inv; b.px = a.x; b.pz = a.z; const sp = Math.min(6, Math.hypot(vx, vz)); b.vx += (vx - b.vx) * Math.min(1, dt * 12); b.vz += (vz - b.vz) * Math.min(1, dt * 12); b.lx += (-b.vx - b.lx) * Math.min(1, dt * 7); b.lz += (-b.vz - b.lz) * Math.min(1, dt * 7); if (far && a.kind !== 'player') return;
    const moving = a.kind === 'player' ? a.v > .5 : a.v > 0, run = moving ? Math.min(1, sp / 2.6 + .25) : 0; if (moving) { const before = Math.floor(b.phase / PI); b.phase += dt * (5.6 + sp * 1.9); if (a.kind === 'player' && Math.floor(b.phase / PI) !== before && a.v > 3) this.part('puff', a.x, .08, a.z, { vy: .35, vx: -b.vx * .08, vz: -b.vz * .08, d: .4, s0: .2, s1: .42, a: .5, drag: 2 }); } b.squash += (0 - b.squash) * Math.min(1, dt * 9); b.et += dt; b.lean += ((moving && a.kind === 'player' ? .07 : 0) - b.lean) * Math.min(1, dt * 8);
    const born = a.kind === 'staff' && this.sim.t > 1 ? Math.min(1, (this.sim.t - a.born) * 2.2) : 1, blink = (T + a.id * 1.37) % 3.7 < .12 ? 1 : 0, mood = a.kind === 'customer' ? (b.et < 2.5 ? (b.emote === 'sad' || b.emote === 'miss' ? -1 : 1) : a.wait > 32 ? -1 : 0) : a.kind === 'player' ? 1 : .6; const show = a.carry.length - (flying.get('a' + a.id) ?? 0), cheer = a.kind === 'customer' && b.et < 1 && b.emote === 'love' && !seated && !a.carry.length;
    const pose: Pose = { x: a.x, y: 0, z: a.z, yaw: a.yaw, scale: born, squash: b.squash, anim: seated ? (a.st === 'eat' ? 'eat' : 'sit') : moving ? 'walk' : cheer ? 'cheer' : a.anim === 'work' ? 'work' : 'idle', phase: b.phase, t: T + a.id * .7, carry: a.carry.length, run, blink, mood, bag: a.bag, broom: a.role === 'cleaner', lean: b.lean }; if (this.build && a.kind === 'player') return; this.crowd.draw(b.look, pose); this.flat.add('blob', a.x, .028, a.z, .95, undefined, '#ffffff', .7);
    if (!seated && show > 0) { const [x, y, z] = handSpot(a.x, a.z, a.yaw, b.look.size); let h = 0; if (a.role === 'waiter') { this.items.add('i_tray', x + Math.sin(a.yaw) * .06, y - .02, z + Math.cos(a.yaw) * .06, a.yaw); h = .03; } const bounce = b.n !== show ? (b.n = show, b.squash = Math.max(b.squash, .05), 1) : 0; void bounce; for (let i = 0; i < show; i++) { const k = Math.pow(h, 1.35) * .032, it = a.carry[i]; this.items.add(it, x + b.lx * k, y + h + (moving ? Math.abs(Math.sin(b.phase)) * .03 : 0), z + b.lz * k, a.yaw, .9); h += itemH(it) * .9; } } else b.n = 0;
    if (a.kind === 'player') { this.flat.add('ring', a.x, .032, a.z, 1.15, undefined, '#ffffff', .55); if (a.carry.length >= a.cap) { const top = this.stackTop(a); this.text('MAX', a.x, top[1] + .42, a.z, '#ffd24a', .34, 1); } }
    if (a.vip) this.air.add('glow', a.x, 1, a.z, 2.2, 2.6, '#ffd24a', .35); this.bubble(a, b, dt, T); if (b.et < 1.5) { const k = Math.min(1, b.et * 7), out = b.et > 1.2 ? (1.5 - b.et) / .3 : 1; this.over.add(b.emote, a.x, (seated ? 1.75 : 1.98) + Math.min(.3, b.et * .5), a.z, .58 * k * (1 + .25 * Math.max(0, 1 - b.et * 5)), undefined, '#ffffff', out); }
  }
  /** One bubble per product and shelf, so a busy shop stays readable. */
  private asked = new Set<string>();
  private bubble(a: Agent, b: Body, dt: number, T: number) {
    let L: [string, number][] = []; if (a.kind === 'customer' && b.et > 1.4) { if (a.st === 'order') { const y = 1.62 + Math.sin(T * 5 + a.id) * .04; this.over.add('bub1', a.x, y, a.z, .74, .56, '#fff3cf', 1, 0, 0, .5); for (let i = 0; i < 3; i++) this.over.add('dot', a.x, y, a.z, .13, undefined, '#8a4b2a', 1, 0, (i - 1) * 1.25, 2.2 + Math.max(0, Math.sin(T * 6 - i)) * .5); } else if (a.st === 'wait') L = a.list.filter(i => a.want[i] > 0).map(i => [i, a.want[i]]); else if (a.st === 'queue' && a.q?.queue[0] === a && !a.path.length && a.q.def.kind === 'counter') L = a.list.filter(i => a.want[i] > 0).map(i => [i, a.want[i]]); else if (a.st === 'shop' && a.ux && a.want[a.ux] > 0 && !this.asked.has(a.shelf?.id + a.ux)) { this.asked.add(a.shelf?.id + a.ux); L = [[a.ux, a.want[a.ux]]]; } }
    b.bub += ((L.length ? 1 : 0) - b.bub) * Math.min(1, dt * 14); if (!L.length || b.bub < .05) return; this.order(L, a.x, a.st === 'wait' ? 1.62 : 1.82, a.z, b.bub, a.wait, T);
  }
  private order(L: [string, number][], x: number, y: number, z: number, k: number, wait: number, T: number) { const n = Math.min(3, L.length), w = [1.06, 1.78, 2.5][n - 1] * k, late = wait > 28, sx = late ? Math.sin(T * 24) * .012 : 0; this.over.add('bub' + n, x, y, z, w, .72 * k, late ? '#ffd2c8' : '#ffffff', 1, 0, sx, .5); L.slice(0, n).forEach(([id, q], i) => { const dx = (i - (n - 1) / 2) * .7 * k; this.icon(id, x, y, z, dx - .05 * k, .43 * k, .5 * k); this.text('' + q, x, y, z, '#ffffff', .27 * k, 1, dx + .2 * k, .28 * k); }); }
  private vehicle(a: Agent, T: number) {
    const b = this.of(a), v = Math.min(1, a.v), y = Math.abs(Math.sin(T * 13)) * .015 * v; if (a.kind === 'car') { this.items.add(CARS[a.look % 4], a.x, .2 + y, a.z, PI / 2, 2.7); this.flat.add('ao', a.x, .03, a.z, 4.1, 2.3, '#ffffff', .7); } else { this.items.add('moto', a.x, y, a.z, PI / 2, .95); b.look.hat = 'cap'; b.look.hatColor = '#ffcb3d'; b.look.skirt = undefined; this.crowd.draw(b.look, { x: a.x - .08, y: .28 + y, z: a.z, yaw: PI / 2, scale: 1, squash: 0, anim: 'sit', phase: 0, t: T, carry: 1, run: 0, blink: 0, mood: 1, lean: .1 }); this.flat.add('blob', a.x, .03, a.z, 2.2, 1.1, '#ffffff', .8); }
    b.et += 1 / 60; if (a.q?.queue[0] === a && a.v === 0) { const L = a.list.filter(i => a.want[i] > 0).map(i => [i, a.want[i]] as [string, number]); if (L.length) this.order(L, a.x, 1.55, a.z, 1, a.wait, T); } if (b.et < 1.5) this.over.add(b.emote, a.x, 2 + b.et * .3, a.z, .6, undefined, '#ffffff', Math.min(1, (1.5 - b.et) * 4));
  }
  private fly(dt: number) {
    const go = (L: Flight[]) => L.filter(q => { if (q.wait > 0) { q.wait -= dt; if (q.cash) this.items.add(q.item, q.fx, q.fy, q.fz, q.spin); return true; } q.t += dt / q.d; if (q.t >= 1) return false; const e = this.at(q.to, q.item), k = q.t, s = k * (2 - k), arc = Math.sin(k * PI) * (.5 + Math.hypot(e[0] - q.fx, e[2] - q.fz) * .22); this.items.add(q.item, q.fx + (e[0] - q.fx) * s, q.fy + (e[1] - q.fy) * s + arc, q.fz + (e[2] - q.fz) * s, q.spin * (1 - k), q.cash ? 1 - k * .3 : .9, q.cash ? k * 6 : 0); return true; }); this.fl = go(this.fl); this.cashFrom = go(this.cashFrom);
  }
}
function itemW(id: string) { let w = seatItem.get(id); if (w === undefined) { const b = model(id).boundingBox!; seatItem.set(id, w = Math.max(.2, b.max.x - b.min.x)); } return w; }
