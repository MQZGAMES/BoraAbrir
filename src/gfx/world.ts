import * as THREE from 'three';
import { Crowd } from './characters';
import { Items } from './items';
import { model } from './models';
import { uber } from './material';
import { Sprites } from './sprites';
import type { Stage } from './stage';

const PI = Math.PI, CONF = ['#ff5f6d', '#ffcb3d', '#56c8f0', '#6ccf73', '#b58cf2', '#ff94b8'];
export const CARS = ['c:car_hatchback', 'c:car_sedan', 'c:car_stationwagon', 'c:car_taxi', 'c:car_police'];
export interface Part { id: string; x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; t: number; d: number; s0: number; s1: number; c: string; a: number; rot: number; vr: number; over: boolean; drag: number; }
interface Float { text: string; x: number; y: number; z: number; t: number; c: string; s: number; }
/** What the shops and the town have in common: people, loose objects, sprites, particles, numbers and the guide arrow. */
export abstract class World {
  group = new THREE.Group(); crowd: Crowd; items = new Items(); flat = new Sprites(420, { flat: true, order: 1 }); air = new Sprites(420, { order: 6 }); over = new Sprites(420, { over: true, order: 9 });
  /** Where the floating arrow points. */
  guide: { x: number; z: number; y: number } | null = null; t = 0; private parts: Part[] = []; private floats: Float[] = []; private arrow: THREE.Mesh;
  constructor(protected stage: Stage, people = 72) { this.crowd = new Crowd(people); this.arrow = new THREE.Mesh(model('arrow'), uber); this.arrow.castShadow = true; this.group.add(this.crowd.group, this.items.group, this.flat.mesh, this.air.mesh, this.over.mesh, this.arrow); stage.scene.add(this.group); }
  /** Position of the player. */
  abstract get me(): { x: number; z: number };
  abstract update(dt: number): void;
  abstract refreshPlayer(): void;
  dispose() { this.stage.scene.remove(this.group); this.crowd.dispose(); this.items.dispose(); for (const s of [this.flat, this.air, this.over]) s.dispose(); }
  /** Something used or enjoyed, at home or in the town. */
  protected moment(e: { e: string; x?: number; y?: number; z?: number; use?: string; on?: boolean; rest?: number }) {
    const x = e.x ?? 0, y = e.y ?? 0, z = e.z ?? 0; if (e.e === 'deed') { if (e.on !== undefined) this.poof(x, z, e.use === 'parasol' ? 6 : 3); if (e.use === 'pool') for (let i = 0; i < 22; i++) { const a = Math.random() * 7, v = .6 + Math.random() * 1.8; this.part('dot', x, .1, z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2 + Math.random() * 2, g: 9, d: .8, s0: .16, s1: .06, c: '#dff8ff' }); } else for (let i = 0; i < 5; i++) this.part('spark', x + (Math.random() - .5) * .6, y + .1, z + (Math.random() - .5) * .6, { vy: .9 + Math.random() * .5, d: .6, s0: .25, s1: .05, c: '#ffe27a' }); }
    if (e.e === 'done') for (let i = 0; i < (e.rest ? 9 : 3); i++) this.part(i % 3 ? 'heart' : 'spark', x + (Math.random() - .5) * .7, y + Math.random() * .3, z, { vy: .8 + Math.random() * .6, vx: (Math.random() - .5) * .6, d: 1 + Math.random() * .4, s0: .26, s1: .3, c: i % 3 ? '#ff7d9c' : '#ffd95a', over: true });
  }
  /** Small mark over the thing at hand. */
  protected spot(d?: { x: number; y: number; z: number }) { if (!d) return; const y = d.y + .3 + Math.sin(this.t * 4) * .05; this.over.add('dot', d.x, y, d.z, .17, undefined, '#ffffff', .95); this.over.add('dot', d.x, y, d.z, .1, undefined, '#3fae5f', 1); }
  protected begin() { this.items.begin(); this.crowd.begin(); this.flat.begin(); this.air.begin(); this.over.begin(); }
  protected end() { this.items.end(); this.crowd.end(); this.flat.end(); this.air.end(); this.over.end(); }

  celebrate(n = 90) { const f = this.stage.focus; for (let i = 0; i < n; i++) this.confetti(f.x + (Math.random() - .5) * 8, 4 + Math.random() * 3, f.z + (Math.random() - .5) * 8, 1); }
  float(text: string, x: number, y: number, z: number, c = '#ffffff', s = .5) { this.floats.push({ text, x, y, z, t: 0, c, s }); }
  part(id: string, x: number, y: number, z: number, o: Partial<Part> = {}) { if (this.parts.length > 340) return; this.parts.push({ id, x, y, z, vx: 0, vy: 0, vz: 0, g: 0, t: 0, d: .6, s0: .3, s1: .3, c: '#ffffff', a: 1, rot: 0, vr: 0, over: false, drag: 0, ...o }); }
  poof(x: number, z: number, n: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 7; this.part('puff', x + Math.cos(a) * .3, .2, z + Math.sin(a) * .3, { vx: Math.cos(a) * 1.5, vz: Math.sin(a) * 1.5, vy: .7 + Math.random() * .6, d: .5 + Math.random() * .25, s0: .55, s1: .95, a: .85, drag: 4 }); } }
  confetti(x: number, y: number, z: number, n: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 1 + Math.random() * 2.6; this.part('sq', x, y, z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2.5 + Math.random() * 3, g: 7.5, d: 1.3 + Math.random() * .7, s0: .17, s1: .13, c: CONF[i % CONF.length === 0 ? Math.floor(Math.random() * 6) : i % 6], rot: Math.random() * 6, vr: (Math.random() - .5) * 16, over: true, drag: 1.6 }); } }
  /** Numbers in the world. */
  text(s: string, x: number, y: number, z: number, c: string, size: number, a = 1, dx = 0, dy = 0) { const cells: string[] = []; for (let i = 0; i < s.length; i++) { const r = s.slice(i); if (r.startsWith(' ')) { const suf = r.trim(); cells.push(suf === 'mil' ? 'nm' : suf === 'mi' ? 'nM' : suf === 'bi' ? 'nB' : 'nT'); break; } const h = s[i]; if (h === '.') continue; cells.push(h === ',' ? 'n.' : h === 'M' ? 'nMAX' : 'n' + h); if (h === 'M') break; } const adv = size * .58, w = (cells.length - 1) * adv; cells.forEach((id, i) => this.over.add(id, x, y, z, id === 'nMAX' ? size * 2 : size, size, c, a, 0, (dx + i * adv - w / 2) / (id === 'nMAX' ? size * 2 : size), dy / size)); }
  protected step(dt: number) {
    this.parts = this.parts.filter(p => { p.t += dt; if (p.t >= p.d) return false; const k = p.t / p.d, dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vz *= dr; if (p.g) p.vy = Math.max(-2.6, p.vy - p.g * dt); p.x += p.vx * dt; p.y = Math.max(.06, p.y + p.vy * dt); p.z += p.vz * dt; p.rot += p.vr * dt; const s = p.s0 + (p.s1 - p.s0) * k; (p.over ? this.over : this.air).add(p.id, p.x, p.y, p.z, s, p.id === 'sq' ? s * (.35 + .65 * Math.abs(Math.sin(p.rot * 1.7))) : s, p.c, p.a * (k > .65 ? (1 - k) / .35 : 1), p.rot); return true; });
    this.floats = this.floats.filter(f => { f.t += dt; if (f.t > 1.25) return false; const k = Math.min(1, f.t * 8), e = f.t < .22 ? 1 + Math.sin(f.t / .22 * PI) * .28 : 1; this.text(f.text, f.x, f.y + f.t * .9, f.z, f.c, f.s * k * e, f.t > .9 ? (1.25 - f.t) / .35 : 1); return true; });
  }
  protected point(T: number) {
    const g = this.guide, a = this.arrow; a.visible = !!g; if (!g) return; const y = g.y + .25 + Math.abs(Math.sin(T * 4)) * .3; a.position.set(g.x, y, g.z); a.rotation.y = T * 2.2; a.scale.setScalar(.95); const p = this.me, dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz); this.flat.add('ring', g.x, .042, g.z, 1.3 + Math.sin(T * 5) * .18, undefined, '#ffc63a', .75);
    if (d > 2.4) { const ang = Math.atan2(-dz, dx) - PI / 2; for (let i = 0; i < 3; i++) { const r = .95 + i * .32 + (T * 1.1 % 1) * .32; this.flat.add('chev', p.x + dx / d * r, .05, p.z + dz / d * r, .42, undefined, '#ffc63a', .95 - Math.abs(i + (T * 1.1 % 1) - 1.4) * .42, ang); } }
  }
}
