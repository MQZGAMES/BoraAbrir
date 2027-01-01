import * as THREE from 'three';
import type { LookSave } from '../data/wardrobe';
import { lookOf, type Look } from './characters';
import { Builder } from './builder';
import { uber } from './material';
import { model } from './models';
import { OUTFIT } from './outfit';
import { board, canvas, texture, tint, walkTile } from './room';
import type { Stage } from './stage';
import { World } from './world';

const PI = Math.PI, W = '#ffffff', CREAM = '#fff8ee', WOOD = '#8a5f40', DARK = '#5f4130', NAVY = '#34506e', GOLD = '#e0a94a', LINEN = '#e9dfcf', TOP = .34;
/** What the front camera frames: the whole body or the face. */
const BODY = { y: 1.16, tall: 2.75 }, CLOSE = { y: 1.72, tall: 1.5 };
/** The fitting room of the clothing shop: the character turns on a podium in front of the mirror. */
export class Studio extends World {
  private yaw = .35; private spin = 0; private joy = 0; /** shows the face up close */ near = false; /** two steps, so the camera starts and stops gently */ private aim = 0; private zoom = 0; private look: Look; private room = new THREE.Group(); private off: () => void;
  constructor(stage: Stage, look: LookSave, font: string) {
    super(stage, 4); this.look = lookOf(look, false); stage.mood('#f3eee4', '#b9b4a8'); stage.view(1); stage.studio = { x: 0, ...BODY, z: 0, right: 0, bottom: 0 }; this.build(font); this.group.add(this.room); stage.snap(0, 2);
    const c = stage.r.domElement; let id = -1, x = 0; const down = (e: PointerEvent) => { id = e.pointerId; x = e.clientX; this.spin = 0; }, move = (e: PointerEvent) => { if (e.pointerId !== id) return; const d = (e.clientX - x) * .013; this.yaw += d; this.spin = d * 30; x = e.clientX; }, up = (e: PointerEvent) => { if (e.pointerId === id) id = -1; }; c.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); this.off = () => { c.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  }
  get me() { return { x: 0, z: 0 }; }
  refreshPlayer() { /* the look comes from the menu, see `wear` */ }
  /** Dresses the character; `show` adds the sparkles of a new piece. */
  wear(l: LookSave, show = true, apron = false) { this.look = lookOf(l, apron); if (!show) return; this.joy = .9; for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; this.part('spark', Math.cos(a) * .55, .6 + Math.random() * 1.3, Math.sin(a) * .55 + .1, { vx: Math.cos(a) * .7, vz: Math.sin(a) * .7, vy: .3 + Math.random() * .6, d: .5 + Math.random() * .4, s0: .26, s1: 0, c: i % 2 ? '#fff3b8' : '#a9d3f2', over: true }); } }
  get view() { return this.stage.studio; }
  flip() { this.face(Math.cos(this.yaw) > 0 ? PI + .4 : .35); }
  /** Turns to show the back (bags, capes and hair) or the front. */
  face(yaw: number) { let d = yaw - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.spin = d * 4; }
  dispose() { this.off(); this.stage.studio = null; super.dispose(); this.room.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const k = m.material as THREE.MeshStandardMaterial; if (k !== (uber as unknown)) { k.map?.dispose(); k.dispose(); } }); }
  update(dt: number) {
    const T = this.t += dt, v = this.stage.studio, e = 1 - Math.exp(-Math.min(dt, .025) * 9); this.aim += (+this.near - this.aim) * e; this.zoom += (this.aim - this.zoom) * e; if (v) { v.y = BODY.y + (CLOSE.y - BODY.y) * this.zoom; v.tall = BODY.tall + (CLOSE.tall - BODY.tall) * this.zoom; } this.begin(); this.yaw += this.spin * dt; this.spin *= Math.exp(-dt * 4); this.joy = Math.max(0, this.joy - dt); const hop = this.joy > 0 ? Math.abs(Math.sin(this.joy * 7)) * .07 : 0;
    this.crowd.draw(this.look, { x: 0, y: TOP + hop, z: 0, yaw: this.yaw, scale: 1, squash: this.joy > .75 ? (this.joy - .75) * 1.2 : 0, anim: this.joy > .1 ? 'cheer' : 'idle', phase: 0, t: T, carry: 0, run: 0, blink: T % 3.7 < .12 ? 1 : 0, mood: 1, lean: 0 }); this.flat.add('blob', 0, TOP + .012, 0, 1.15, undefined, W, .75);
    if (Math.random() < dt * 3) this.part('spark', (Math.random() - .5) * 4, .4 + Math.random() * 2, -.5 - Math.random(), { vy: .18, d: 1.1, s0: .05, s1: .16, c: '#fff6d0', a: .8 }); this.step(dt); this.point(T); this.end();
  }
  private build(font: string) {
    const b = new Builder(), back = -2.1, wall = new THREE.Mesh(new THREE.PlaneGeometry(18, 7), new THREE.MeshStandardMaterial({ map: this.paper(), roughness: .9 })); wall.position.set(0, 3, back); wall.receiveShadow = true; const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 14).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: walkTile([9, 7], '#d9b48c', '#c79d72'), roughness: .6 })); floor.position.set(0, 0, 4.6); floor.receiveShadow = true; this.room.add(wall, floor);
    b.box(18, .28, .1, W, { z: back + .05 }, .03, 1).box(18, .09, .08, W, { y: 1.02, z: back + .05 }, .02, 1).box(18, .22, .14, W, { y: 3.3, z: back + .06 }, .04, 1);
    // podium with a ring of bulbs
    b.cyl(1.12, 1.2, .14, W, {}, .03, 48).cyl(.96, 1.02, .2, NAVY, { y: .13 }, .03, 48, '#4c6f95').cyl(.9, .9, .03, CREAM, { y: .315 }, .01, 48).cyl(1.03, 1.03, .03, GOLD, { y: .29 }, .01, 48); for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2; b.ball(.035, '#fff0b0', { x: Math.cos(a) * 1.13, y: .1, z: Math.sin(a) * 1.13 }, 7, 5); } b.cyl(1.9, 1.9, .016, '#c9d3dc', {}, .005, 48).cyl(1.95, 1.95, .012, GOLD, {}, .004, 48);
    // arched mirror and curtains
    const arch = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, PI, false); s.lineTo(-w / 2, 0); return s; }; b.geo(new THREE.ExtrudeGeometry(arch(1.9, 2.95), { depth: .1, bevelEnabled: false, curveSegments: 24 }), GOLD, { y: .1, z: back + .02 }); b.geo(new THREE.ExtrudeGeometry(arch(1.66, 2.72), { depth: .04, bevelEnabled: false, curveSegments: 24 }), '#cdeefa', { y: .2, z: back + .1 }, false, '#fbffff'); for (const [x, y] of [[-.38, 1.1], [.1, 1.5]]) b.box(.1, 1.1, .01, W, { x, y, z: back + .15, rz: -.4 }, .004, 1);
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) b.cap(.13, 2.9, i % 2 ? '#3f6285' : '#2f4a67', { x: s * (1.42 + i * .17), y: 1.55, z: back + .2 + (i % 2) * .06, rx: 0 }, 9); b.box(1.15, .1, .34, GOLD, { x: s * 1.84, y: 1.12, z: back + .24 }, .04, 1); } b.cap(.045, 6.4, GOLD, { y: 3.08, z: back + .24, rz: PI / 2 }, 10);
    for (const s of [-1, 1]) this.rack(b, s * 3.55, s < 0 ? .5 : -.5, s); for (const s of [-1, 1]) { b.geo(model('plantbig'), W, { x: s * 2.25, z: -1.35, s: 1 }, true); this.mannequin(b, s * 2.15, .15, s < 0 ? [['torsof', W], ['stripes', NAVY], ['scarf', '#c8763a']] : [['torso', W], ['collar', W], ['vtie', '#8f2330'], ['vjacket', '#4a4f5c'], ['vlapel', '#4a4f5c']], -s * .5); }
    // boxes and hats at the sides, shown on wide screens
    for (const s of [-1, 1]) { const x = s * 5.9; b.box(1.9, 2.5, .6, WOOD, { x, z: back + .4 }, .05, 1); for (let r = 0; r < 4; r++) { b.box(1.66, .46, .1, DARK, { x, y: .14 + r * .58, z: back + .67 }, .02, 1); for (let i = 0; i < 4; i++) { const px = x - .6 + i * .4, py = .16 + r * .58; if (r % 2) b.box(.3, .2, .24, [NAVY, '#d9c29a', '#3f6b5c', '#a8503a'][(i + r) % 4], { x: px, y: py, z: back + .74 }, .03, 1).box(.31, .05, .25, W, { x: px, y: py + .17, z: back + .74 }, .02, 1); else b.cyl(.15, .15, .2, ['#a8503a', CREAM, NAVY, '#6f7a5a'][(i + r) % 4], { x: px, y: py, z: back + .74 }, .03, 14).cyl(.16, .16, .05, GOLD, { x: px, y: py + .17, z: back + .74 }, .015, 14); } } }
    const m = new THREE.Mesh(b.build(), uber); m.castShadow = m.receiveShadow = true; this.room.add(m); const tex = board('Bem Vestir', NAVY, font), sign = new THREE.Mesh(new THREE.PlaneGeometry(3, 3 * 224 / 1024), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); sign.position.set(0, 3.5, back + .3); this.room.add(sign);
  }
  private paper() { const [c, g] = canvas(1152, 448); g.fillStyle = '#ece4d6'; g.fillRect(0, 0, 1152, 448); for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#f1eadd' : '#e6ddcd'; g.fillRect(i * 48, 0, 48, 448); g.fillStyle = '#d3c6b0'; g.fillRect(i * 48, 0, 1.5, 448); } g.fillStyle = '#cdbfa8'; g.fillRect(0, 350, 1152, 98); for (let i = 0; i < 16; i++) { const x = i * 72 + 8; g.fillStyle = '#b8a88e'; g.fillRect(x, 360, 56, 40); g.fillStyle = '#dccfb9'; g.fillRect(x + 2, 362, 54, 38); g.fillStyle = '#d3c5ae'; g.fillRect(x + 4, 364, 50, 34); } return texture(c); }
  private mannequin(b: Builder, x: number, z: number, parts: [string, string][], ry: number) { b.at({ x, z, ry }, q => { q.cyl(.26, .28, .05, GOLD, {}, .015, 18).cyl(.03, .03, .5, GOLD, { y: .03 }, .005, 8); for (const [id, c] of parts) { if (!OUTFIT[id]) continue; const g = new Builder(); OUTFIT[id](g); q.geo(g.build(), c, { y: .5, s: 1.1 }); } q.cyl(.05, .06, .1, LINEN, { y: 1.02 }, .01, 10).ball(.12, LINEN, { y: 1.22, sy: 1.2 }, 14, 10); }); }
  private rack(b: Builder, x: number, ry: number, k: number) { b.at({ x, z: -.9, ry }, q => { for (const s of [-1, 1]) q.cap(.03, 1.6, GOLD, { x: s * .85, y: .85 }, 8).cap(.03, .6, GOLD, { x: s * .85, y: .05, rx: PI / 2 }, 8); q.cap(.03, 1.75, GOLD, { y: 1.66, rz: PI / 2 }, 8); const C = k < 0 ? ['#a8503a', '#f2e2c6', '#3d6fa8', '#ffffff', '#3f6b5c', '#d9a654', '#34506e', '#8a8f9c'] : ['#2c3e68', '#ffffff', '#8f2330', '#c8a46a', '#7a7f8f', '#1f5a4e', '#5b2150', '#f2e2c6']; C.forEach((c, i) => { const px = -.7 + i * .2, long = k < 0 && i % 3 === 0; q.cap(.01, .1, '#b0a0a8', { x: px, y: 1.6 }, 5).box(.09, long ? 1.05 : .68, .46, c, { x: px, y: 1.52 - (long ? 1.05 : .68) }, .04, 2, tint(c, .2)).box(.07, .3, .62, tint(c, -.06), { x: px, y: 1.2 }, .035, 1); }); }); }
}
