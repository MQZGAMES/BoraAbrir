import * as THREE from 'three';
import { Builder, build } from './builder';
import { charMat } from './material';
import { FACE, FACE_PARTS, SHAPED } from './faces';
import { CAST, LONG, OUTFIT, STANDING } from './outfit';
import { BEARDS, HAIRTONES, SKINTONES, wearById, type LookSave, type PartUse, type Slot } from '../data/wardrobe';
import type { Anim } from '../sim/sim';

/** Every character is assembled from these parts; each part is one instanced draw call shared by the whole crowd. */
const PI = Math.PI, HIP = .4, NECK = .84, HEAD = .285;
const W = '#ffffff';
type F = (b: Builder) => void;
const dome = (r: number, theta: number) => new THREE.SphereGeometry(r, 20, 9, 0, PI * 2, 0, theta);
const hairBase: F = b => b.geo(dome(HEAD + .022, 1.5), W, { y: HEAD + .012, z: -.018, rx: -.3 });
export const PARTS: Record<string, F> = {
  ...OUTFIT, ...FACE_PARTS,
  head: b => { b.ball(HEAD, W, { y: HEAD, sy: .96, sx: 1.03 }, 24, 16).ball(.055, W, { x: -.285, y: HEAD - .02, sx: .6 }, 9, 6).ball(.055, W, { x: .285, y: HEAD - .02, sx: .6 }, 9, 6).ball(.034, '#ffe3d6', { y: HEAD - .035, z: .28, sy: .85 }, 12, 8).cyl(.085, .08, .1, '#f0dcd0', { y: -.05 }, .01, 12); for (const x of [-.165, .165]) b.ball(.05, '#ffd2c4', { x, y: HEAD - .085, z: .212, sz: .26, sy: .7, ry: x * 4 }, 16, 8); },
  eyes: b => { for (const x of [-.1, .1]) b.ball(.042, '#2b2230', { x, z: .254, sz: .42, sy: 1.32, ry: x * 3.2 }, 10, 7).ball(.0145, '#ffffff', { x: x + .012, y: .021, z: .273, sz: .5 }, 6, 4); },
  mouth: b => b.ring(.05, .0115, '#a8413d', { y: HEAD - .085, z: .262, rz: PI, rx: .22 }, PI, 12),
  grin: b => b.geo(new THREE.CircleGeometry(.062, 16, PI, PI), '#8e2f35', { y: HEAD - .083, z: .2725, rx: .22 }).geo(new THREE.CircleGeometry(.04, 12, PI * 1.12, PI * .76), '#ff8f8f', { y: HEAD - .103, z: .2755, rx: .22 }),
  frown: b => b.ring(.045, .011, '#a8413d', { y: HEAD - .145, z: .25, rx: .3 }, PI, 12),
  brows: b => { for (const x of [-.1, .1]) b.cap(.0125, .05, W, { x, y: HEAD + .088, z: .262, rz: PI / 2 - x * .9 }, 8); },
  torso: b => b.lathe([[0, -.03], [.15, -.03], [.19, 0], [.205, .08], [.19, .24], [.165, .37], [.12, .44], [0, .47]], W, {}, 20),
  tee: b => b.lathe([[.209, .07], [.2085, .1], [.2, .185], [.196, .21]], W, {}, 20),
  apron: b => { b.geo(new THREE.LatheGeometry([[.225, -.1], [.222, .05], [.207, .22]].map(p => new THREE.Vector2(...p as [number, number])), 14, -1.25, 2.5), W).geo(new THREE.LatheGeometry([[.207, .22], [.18, .37]].map(p => new THREE.Vector2(...p as [number, number])), 8, -.62, 1.24), W).ring(.208, .013, '#e6e6e6', { y: .21, rx: PI / 2 }, PI * 2, 22).geo(new THREE.LatheGeometry([[.232, .0], [.226, .1]].map(p => new THREE.Vector2(...p as [number, number])), 6, -.5, 1), '#dedede'); for (const x of [-.1, .1]) b.box(.025, .15, .012, W, { x, y: .33, z: .152, rx: -.42, rz: -x }, .004, 1); },
  skirt: b => b.lathe([[.275, -.15], [.27, -.13], [.2, .06], [.19, .09]], W, {}, 20),
  tie: b => b.box(.05, .04, .03, W, { y: .385, z: .16 }, .01, 1).box(.062, .2, .018, W, { y: .18, z: .194, rx: -.12 }, .01, 1),
  leg: b => b.cap(.078, .2, W, { y: -.14 }, 12),
  shoe: b => b.ball(.1, W, { y: -.345, z: .045, sx: .88, sy: .62, sz: 1.35 }, 11, 7).box(.155, .035, .25, '#d9d9e2', { y: -.405, z: .045 }, .017, 1),
  sleeve: b => b.cap(.068, .085, W, { y: -.05 }, 12),
  hand: b => b.cap(.047, .15, W, { y: -.17 }, 8).ball(.066, W, { y: -.285 }, 9, 6),
  glasses: b => { for (const x of [-.1, .1]) b.ring(.066, .0115, '#2f3140', { x, y: HEAD + .005, z: .283, ry: x * 2.6 }, PI * 2, 16); b.cap(.009, .05, '#2f3140', { y: HEAD + .012, z: .3, rz: PI / 2 }, 6); },
  /* hair */
  h_bob: b => b.geo(dome(HEAD + .035, 1.55), W, { y: HEAD + .012, z: -.02, rx: -.28 }).geo(new THREE.SphereGeometry(HEAD + .04, 22, 12, PI * .98, PI * 1.04, .8, 1.5), W, { y: HEAD - .01 }).ball(.13, W, { x: .13, y: HEAD + .17, z: .185, sy: .6, rz: -.6 }, 12, 8).ball(.12, W, { x: -.11, y: HEAD + .18, z: .185, sy: .6, rz: .5 }, 12, 8),
  h_bun: b => { hairBase(b); b.ball(.125, W, { y: HEAD + .33, z: -.1 }, 14, 10).ring(.075, .02, '#ffd0dc', { y: HEAD + .255, z: -.08, rx: PI / 2 - .3 }, PI * 2, 14).ball(.13, W, { x: .1, y: HEAD + .19, z: .175, sy: .5, rz: -.5 }, 12, 8).ball(.12, W, { x: -.11, y: HEAD + .19, z: .17, sy: .5, rz: .5 }, 12, 8); },
  h_long: b => b.geo(dome(HEAD + .035, 1.55), W, { y: HEAD + .012, z: -.02, rx: -.28 }).ball(.27, W, { y: HEAD - .15, z: -.13, sy: 1.25, sz: .62 }, 16, 12).ball(.13, W, { x: .12, y: HEAD + .18, z: .18, sy: .6, rz: -.7 }, 12, 8).ball(.1, W, { x: -.12, y: HEAD + .19, z: .175, sy: .5, rz: .5 }, 12, 8),
  h_curly: b => { const P: [number, number, number, number][] = [[0, .3, -.02, .16], [.17, .24, .03, .14], [-.17, .24, .03, .14], [.24, .1, -.06, .13], [-.24, .1, -.06, .13], [0, .18, -.2, .18], [.15, .05, -.2, .14], [-.15, .05, -.2, .14], [.09, .25, .15, .115], [-.09, .25, .15, .115], [0, .28, .12, .1]]; for (const [x, y, z, r] of P) b.ball(r, W, { x, y: HEAD + y, z }, 10, 7); },
  /* headwear */
  cap: b => b.geo(dome(HEAD + .04, 1.42), W, { y: HEAD + .035, z: -.012, rx: -.08 }).cyl(.2, .2, .025, '#e9e9e9', { y: HEAD + .085, z: .205, sz: .95, sx: 1.05, rx: .12 }, .01, 20).ball(.028, '#eeeeee', { y: HEAD + .355, z: -.03 }, 8, 6).cyl(.07, .07, .012, '#fff7df', { y: HEAD + .2, z: .262, rx: 1.02 }, .004, 14),
  visor: b => b.ring(HEAD + .015, .04, W, { y: HEAD + .1, rx: PI / 2 + .1, z: -.01 }, PI * 2, 26).cyl(.21, .21, .025, '#e9e9e9', { y: HEAD + .085, z: .2, sz: .95, rx: .12 }, .01, 20),
  baker: b => b.cyl(HEAD + .01, HEAD + .025, .09, '#f2f2f2', { y: HEAD + .1, z: -.02, rx: -.1 }, .02, 22).ball(.31, W, { y: HEAD + .215, z: -.05, sy: .52 }, 18, 10),
  beret: b => b.ball(.31, W, { y: HEAD + .185, x: .05, z: -.03, sy: .45, rz: -.22 }, 20, 10).cyl(.02, .015, .06, W, { y: HEAD + .31, x: .08, rz: -.2 }, .005, 8).ring(HEAD - .015, .025, '#dddddd', { y: HEAD + .125, rx: PI / 2 + .05, z: -.02 }, PI * 2, 24),
  chef: b => { b.cyl(.235, .25, .17, W, { y: HEAD + .14, z: -.02, rx: -.08 }, .02, 22); for (let i = 0; i < 6; i++) b.ball(.15, W, { x: Math.cos(i * PI / 3) * .15, y: HEAD + .37, z: -.04 + Math.sin(i * PI / 3) * .15 }, 12, 9); b.ball(.17, W, { y: HEAD + .43, z: -.04 }, 14, 9).ring(.24, .016, '#e8e8ee', { y: HEAD + .17, z: -.02, rx: PI / 2 }, PI * 2, 24); },
  straw: b => b.cyl(.46, .46, .028, W, { y: HEAD + .12, z: -.01, rx: -.07 }, .01, 28).ball(.27, W, { y: HEAD + .14, z: -.02, sy: .82 }, 20, 10).ring(.272, .022, '#d8564a', { y: HEAD + .17, z: -.02, rx: PI / 2 - .07 }, PI * 2, 26),
  headset: b => { b.ring(HEAD + .04, .024, W, { y: HEAD }, PI, 22); for (const x of [-.31, .31]) b.cyl(.085, .085, .06, '#e6e6f0', { x: x + .03 * Math.sign(x) + .03, y: HEAD, rz: PI / 2 }, .02, 14).cyl(.06, .06, .07, W, { x: x + .03 * Math.sign(x) + .035, y: HEAD, rz: PI / 2 }, .02, 14); b.cap(.011, .17, '#444455', { x: .23, y: HEAD - .11, z: .17, rx: PI / 2, rz: .9 }, 6); },
  top: b => b.cyl(.36, .36, .03, W, { y: HEAD + .17, rx: -.06 }, .012, 26).cyl(.23, .25, .32, W, { y: HEAD + .18, rx: -.06 }, .02, 24).cyl(.237, .24, .06, '#ffd45a', { y: HEAD + .2, rx: -.06 }, .005, 24),
  crown: b => { b.cyl(.235, .25, .1, W, { y: HEAD + .17, rx: -.06 }, .012, 24); for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7; b.cyl(.055, .01, .14, W, { x: Math.sin(a) * .21, y: HEAD + .25, z: Math.cos(a) * .21 - .015 }, .004, 8).ball(.028, i % 2 ? '#ff7d8f' : '#8fe8ff', { x: Math.sin(a) * .215, y: HEAD + .395, z: Math.cos(a) * .215 - .02 }, 8, 6).ball(.024, i % 2 ? '#8fe8ff' : '#ff7d8f', { x: Math.sin(a) * .25, y: HEAD + .215, z: Math.cos(a) * .25 - .01 }, 8, 6); } },
  bag: b => b.box(.26, .3, .17, '#eac48d', { y: -.34 }, .02, 1).box(.1, .1, .01, W, { y: -.24, z: .088 }, .004, 1).ring(.055, .011, '#a97b49', { y: -.04 }, PI, 10),
  broom: b => b.cyl(.02, .02, .95, '#c98a52', { y: -.55 }, .005, 8).box(.3, .16, .09, '#ffcb3d', { y: -.68 }, .03, 1).box(.3, .05, .1, '#e8483f', { y: -.53 }, .015, 1),
};
export const HAIRS = ['h_short', 'h_bob', 'h_bun', 'h_long', 'h_curly', 'h_spike', 'h_fade', 'h_pony', 'h_braids', 'h_afro'];
export interface Look { skin: string; hair: string; hairColor: string; shirt: string; stripe?: string; pants: string; shoes: string; apron?: string; hat?: string; hatColor?: string; glasses?: boolean; /** part drawn as beard or moustache */ beard?: string; /** one of FACE; the friendly one when missing */ face?: string; /** keeps the expression of the face instead of smiling all the time */ rest?: boolean; /** wider shoulders */ broad?: boolean; skirt?: string; tie?: string; size: number; fem?: boolean; sleeves?: 'short' | 'long' | 'none'; /** sleeves of another colour */ arm?: string; legs?: 'long' | 'short' | 'bare'; shoe?: string; parts?: PartUse[]; }
const SKIN = ['#ffd9bd', '#f8c9a2', '#e9ae80', '#cf9062', '#a86d45', '#7f4e33', '#5f3a28'], HAIR = ['#2c211f', '#4a2f22', '#7b4a28', '#b8743a', '#e3b04f', '#8f3b2a', '#57525d', '#d9d5d2'], SHIRT = ['#ff7a6b', '#ffb648', '#56b7e6', '#6cc873', '#a98be6', '#ff94b8', '#f7f2e8', '#3f6fb5', '#2fb0a5', '#e25b72', '#ffd75e', '#7c8aa5'], PANTS = ['#3d5288', '#4b4f63', '#8a6a4f', '#2f6f78', '#6d5591', '#c9b391', '#59647a'], SHOES = ['#ffffff', '#3b3f4d', '#e8483f', '#8a5a37', '#3f8fe0'];
const MEN = ['h_side', 'h_slick', 'h_buzz', 'h_quiff'], MUGS = ['serious', 'square', 'mature', 'slim'];
/** Deterministic look from a seed, so customers keep their appearance. */
export function randomLook(seed: number): Look {
  let s = seed >>> 0 || 1; const r = () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9E3779B9 >>> 0; return (s >>> 8 & 0xffff) / 65536; }, p = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  for (let i = 0; i < 3; i++) r(); const hair = p(HAIRS), fem = hair === 'h_bob' || hair === 'h_bun' || hair === 'h_long' || hair === 'h_pony' || hair === 'h_braids' || hair === 'h_afro' && r() < .5, l: Look = { skin: p(SKIN), hair, hairColor: p(HAIR), shirt: p(SHIRT), pants: p(PANTS), shoes: p(SHOES), size: .95 + r() * .1 };
  if (r() < .35) l.stripe = p(SHIRT); if (r() < .16) l.glasses = true; if (!fem && r() < .28) l.beard = 'b_short'; if (fem && r() < .45) l.skirt = p(SHIRT); if (!fem && r() < .2) { l.hat = r() < .75 ? 'cap' : 'straw'; l.hatColor = l.hat === 'cap' ? p(SHIRT) : '#f4d08a'; } l.fem = fem; if (l.skirt) l.legs = 'bare'; else if (r() < .22) l.legs = 'short'; if (r() < .25) l.sleeves = 'long'; else if (fem && r() < .2) l.sleeves = 'none'; const x: PartUse[] = l.parts = []; if (fem && l.skirt && r() < .5) { l.shirt = l.skirt; l.stripe = undefined; if (r() < .5) x.push(['dots', 't', '#ffffff']); } if (r() < .12) x.push(['backpack', 't', p(SHIRT)]); else if (fem && r() < .16) x.push(['purse', 't', p(SHOES)]); if (!l.glasses && r() < .1) x.push(['g_sun', 'h', '#2b2d3a']); if (fem && r() < .3) x.push(['e_hoop', 'h', '#ffc83d']); if (!fem && !l.beard && r() < .1) l.beard = 'moustache'; if (r() < .1) { l.size *= .8; l.beard = undefined; } else if (!fem) { l.broad = true; if (r() < .45) l.hair = p(MEN); if (r() < .6) l.face = p(MUGS); if (l.beard === 'b_short' && r() < .5) l.beard = p(['b_full', 'b_stub']); } return l;
}
/** Somebody dressed for the beach. */
export function beachLook(seed: number): Look { const l = randomLook(seed), c = SHIRT[seed * 7 % SHIRT.length], w = SHIRT[(seed * 5 + 3) % SHIRT.length]; l.apron = l.stripe = l.skirt = undefined; l.size = Math.max(.92, l.size); l.shoe = 'flipflop'; l.shoes = c; l.parts = l.fem ? [['stripes', 't', '#ffffff'], ['sarong', 't', w]] : [['waist', 't', '#ffffff']]; l.sleeves = 'none'; l.legs = l.fem ? 'bare' : 'short'; l.shirt = l.fem ? w : l.skin; l.pants = c; if (seed % 3 === 0) l.parts.push(['g_sun', 'h', '#2b2d3a']); if (seed % 4 === 1) { l.hat = 'straw'; l.hatColor = '#f4d08a'; } return l; }
const ORDER: Slot[] = ['bottom', 'top', 'full', 'neck', 'back', 'apron', 'ear', 'glasses', 'hat', 'arm', 'wrist', 'shoes'];
/** What the wardrobe of the player looks like in 3D. */
export function lookOf(s: LookSave, apron = true, size = 1.1): Look {
  const skin = SKINTONES[s.skin], l: Look = { skin, hair: s.hair, hairColor: HAIRTONES[s.hairC], shirt: '#ffffff', pants: '#35508f', shoes: '#ffffff', size, fem: s.sex === 'f', broad: s.sex === 'm', face: s.face, rest: true, beard: BEARDS[s.beard].part, parts: [] };
  for (const k of ORDER) { const v = s.wear[k], w = v && wearById(v[0]); if (!v || !w) continue; const pick = w.colors[v[1]] ?? w.colors[0], c = (x: string) => x === '@' ? pick : x === 'skin' ? skin : x, f = w.fx; if (f.body) { l.shirt = c(f.body); l.sleeves = f.sleeves; l.arm = f.arm && c(f.arm); } if (f.legs) { l.legs = f.legs; l.pants = f.leg ? c(f.leg) : skin; } if (f.shoe) { l.shoe = f.shoe; l.shoes = pick; } if (f.hat) { l.hat = f.hat; l.hatColor = pick; } for (const [id, a, x] of f.parts ?? []) if (id === 'apron') { if (apron) l.apron = c(x); } else l.parts!.push([id, a, c(x)]); } return l;
}
export interface Pose { x: number; y: number; z: number; yaw: number; scale: number; squash: number; anim: Anim; phase: number; t: number; carry: number; run: number; blink: number; mood: number; bag?: boolean; broom?: boolean; lean: number; }

const M0 = new THREE.Matrix4(), MT = new THREE.Matrix4(), MB = new THREE.Matrix4(), MH = new THREE.Matrix4(), ML = new THREE.Matrix4(), OUT = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
const col = new Map<string, THREE.Color>(), C = (c: string) => { let k = col.get(c); if (!k) col.set(c, k = new THREE.Color(c)); return k; }, WHITE = new THREE.Color(1, 1, 1);
/** Shaved skin: the colour of the hair showing under it. */
const shade = (skin: string, hair: string) => { const id = skin + hair; let k = col.get(id); if (!k) col.set(id, k = new THREE.Color(skin).lerp(new THREE.Color(hair), .27)); return k; };
const loc = (m: THREE.Matrix4, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => m.compose(pv.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), sv.set(sx, sy, sz));
const TWO = new Set(['leg', 'hand', 'sleeve', 'arm', 'shorts', 'foot', 'shoe', 'flipflop', 'boot', 'dressshoe', 'heel', 'oxford', 'combat', 'loafer', 'plaidarm', 'pinarm', 'puffarm', 'pinleg', 'cargo', 'crease', 'legstripe']);
const geos = new Map<string, THREE.BufferGeometry>();
const partGeo = (id: string) => { let g = geos.get(id); if (!g) geos.set(id, g = build(PARTS[id])); return g; };

/** Hair that still shows under a hat. */
const KEEP = new Set(['h_long', 'h_bob', 'h_braids', 'h_pony']);
export class Crowd {
  group = new THREE.Group(); private mesh = new Map<string, THREE.InstancedMesh>(); private n = new Map<string, number>();
  constructor(private max = 72) {}
  dispose() { for (const m of this.mesh.values()) m.dispose(); }
  begin() { for (const k of this.n.keys()) this.n.set(k, 0); }
  end() { for (const [k, m] of this.mesh) { const c = this.n.get(k)!; m.count = c; m.visible = c > 0; if (c) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; } } }
  private put(id: string, base: THREE.Matrix4, l: THREE.Matrix4 | null, c: THREE.Color) {
    let m = this.mesh.get(id); if (!m) { const cap = TWO.has(id) ? this.max * 2 : this.max; m = new THREE.InstancedMesh(partGeo(id), charMat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.frustumCulled = false; m.castShadow = CAST.has(id); m.receiveShadow = true; this.mesh.set(id, m); this.n.set(id, 0); this.group.add(m); }
    const i = this.n.get(id)!; if (i >= m.instanceMatrix.count) return; m.setMatrixAt(i, l ? OUT.multiplyMatrices(base, l) : base); m.setColorAt(i, c); this.n.set(id, i + 1);
  }
  draw(k: Look, p: Pose) {
    const s = p.scale * k.size, back = p.anim === 'sleep' ? PI / 2 : p.anim === 'lounge' ? .82 : p.anim === 'soak' ? .3 : 0, sit = p.anim === 'sit' || p.anim === 'eat' || p.anim === 'type' || p.anim === 'lounge' || p.anim === 'soak', walk = p.anim === 'walk' ? p.run : 0, sw = Math.sin(p.phase), t = p.t;
    const jump = p.anim === 'cheer' ? Math.abs(Math.sin(t * 7)) * .16 : p.anim === 'dance' ? Math.abs(Math.sin(t * 5)) * .07 : p.anim === 'swim' ? Math.sin(t * 2.2) * .04 : 0, bob = walk * Math.abs(Math.cos(p.phase)) * .05 + (walk ? 0 : Math.sin(t * 2.6) * .006), sq = p.squash;
    loc(M0, p.x, p.y + jump + (sit ? .13 : 0), p.z, 0, p.yaw, 0, s * (1 + sq * .5), s * (1 - sq), s * (1 + sq * .5));
    /* leaning back or lying down: the body turns around the hip, which rests on the surface */ if (back) { const off = back > 1 ? .3 * s : 0; loc(M0, p.x + Math.sin(p.yaw) * off, p.y + .1 * s, p.z + Math.cos(p.yaw) * off, -back, p.yaw, 0, s, s, s); M0.multiply(loc(ML, 0, -HIP, 0)); }
    loc(ML, 0, HIP + bob, 0, walk * .1 + p.lean, sw * walk * .1, sw * walk * .05); MT.multiplyMatrices(M0, ML);
    const skin = C(k.skin), shirt = C(k.shirt), pants = C(k.legs === 'bare' || k.legs === 'short' ? k.skin : k.pants), shoes = C(k.shoes), bareArm = k.sleeves === 'none'; let long = 1; const B = k.broad ? MB.multiplyMatrices(MT, loc(ML, 0, 0, 0, 0, 0, 0, 1.075, 1, 1.02)) : MT; this.put(k.fem ? 'torsof' : 'torso', B, null, shirt); if (bareArm && k.shirt !== k.skin) { this.put('yoke', B, null, skin); this.put('straps', B, null, shirt); } if (k.parts) for (const [id, a, c] of k.parts) { if (!sit) long = Math.min(long, LONG[id] ?? 1); if (a === 't' && !(sit && STANDING.has(id))) this.put(id, B, null, C(c)); } if (k.stripe) this.put('tee', B, null, C(k.stripe)); if (k.apron) this.put('apron', B, null, C(k.apron)); if (k.tie) this.put('tie', B, null, C(k.tie)); if (k.skirt && !sit) this.put('skirt', B, null, C(k.skirt));
    const nod = p.anim === 'eat' ? .1 + Math.max(0, Math.sin(t * 4)) * .16 : p.anim === 'work' ? .16 + Math.sin(t * 5) * .03 : walk * .03, turn = p.anim === 'idle' || p.anim === 'sit' ? Math.sin(t * .7 + k.size * 40) * .22 : 0;
    loc(ML, 0, NECK - HIP, 0, nod - p.lean * .7, turn - sw * walk * .08, Math.sin(t * 1.3 + k.size * 9) * .03 - sw * walk * .04); MH.multiplyMatrices(MT, ML);
    const hair = C(k.hairColor), f = FACE[k.face ?? 'smile'] ?? FACE.smile, glad = p.mood > .5 && (!k.rest || p.anim === 'cheer'); this.put(f.head, MH, null, skin); loc(ML, 0, HEAD + .012, 0, 0, 0, 0, 1, Math.max(.08, 1 - p.blink), 1); this.put(f.eyes, MH, ML, WHITE); this.put(k.fem ? 'brows' : f.brows, MH, null, hair); this.put(glad ? 'grin' : p.mood < -.5 ? 'frown' : f.mouth === 'grin' && !k.rest ? 'mouth' : f.mouth, MH, k.beard === 'b_stub' ? loc(ML, 0, 0, .006) : null, WHITE);
    const covers = k.hat && k.hat !== 'headset' && k.hat !== 'crown' && k.hat !== 'visor'; if (k.hair === 'h_bald') { /* nothing to draw */ } else if (!covers || KEEP.has(k.hair)) this.put(k.hair, MH, null, hair); else this.put('h_under', MH, null, hair);
    if (k.hat) this.put(k.hat, MH, covers || k.hat === 'crown' ? loc(ML, 0, .025, -.005, 0, 0, 0, 1.1, 1.08, 1.1) : null, C(k.hatColor ?? '#ffffff')); if (k.glasses) this.put('glasses', MH, null, WHITE); if (k.beard) this.put(SHAPED.has(k.beard) ? k.beard + '/' + f.shape : k.beard, MH, null, k.beard === 'b_stub' ? shade(k.skin, k.hairColor) : hair); if (k.fem) this.put('lashes', MH, null, WHITE); if (k.parts) for (const [id, a, c] of k.parts) if (a === 'h') this.put(id, MH, null, C(c));
    if (p.anim === 'sleep') { p.blink = 1; } const sleeve = k.arm ? C(k.arm) : shirt, shoe = k.shoe ?? 'shoe';
    for (const d of [-1, 1]) {
      let rx = sw * d * walk * .85, rz = d * .16;
      if (p.anim === 'sleep') { rx = -.06; rz = d * .2; } else if (p.anim === 'lounge') { rx = -2.75; rz = -d * .5; } else if (p.anim === 'soak') { rx = -.55; rz = d * .45; } else if (p.anim === 'swim') { rx = -1.3 + Math.sin(t * 3.2) * .2; rz = d * (.75 + Math.sin(t * 3.2) * .55); } else if (p.anim === 'type') { rx = -1.12 + Math.sin(t * 13 + d * 2) * .09; rz = -d * .18; } else if (p.anim === 'yoga') { rx = -2.95; rz = -d * .22; } else if (p.anim === 'dance') { rx = -1.5 + Math.sin(t * 5 + d) * .9; rz = d * .5; } else if (p.carry) { rx = -1.22 + Math.sin(p.phase * 2) * walk * .04; rz = -d * .2; } else if (p.anim === 'eat') { rx = d > 0 ? -1.15 - Math.max(0, Math.sin(t * 4)) * .95 : -1.05; rz = -d * .32; } else if (p.anim === 'sit') { rx = -.95; rz = -d * .22; } else if (p.anim === 'work') { rx = -1.1 + Math.sin(t * 9 + d) * .32; rz = -d * .12; } else if (p.anim === 'cheer') { rx = -2.8 + Math.sin(t * 14) * .2; rz = d * .35; } else if (p.anim === 'sad') { rx = -.1; rz = d * .05; } else if (!walk) rz = d * (.17 + Math.sin(t * 2.6) * .025);
      if (p.broom && !p.carry) { rx = -.85 + Math.sin(t * 5) * .25; rz = -d * .35; }
      loc(ML, d * (k.broad ? .217 : .205), .375, 0, rx, 0, rz); this.put(k.sleeves === 'long' ? 'arm' : 'sleeve', MT, ML, bareArm ? skin : sleeve); this.put('hand', MT, ML, skin); if (k.parts) for (const [id, a, c] of k.parts) if ((a === 'a' || a === (d > 0 ? 'l' : 'r')) && !(p.carry && id === 'briefcase')) this.put(id, MT, ML, C(c)); if (p.bag && d > 0 && !p.carry) { loc(ML, .25, .1, .02, sw * walk * .25, 0, 0); this.put('bag', MT, ML, C('#e8483f')); }
      if (p.broom && !p.carry && d > 0) { loc(ML, 0, .28, .3, -.35, Math.sin(t * 5) * .3, 0); this.put('broom', MT, ML, WHITE); }
      const lx = p.anim === 'yoga' ? (d > 0 ? -1.15 : 0) : p.anim === 'swim' ? Math.sin(t * 5 + d * 1.5) * .5 : sit ? -1.42 + back + (d > 0 ? .1 : 0) + Math.sin(t * 2 + d) * .04 : -sw * d * walk * .95 * long, ly = HIP + (sit ? .01 : Math.max(0, Math.cos(p.phase) * d) * walk * .07); loc(ML, d * .092, ly, sit ? .06 : 0, lx, 0, 0); this.put('leg', M0, ML, pants); if (k.legs === 'short') this.put('shorts', M0, ML, C(k.pants)); if (k.parts) for (const [id, a, c] of k.parts) if (a === 'g') this.put(id, M0, ML, C(c)); this.put(shoe, M0, ML, shoes); if (shoe === 'flipflop' || shoe === 'heel') this.put('foot', M0, ML, skin);
    }
  }
}
/** World position of the base of a carried stack. */
export const handSpot = (x: number, z: number, yaw: number, s: number): [number, number, number] => [x + Math.sin(yaw) * .43 * s, .72 * s, z + Math.cos(yaw) * .43 * s];
