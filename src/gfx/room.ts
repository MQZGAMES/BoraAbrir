import * as THREE from 'three';
import type { BusinessDef, Theme } from '../data/types';
import { Builder } from './builder';
import { model } from './models';
import { uber } from './material';
import { beachEdge, beachGround, beachOutside } from './beachscene';
import type { Shore } from './shore';
import { floorOf, paintOf } from '../data/finish';
import type { ShopLay } from '../sim/place';
import { SPAN, paintFloor, shine, wallMat } from './finishes';

const PI = Math.PI, WHITE = '#ffffff', H = 2.9;
export type Ctx = CanvasRenderingContext2D;
/** `k` paints the same drawing with more pixels; coordinates stay the same. */
export const canvas = (w: number, h: number, k = 1) => { const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = Math.round(w * k); c.height = Math.round(h * k); g.scale(c.width / w, c.height / h); return [c, g] as const; };
export const tint = (c: string, k: number) => { const o = new THREE.Color(c); k > 0 ? o.lerp(new THREE.Color('#fff'), k) : o.lerp(new THREE.Color('#3a1f2c'), -k); return '#' + o.getHexString(); };
export const texture = (c: HTMLCanvasElement, repeat?: [number, number]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; };
let seed = 1; export const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; export const reseed = (n: number) => { seed = n; };

/** Floor painting: pattern of the theme, kitchen zone, wear and baked shading along the walls. On sand only the boards of the kitchen are painted. */
function floorCanvas(t: Theme, W: number, D: number, own: Record<string, string> = {}) {
  const deck = t.floor === 'sand', S = 64, FW = W * S, FH = D * S, [c, g] = canvas(FW, FH, Math.max(.5, Math.min(1.75, 4096 / Math.max(FW, FH), Math.sqrt(6e6 / (FW * FH))))); seed = 7; g.fillStyle = t.floorA; g.fillRect(0, 0, FW, FH);
  const box = (x: number, y: number, w: number, h: number, col: string, r = 0) => { g.fillStyle = col; g.beginPath(); g.roundRect(x * S, y * S, w * S, h * S, r * S); g.fill(); };
  const jitter = (col: string, k = .05) => tint(col, (rnd() - .5) * k * 2);
  const zone = (kind: Theme['floor'], A: string, B: string, y0: number, y1: number) => {
    g.save(); g.beginPath(); g.rect(0, y0 * S, FW, (y1 - y0) * S); g.clip(); g.fillStyle = tint(B, -.16); g.fillRect(0, y0 * S, FW, (y1 - y0) * S);
    if (kind === 'check') for (let y = Math.floor(y0); y < y1; y++) for (let x = 0; x < W; x++) { const a = (x + y) & 1; box(x + .012, y + .012, .976, .976, jitter(a ? A : B, .035), .05); box(x + .07, y + .06, .86, .05, 'rgba(255,255,255,.28)', .03); }
    else if (kind === 'tile') for (let y = Math.floor(y0); y < y1; y++) for (let x = 0; x < W; x++) { box(x + .018, y + .018, .964, .964, jitter(rnd() < .3 ? B : A, .03), .06); box(x + .08, y + .07, .84, .045, 'rgba(255,255,255,.22)', .03); }
    else if (kind === 'wood') for (let y = Math.floor(y0 * 2); y < y1 * 2; y++) { let x = -rnd() * 3; while (x < W) { const w = 2.2 + rnd() * 1.6, col = jitter(rnd() < .5 ? A : B, .1); box(x + .01, y / 2 + .012, w - .02, .476, col, .02); g.strokeStyle = 'rgba(90,45,20,.10)'; g.lineWidth = 1.4; for (let i = 0; i < 3; i++) { const yy = (y / 2 + .1 + i * .14 + rnd() * .03) * S; g.beginPath(); g.moveTo((x + .1) * S, yy); g.bezierCurveTo((x + w * .3) * S, yy + 3, (x + w * .6) * S, yy - 3, (x + w - .1) * S, yy); g.stroke(); } box(x + .03, y / 2 + .03, w - .06, .035, 'rgba(255,255,255,.16)', .01); x += w; } }
    else { // herringbone: each row starts one tile further, columns fill the gaps
      const u = .36, n = 4, N = 46; g.translate(W / 2 * S, (y0 + y1) / 2 * S); g.rotate(PI / 4); const plank = (x: number, y: number, w: number, h: number) => { box(x * u + .012, y * u + .012, w * u - .024, h * u - .024, jitter(rnd() < .5 ? A : B, .11), .02); box(x * u + .03, y * u + .028, w > h ? w * u - .06 : .025, w > h ? .025 : h * u - .06, 'rgba(255,255,255,.15)'); };
      for (let r = -N; r < N; r++) for (let k = -7; k < 7; k++) { plank(r + 2 * n * k, r, n, 1); plank(r, r - 2 * n + 1 + 2 * n * k, 1, n); }
    }
    g.restore();
  };
  if (t.kitchenZ > 0) { if (own.cozinha) paintFloor(g, S, [[0, 0, W, t.kitchenZ]], floorOf(own.cozinha, 'white')); else zone(deck ? 'wood' : 'tile', t.kitchenA, t.kitchenB, 0, t.kitchenZ); } if (deck) return texture(c); if (own.salao) paintFloor(g, S, [[0, t.kitchenZ, W, D]], floorOf(own.salao, 'oak')); else zone(t.floor, t.floorA, t.floorB, t.kitchenZ, D);
  if (t.kitchenZ > 0) { box(0, t.kitchenZ - .07, W, .14, tint(t.accent, .08)); box(0, t.kitchenZ - .07, W, .03, 'rgba(255,255,255,.35)'); }
  const shade = (x0: number, y0: number, x1: number, y1: number, a: number) => { const k = g.createLinearGradient(x0 * S, y0 * S, x1 * S, y1 * S); k.addColorStop(0, `rgba(70,30,45,${a})`); k.addColorStop(1, 'rgba(70,30,45,0)'); g.fillStyle = k; g.fillRect(0, 0, FW, FH); };
  shade(0, 0, 0, 1.3, .34); shade(0, 0, 1.3, 0, .34); shade(0, D, 0, D - .6, .2); shade(W, 0, W - .6, 0, .2); return texture(c);
}
export const tile = (w: number, h: number, f: (g: Ctx) => void, repeat: [number, number]) => { const [c, g] = canvas(w, h, 2); seed = 11; f(g); return texture(c, repeat); };
export const ground = (w: number, d: number, tex: THREE.Texture, x: number, z: number, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: .95 })); m.position.set(x, y, z); m.receiveShadow = true; return m; };

/* Painted grounds shared by the shops and the town. */
export const grassTile = (g1: string, repeat: [number, number]) => tile(256, 256, g => { const g2 = tint(g1, .1); g.fillStyle = g1; g.fillRect(0, 0, 256, 256); g.fillStyle = g2; g.fillRect(0, 0, 128, 256); for (let i = 0; i < 190; i++) { const x = rnd() * 256, y = rnd() * 256; g.strokeStyle = rnd() < .5 ? tint(g1, .22) : tint(g1, -.12); g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 5, y - 5 - rnd() * 5); g.stroke(); } for (let i = 0; i < 7; i++) { const x = rnd() * 240 + 8, y = rnd() * 240 + 8; g.fillStyle = ['#fff', '#ffe98a', '#ffd0e0'][i % 3]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 3, y + Math.sin(k * 1.257) * 3, 2.1, 0, 7); g.fill(); } g.fillStyle = '#ffb52e'; g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill(); } }, repeat);
export const walkTile = (repeat: [number, number], c = '#f1e8de', joint = '#d8cdc4') => tile(128, 128, g => { g.fillStyle = joint; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = tint(c, (rnd() - .5) * .14); g.beginPath(); g.roundRect(x * 64 + 2, y * 64 + 2, 60, 60, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x * 64 + 7, y * 64 + 5, 50, 3); } }, repeat);
export const roadTile = (repeat: [number, number], lines = true) => tile(256, 256, g => { g.fillStyle = '#6d7184'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { g.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; g.fillRect(rnd() * 256, rnd() * 256, 3, 3); } if (!lines) return; g.fillStyle = '#fff4d8'; g.beginPath(); g.roundRect(40, 124, 150, 9, 4); g.fill(); g.fillStyle = '#ffd35a'; g.fillRect(0, 8, 256, 5); g.fillRect(0, 243, 256, 5); }, repeat);
/** Name board painted once: coloured plate, cream line and the name as large as it fits. */
export function board(name: string, accent: string, font: string) {
  const [c, g] = canvas(1024, 224); g.fillStyle = tint(accent, -.3); g.beginPath(); g.roundRect(6, 14, 1012, 204, 56); g.fill(); const k = g.createLinearGradient(0, 0, 0, 210); k.addColorStop(0, tint(accent, .16)); k.addColorStop(1, accent); g.fillStyle = k; g.beginPath(); g.roundRect(6, 4, 1012, 200, 56); g.fill(); g.lineWidth = 9; g.strokeStyle = '#fff6e4'; g.beginPath(); g.roundRect(24, 22, 976, 164, 42); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 124; do g.font = `800 ${s -= 4}px ${font}`; while (g.measureText(name).width > 880); g.lineJoin = 'round'; g.lineWidth = 20; g.strokeStyle = tint(accent, -.45); g.strokeText(name, 512, 112); g.fillStyle = '#fffaf0'; g.fillText(name, 512, 112); return texture(c);
}

/** Everything that does not move: room, façade, street and neighbourhood. */
export class Room {
  group = new THREE.Group(); /** Hang over tables and follow them: place, model and the table they belong to. */ lamps: [number, number, number, string, string?][] = []; private disposables: { dispose(): void }[] = []; inside: THREE.Mesh; bulbs: number[][] = []; shore?: Shore;
  constructor(private def: BusinessDef, private W: number, font: string, private lay?: ShopLay) {
    const D = def.depth, t = def.theme, sand = def.outdoor === 'beach', F = t.floor === 'sand' ? t.kitchenZ : D, floor = new THREE.Mesh(new THREE.PlaneGeometry(W, F).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: floorCanvas(t, W, F, lay?.style), roughness: lay?.style.salao ? shine(floorOf(lay.style.salao, 'oak')) : t.floor === 'tile' || t.floor === 'check' ? .42 : .6, envMapIntensity: 1.1 }));
    floor.position.set(W / 2, .01, F / 2); floor.receiveShadow = true; this.group.add(floor); if (sand) this.shore = beachGround(this.group, D); else this.street(D);
    const b = new Builder(); if (sand) beachEdge(b, def, W, D, (p, c) => this.garland(b, p, c)); else if (def.outdoor) this.garden(b, D); else this.walls(b, D); this.decor(b); this.inside = new THREE.Mesh(b.build(), uber); this.inside.castShadow = this.inside.receiveShadow = true; this.group.add(this.inside);
    const o = new Builder(); if (sand) beachOutside(o, def, W, D); else this.outside(o, D); for (const g of o.split()) { const out = new THREE.Mesh(g, uber); out.castShadow = out.receiveShadow = true; this.group.add(out); } this.sign(font);
  }
  private walls(b: Builder, D: number) {
    const W = this.W, own = this.lay?.style.parede, pt = own ? paintOf(own, 'cream') : null, t = pt ? { ...this.def.theme, wall: pt.c, wallLow: pt.low } : this.def.theme, k = .22, low = .5, top = tint(t.wall, .22), wl = t.wallLow, cap = t.trim;
    const wall = (len: number, at: { x: number; z: number; ry: number }) => b.at(at, q => {
      q.box(len, H, k, t.wall, { z: -k / 2 }, .03, 1, top).box(len, .95, .06, wl, { z: .02 }, .012, 1).box(len, .09, .11, cap, { y: .93, z: .04 }, .03, 1).box(len, .15, .1, tint(wl, -.25), { z: .04 }, .02, 1).box(len + .08, .14, k + .14, cap, { y: H - .04, z: -k / 2 }, .04, 2);
      for (let x = -len / 2 + .5; x < len / 2 - .1; x += .5) q.box(.028, .74, .012, tint(wl, -.2), { x, y: .17, z: .052 }, .004, 1);
      q.box(len, .05, .07, cap, { y: 2.3, z: .01 }, .015, 1);
    });
    wall(W + k * 2, { x: W / 2, z: 0, ry: 0 }); wall(D, { x: 0, z: D / 2, ry: PI / 2 });
    if (pt) for (const [len, x, z, ry] of [[W, W / 2, .008, 0], [D, .008, D / 2, PI / 2]]) { const y0 = .98, y1 = H - .05, g = new THREE.PlaneGeometry(len, y1 - y0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / SPAN, (y0 + uv.getY(i) * (y1 - y0)) / H); const m = new THREE.Mesh(g, wallMat(pt.id, H)); m.position.set(x, (y0 + y1) / 2, z); m.rotation.y = ry; m.receiveShadow = true; this.paper.add(m); } this.group.add(this.paper);
    const win = (x: number, z: number, ry: number, w = 1.5) => b.at({ x, z, ry, y: 1.22 }, q => { q.box(w + .2, 1.02, .1, cap, { z: .02 }, .03, 1).box(w, .82, .06, '#9fdcf7', { y: .1, z: .05 }, .01, 1, '#e6f9ff').box(.06, .82, .05, cap, { y: .1, z: .09 }, .01, 1).box(w, .05, .05, cap, { y: .48, z: .09 }, .01, 1).box(w + .34, .07, .24, cap, { y: -.05, z: .1 }, .02, 1); for (let i = 0; i < 2; i++) q.box(.09, .5, .012, '#ffffff', { x: -w / 2 + .28 + i * .17, y: .3, z: .083, rz: -.5 }, .004, 1); });
    for (let z = 2.9; z < D - 1; z += 3.2) win(.0, z, PI / 2); const poster = (x: number, z: number, ry: number, c1: string, c2: string, i: number) => b.at({ x, z, ry, y: 1.28 }, q => { q.box(.66, .86, .05, cap, { z: .03 }, .02, 1).box(.56, .76, .03, c1, { y: .05, z: .05 }, .01, 1, c2); const s = [...new Set([...this.def.start, ...this.def.unlocks.flatMap(u => u.add ? [u.add] : [])].map(s => s.make?.out).filter(Boolean))] as string[]; const id = s[i % s.length], g = model(id), h = g.boundingBox!; const k = .4 / Math.max(h.max.x - h.min.x, h.max.y - h.min.y, .1); q.geo(g, WHITE, { y: .2, z: .1, s: k, sz: .5, rx: .35 }, true); });
    for (let z = 4.5, i = 0; z < D - 1.5; z += 3.2, i++) poster(.02, z, PI / 2, t.accent, t.accent2, i);
    // cut-away front: low walls with posts, so the room is always visible
    const d = this.def.door, glass = (x0: number, x1: number, z: number) => { const w = x1 - x0; if (w < .2) return; b.box(w, low, .2, wl, { x: (x0 + x1) / 2, z }, .03, 1).box(w + .04, .09, .28, cap, { x: (x0 + x1) / 2, y: low, z }, .03, 1); };
    glass(0, d - 1.1, D); glass(d + 1.1, W, D); b.box(.2, low, D, wl, { x: W, z: D / 2 }, .03, 1).box(.28, .09, D + .1, cap, { x: W, y: low, z: D / 2 }, .03, 1);
    for (const x of [d - 1.15, d + 1.15]) b.box(.26, 1.15, .26, cap, { x, z: D }, .05, 2).ball(.15, t.accent2, { x, y: 1.26, z: D }, 14, 10); for (const [x, z] of [[W, D], [0, D]]) b.box(.3, .8, .3, cap, { x, z }, .05, 2);
    b.box(2, .035, 1, tint(t.accent, -.25), { x: d, z: D - .62 }, .015, 1).box(1.8, .04, .8, t.accent, { x: d, z: D - .62 }, .015, 1);
  }
  /** Open-air version of the walls: flower beds behind and beside the stalls, an arch at the entrance and strings of lights. */
  private garden(b: Builder, D: number) {
    const W = this.W, t = this.def.theme, d = this.def.door, post = (x: number, z: number, h: number) => b.cyl(.15, .15, .1, '#4a4550', { x, z }, .03, 12).cyl(.06, .05, h, '#fff8ee', { x, z }, .01, 10).ball(.1, t.accent2, { x, y: h + .05, z }, 10, 8);
    const bed = (len: number, x: number, z: number, ry: number) => b.at({ x, z, ry }, q => { q.box(len, .46, .56, '#a86d42', {}, .06, 1).box(len + .06, .08, .64, '#c98a52', { y: .42 }, .03, 1).box(len - .1, .03, .42, '#5d4030', { y: .48 }, .01, 1); const n = Math.round(len / .42), F = ['#ff6f8f', '#ffcb3d', '#ffffff', '#ff9838', '#b58cf2']; for (let i = 0; i < n; i++) { const u = -len / 2 + (i + .5) * len / n; q.ball(.23 + (i % 3) * .03, i % 2 ? '#63b84e' : '#4fa348', { x: u, y: .62, z: (i % 2 - .5) * .1, sy: .9 }, 9, 7); if (i % 2) q.ball(.07, F[(i >> 1) % 5], { x: u + .1, y: .85, z: .12 }, 7, 5).ball(.06, F[(i >> 1) % 5], { x: u - .13, y: .8, z: .17 }, 7, 5); } });
    bed(W + .4, W / 2, -.3, 0); bed(D - .6, -.32, D / 2 + .1, PI / 2); const low = (x0: number, x1: number) => { if (x1 - x0 > .6) bed(x1 - x0, (x0 + x1) / 2, D + .12, 0); }; low(0, d - 1.3); low(d + 1.3, W); for (let z = .9; z < D; z += 2.3) b.cyl(.09, .07, .75, t.accent, { x: W + .1, z }, .02, 10).ball(.1, '#fff8ee', { x: W + .1, y: .78, z }, 9, 7); b.cap(.025, D - 2.4, '#fff8ee', { x: W + .1, y: .6, z: D / 2 - .3, rx: PI / 2 }, 6);
    const P: [number, number, number][] = [[W - .1, -.3, 3], [W / 2, -.3, 3.1], [-.3, -.3, 3.1], [-.3, D / 2, 3], [-.3, D, 2.9]]; for (const [x, z, h] of P) post(x, z, h); const C = [t.accent, '#fff8ee', t.accent2, '#2fb0a5', '#ff8fa8']; this.garland(b, P, C);
    for (const x of [d - 1.2, d + 1.2]) b.box(.3, .5, .3, '#a86d42', { x, z: D + .1 }, .05, 1).box(.13, 2.3, .13, t.accent, { x, y: .45, z: D + .1 }, .03, 1).ball(.15, t.accent2, { x, y: 2.86, z: D + .1 }, 12, 9); for (let i = 0; i < 7; i++) b.ball(.1 - Math.abs(i - 3) * .008, C[i % 5], { x: d - 1.05 + i * .35, y: 2.72 + Math.sin(i / 6 * PI) * .24, z: D + .1 }, 10, 7); b.ring(1.2, .035, '#fff8ee', { x: d, y: 2.62, z: D + .1, sy: .3 }, PI, 20);
    b.box(2, .035, 1, tint(t.accent, -.25), { x: d, z: D - .62 }, .015, 1).box(1.8, .04, .8, t.accent, { x: d, z: D - .62 }, .015, 1);
  }
  /** Pennants and light bulbs hanging from post to post. */
  private garland(b: Builder, P: [number, number, number][], C: string[]) {
    let n = 0; for (let i = 1; i < P.length; i++) { const [ax, az, ah] = P[i - 1], [bx, bz, bh] = P[i], L = Math.hypot(bx - ax, bz - az), k = Math.round(L / .62), yaw = Math.atan2(-(bz - az), bx - ax); for (let j = 0; j <= k; j++) { const f = j / k, y = ah + (bh - ah) * f - Math.sin(f * PI) * .55, x = ax + (bx - ax) * f, z = az + (bz - az) * f; if (j < k) { const g = (j + 1) / k, y2 = ah + (bh - ah) * g - Math.sin(g * PI) * .55; b.cap(.012, L / k, '#5a4152', { x: ax + (bx - ax) * (f + .5 / k), y: (y + y2) / 2, z: az + (bz - az) * (f + .5 / k), ry: yaw, rz: PI / 2 + Math.atan2(y2 - y, L / k) }, 4); b.at({ x: ax + (bx - ax) * (f + .5 / k), y: (y + y2) / 2 - .02, z: az + (bz - az) * (f + .5 / k), ry: yaw }, q => q.cyl(.005, .13, .24, C[n++ % 5], { y: -.24, sz: .12 }, .002, 4)); } if (j && j < k) this.bulbs.push([x, y - .03, z]); } }
  }
  /** Wallpaper chosen by the player, kept apart because it repeats its own drawing. */
  readonly paper = new THREE.Group();
  private decor(b: Builder) {
    const tables = [...this.def.start, ...this.def.unlocks.flatMap(u => u.add ? [u.add] : [])].filter(s => s.kind === 'table');
    this.def.decor.forEach((d, i) => { const k = 'd:' + i, p = this.lay?.pos[k]; if (d.retired || (d.w ?? 0) > this.W || this.lay?.off.includes(k)) return; if (d.model.startsWith('lamp')) { this.lamps.push([d.x, d.y ?? 2.5, d.z, d.model, tables.find(s => Math.abs(s.x - d.x) < 1 && Math.abs(s.z - d.z) < 1)?.id]); return; } b.geo(model(d.model), WHITE, { x: p?.[0] ?? d.x, y: d.y ?? 0, z: p?.[1] ?? d.z, ry: (d.rot ?? 0) + (p?.[2] ?? 0) * PI / 4, s: d.s ?? 1 }, true); });
  }
  private street(D: number) {
    const grass = grassTile(this.def.theme.ground, [26, 18]), walk = (rx: number, rz: number) => walkTile([rx, rz]), road = roadTile([22, 1]);
    const L = 84, cx = 13; this.group.add(ground(L, 58, grass, cx, 8, -.04), ground(L, 2.2, walk(L / 1.6, 1.4), cx, D + 1.1, .0), ground(L, 2.8, road, cx, D + 3.6, -.03), ground(L, 1.5, walk(L / 1.6, 1), cx, D + 5.75, .0), ground(3.4, D + 8, walk(2, 13), -1.9, D / 2 - 4, -.01), ground(L, 3.2, walk(L / 1.6, 2), cx, -1.8, -.012));
    const curb = new Builder(); curb.box(L, .12, .16, '#fbf4ea', { x: cx, y: -.06, z: D + 2.2 }, .03, 1).box(L, .12, .16, '#fbf4ea', { x: cx, y: -.06, z: D + 5 }, .03, 1); const m = new THREE.Mesh(curb.build(), uber); m.receiveShadow = true; this.group.add(m);
  }
  private outside(b: Builder, D: number) {
    const W = this.W, k = (id: string, x: number, z: number, ry = 0, s = 1, y = 0) => b.geo(model(id), WHITE, { x, y, z, ry, s }, true); seed = 23;
    const B = ['c:building_E_withoutBase', 'c:building_A_withoutBase', 'c:building_F_withoutBase', 'c:building_C_withoutBase', 'c:building_G_withoutBase', 'c:building_D_withoutBase', 'c:building_B_withoutBase', 'c:building_H_withoutBase'], shift = this.def.id.length, size = 2.5;
    for (let i = 0, x = -5; x < 34; i++, x += 5.3) k(B[(i + shift) % B.length], x, -5.3, 0, size, -.28); for (let i = 0, z = -1; z < 20; i++, z += 5.2) k(B[(i * 3 + shift + 2) % B.length], -5.7, z + .6, PI / 2, size, -.28);
    for (let x = 1.5; x < 34; x += 5.3) k('treeround', x + 1.2, -2, 0, .8); for (const [x, z] of [[-1.4, 1.5], [-1.4, 8]]) k('tree', x - .9, z, 0, .85);
    // street furniture: only low pieces between the camera and the shop
    for (let x = -6; x < 36; x += 9) { k('streetlamp', x + 1, D + 2, PI / 2, .9); } k('bench', W + 2.3, D + .75); k('c:firehydrant', -1.2, D + 1.9, 0, 2.4); k('bench', -3.4, D + .6, 0); k('planter', -1.6, D + .55); k('planter', W + 4.8, D + .6);
    for (let x = -12; x < 40; x += 2.15) k('hedge', x, D + 6.9, 0, .95); for (let x = -10, i = 0; x < 40; x += 4.6, i++) { k(i % 3 === 1 ? 'ipe' : i % 3 ? 'treeround' : 'tree', x, D + 9.2 + rnd() * 1.4, rnd() * 6, .85); k('planter', x + 2.3, D + 8.2, 0, .9); } k('bench', 6, D + 7.9, PI); k('bench', 17, D + 7.9, PI);
    // land reserved for the next expansions
    const M = Math.max(W, ...this.def.unlocks.map(u => u.grow ?? 0), this.def.width), e = M - 24; if (W < M) { const w = M - W; for (let z = .4; z < D; z += 2.05) k('fence', M + .3, z + .8, PI / 2); for (let x = W + 1.2; x < M + .2; x += 2.05) { k('fence', x, D - .15); k('fence', x, -.1); } k('forsale', W + 2, D - 1.2, .25, 1.25); for (const [x, z] of [[W + 1, D - 2.4], [W + 4.2, D - 1.3], [W + 1, 2], [W + 3.4, 6]]) k('cone', x, z); for (let i = 0; i < 5; i++) b.geo(model('c:box_A'), WHITE, { x: W + w * .55 + (i % 2) * .95, y: i > 3 ? .85 : 0, z: 3.2 + Math.floor((i % 4) / 2) * .95, s: 4 }, true); k('c:dumpster', W + w * .4, 9, .3, 3); }
    for (const [x, z, id] of [[27.4, 2, 'treeround'], [28.5, 6.5, 'ipe'], [27.3, 10.6, 'tree'], [31, 4, 'tree'], [32, 9.4, 'treeround']] as const) k(id, x + e, z, 0, .9); k('bench', 26.2 + e, 7.9, PI / 2); if (e < 0) for (let x = M + 9; x < 34; x += 3.1) k(['tree', 'treeround', 'ipe'][Math.round(x) % 3], x, 2 + rnd() * 7, rnd() * 6, .9);
  }
  /** Name board on top of the back wall, lit by a row of bulbs. */
  private sign(font: string) {
    const t = this.def.theme, out = !!this.def.outdoor, w = 5.6, h = w * 224 / 1024, sx = out ? 3.4 : 4.6, y = out ? 2.5 : H + .82, z = out ? -.34 : .12, tex = board(this.def.name, t.accent, font), face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .5 })); face.position.set(sx, y, z); this.group.add(face); this.disposables.push(tex);
    const b = new Builder(); b.box(w - .3, h - .3, .18, tint(t.accent, -.4), { x: sx, y: y - .5, z: z - .14 }, .08, 2); for (const x of [-1.9, 1.9]) b.box(.14, out ? 2.1 : .5, .1, '#4a4550', { x: sx + x, y: out ? 0 : H - .02, z: z - .17 }, .02, 1); const m = new THREE.Mesh(b.build(), uber); m.castShadow = true; this.group.add(m); this.bulbs.push(...Array.from({ length: 14 }, (_, i) => [sx - w / 2 + .35 + i * (w - .7) / 13, y + h / 2 + .06, z - .02]));
  }

  dispose() { this.group.remove(this.paper); for (const m of this.paper.children as THREE.Mesh[]) m.geometry.dispose(); this.group.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const k = m.material as THREE.MeshStandardMaterial; if (k !== uber) { k.map?.dispose(); k.dispose(); } }); this.disposables.forEach(d => d.dispose()); }
}
