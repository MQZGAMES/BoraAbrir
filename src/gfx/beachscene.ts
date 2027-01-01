import * as THREE from 'three';
import type { BusinessDef } from '../data/types';
import { TONES } from './beach';
import type { Builder } from './builder';
import { model } from './models';
import { ground, reseed, rnd, tint } from './room';
import { Shore, sandTile, wavesTile } from './shore';

/** Everything around an open-air business on the sand: promenade behind, neighbours at the sides and the sea in front. */
const PI = Math.PI, WHITE = '#ffffff', X0 = -34, X1 = 62;
/** z of the water for a place `D` deep; the strip before it is where bathers walk. */
export const waterline = (D: number) => D + 3.6;

export function beachGround(group: THREE.Group, D: number) {
  const L = X1 - X0, cx = (X0 + X1) / 2, z0 = -2.1, deep = waterline(D) + 5 - z0; group.add(ground(L, deep, sandTile([L / 4, deep / 4]), cx, z0 + deep / 2, -.004), ground(L, 3.6, wavesTile([L / 3.6, 1]), cx, -3.9, .0), ground(L, 30, sandTile([L / 6, 5]), cx, -20.6, -.05));
  const s = new Shore(X0, X1, waterline(D), 1.5); group.add(s.group); return s;
}
/** Low fence of bamboo and rope around the rented strip, the entrance and strings of lights behind the counters. */
export function beachEdge(b: Builder, def: BusinessDef, W: number, D: number, garland: (p: [number, number, number][], c: string[]) => void) {
  const t = def.theme, d = def.door, kz = t.kitchenZ, M = '#c98f5a', ML = '#e0b27c';
  const rail = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.75)), yaw = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; b.rod(.07, .06, .62, i % 2 ? ML : M, { x, z }, 9).ball(.075, t.accent2, { x, y: .64, z }, 8, 6); if (i < n) { const mx = x0 + (x1 - x0) * (i + .5) / n, mz = z0 + (z1 - z0) * (i + .5) / n; for (const s of [-1, 1]) b.cap(.022, L / n / 2, '#fff8ee', { x: mx + s * Math.cos(yaw) * L / n / 4, y: .44, z: mz - s * Math.sin(yaw) * L / n / 4, ry: yaw, rz: PI / 2 + s * .13 }, 6); } } };
  rail(0, kz + .6, 0, D); rail(W, kz + .6, W, D); rail(.1, D, d - 1.35, D); rail(d + 1.35, D, W - .1, D);
  // deck edge: one low step between the boards and the sand
  b.box(W + .3, .07, .16, tint(t.kitchenA, -.18), { x: W / 2, y: -.02, z: kz }, .03, 1, tint(t.kitchenA, .12));
  // screen of bamboo canes behind the counters
  const n = Math.round((W + .5) / .27); for (let i = 0; i <= n; i++) b.rod(.085, .08, .98 + (i * 37 % 7) * .025, i % 3 ? '#d9b36a' : '#c79c52', { x: -.25 + i * (W + .5) / n, z: -.34 }); for (const y of [.3, .78]) b.box(W + .6, .06, .05, '#a9783c', { x: W / 2, y, z: -.24 }, .015, 1); for (const x of [-.3, W + .25]) b.at({ x, z: kz / 2 - .1, ry: PI / 2 }, q => { for (let i = 0; i < 9; i++) q.rod(.08, .075, .8 + (i * 5 % 4) * .03, i % 3 ? '#d9b36a' : '#c79c52', { x: -1.15 + i * .29 }); q.box(2.5, .05, .05, '#a9783c', { y: .6, z: .09 }, .015, 1); });
  const post = (x: number, z: number, h: number) => b.cyl(.09, .07, h, '#a9783c', { x, z }, .01, 9).ball(.1, t.accent2, { x, y: h + .04, z }, 10, 8), P: [number, number, number][] = []; const k = Math.max(2, Math.round(W / 7)); for (let i = 0; i <= k; i++) P.push([-.2 + (W + .4) * i / k, -.5, 3]); for (const [x, z, h] of P) post(x, z, h); garland(P, [t.accent, '#fff8ee', t.accent2, '#ff7a3d', '#ff8fa8']);
  // entrance: two surfboards planted in the sand with a pennant line between them
  for (const s of [-1, 1]) b.at({ x: d + s * 1.3, z: D + .05, rz: -s * .05 }, q => { q.ball(1, s < 0 ? t.accent : '#ff7a3d', { y: .98, sx: .3, sy: 1.12, sz: .055 }, 18, 14).ball(1, '#fff8ee', { y: .98, z: .012, sx: .1, sy: 1.02, sz: .055 }, 14, 12).ball(.3, '#edca8d', { y: .02, sy: .35 }, 12, 7); });
  const C = [t.accent, '#fff8ee', t.accent2, '#ff7a3d']; for (let i = 0; i < 9; i++) { const f = i / 8, x = d - 1.2 + f * 2.4, y = 1.98 - Math.sin(f * PI) * .2; b.ball(.07, C[i % 4], { x, y, z: D + .05 }, 8, 6); }
  b.box(2, .03, 1.1, tint(t.accent, -.1), { x: d, z: D - .75 }, .015, 1); for (let i = 0; i < 5; i++) b.box(.2, .034, 1.12, i % 2 ? t.accent2 : '#fff8ee', { x: d - .8 + i * .4, z: D - .75 }, .012, 1);
}
/** Neighbours on the sand, palms, kiosks and the land kept for the next expansions. */
export function beachOutside(b: Builder, def: BusinessDef, W: number, D: number) {
  const k = (id: string, x: number, z: number, ry = 0, s = 1, y = 0) => b.geo(model(id), WHITE, { x, y, z, ry, s }, true); reseed(41); const M = Math.max(W, ...def.unlocks.map(u => u.grow ?? 0), def.width);
  // promenade with palms, lamps and benches; the town behind it
  const B = ['E', 'A', 'F', 'C', 'G', 'D', 'B', 'H'].map(c => `c:building_${c}_withoutBase`); for (let x = -16, i = 0; x < 48; x += 5.3, i++) k(B[(i * 3 + 1) % 8], x, -9.6, 0, 2.5, -.28); b.box(X1 - X0, .14, .18, '#fbf4ea', { x: (X0 + X1) / 2, y: -.06, z: -2.1 }, .03, 1).box(X1 - X0, .14, .18, '#fbf4ea', { x: (X0 + X1) / 2, y: -.06, z: -5.7 }, .03, 1);
  for (let x = -14, i = 0; x < 46; x += 4.7, i++) { k('palm', x, -2.7, i * 1.9, .86 + (i % 3) * .07); if (i % 2) k('bench', x + 2.3, -4.9, 0, .9); else k('streetlamp', x + 2.3, -5.1, -PI / 2, .95); } for (let x = -15; x < 47; x += 2.15) k('hedge', x, -6.5, 0, .95);
  // bathers' things; the line z > D stays free because people walk there
  const group = (x: number, z: number, i: number, ry = 0) => { k(`beachset@${i % TONES.length}`, x, z, ry, .96); if (i % 2) k('towel' + i % 3, x + 2, z + .7, .2); if (i % 3 === 0) k('ball', x - 1.9, z + 1, 0, .8); };
  for (const [x, z, i] of [[-3.5, 4.4, 1], [-3.1, 8.6, 4], [-7.3, 6.4, 3], [-7, 10.8, 2], [-11.2, 4.8, 0], [-11, 9, 5]] as const) group(x, z, i); k('kiosk', -8.4, 1.3, .2, .9);
  for (const [x, z, i] of [[3.5, 5, 2], [3.1, 9.6, 5], [7.5, 7.2, 1], [7.2, 11.2, 0], [11.6, 5.4, 4], [11.8, 10, 3]] as const) group(M + x, z, i); k('kiosk', M + 7.6, 1.6, -.2, .9); k('surfboards', M + 2.6, 1.6, -.4);
  // on the water
  k('boat', -7, D + 11.5, .9, 1.2, -.12); k('boat', W + 7, D + 13, 2.2, 1.3, -.12); for (let x = -12; x < 42; x += 4.5) k('buoy', x, D + 9.4, 0, .8, -.08); k('float', 2.1, D + 6.2, 0, 1); k('float', W + 2.4, D + 6.8, 1, 1);
  if (W < M) { // kept for the next expansion: marked with pegs and rope, with the sign that says it is coming
    for (let z = 4.2; z < D - 1; z += 4.4) for (let x = W + 2.1; x < M - .6; x += 3.9) k(x > W + 4 && z > 8 ? 'beachset_off' : 'beachset_off', x, z + 1.3, 0, .92); k('forsale', W + 1.5, D - .6, .25, 1.15); for (let i = 0; i < 4; i++) k('c:box_A', W + 1.6 + (i % 2) * .95, 1.2 + (i > 1 ? .9 : 0), 0, 4); k('cone', W + 3.6, 2.9); k('cone', M - .4, D - .7); for (let z = 3.4; z <= D; z += 1.9) b.rod(.06, .05, .5, '#c98f5a', { x: M + .1, z }, 8).ball(.07, '#fff8ee', { x: M + .1, y: .52, z }, 8, 6);
  }
  // shells and starfish close to the water
  for (let i = 0; i < 26; i++) { const x = -9 + rnd() * (M + 18), z = D + 2.35 + rnd() * .8; if (i % 4) b.ball(.05 + rnd() * .03, ['#fff3e6', '#ffd0c0', '#f0dcc4'][i % 3], { x, y: .01, z, sy: .5 }, 7, 5); else for (let a = 0; a < 5; a++) b.cap(.025, .07, '#ff8a5c', { x: x + Math.cos(a * 1.257) * .06, y: .03, z: z + Math.sin(a * 1.257) * .06, ry: -a * 1.257, rz: PI / 2 }, 5); }
}
