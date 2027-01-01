import * as THREE from 'three';
import type { Builder, T } from './builder';

/** Clothes, hair and jewellery worn by the characters. White shapes, tinted per person when drawn. Torso pieces start at the hip, head pieces at the neck, arm pieces at the shoulder and shoes at the hip. */
const PI = Math.PI, H = .285, W = '#ffffff';
type F = (b: Builder) => void; type P2 = [number, number][];
const dome = (r: number, theta: number) => new THREE.SphereGeometry(r, 20, 9, 0, PI * 2, 0, theta);
/** Piece of a surface of revolution; angle 0 is the chest. */
const wrap = (p: P2, from: number, len: number, seg = 18) => new THREE.LatheGeometry(p.map(v => new THREE.Vector2(...v)), seg, from, len);
const inner = (g: THREE.BufferGeometry) => { const i = g.index!; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); } const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); return g; };
const gem = (b: Builder, r: number, t: T, c = W) => b.geo(new THREE.OctahedronGeometry(r, 0), c, t);
/** Radius of the torso at a height. */
const TR: P2 = [[-.03, .185], [0, .19], [.08, .205], [.24, .19], [.37, .165], [.44, .12], [.47, .1]];
const rad = (y: number) => { for (let i = 1; i < TR.length; i++) if (y <= TR[i][0]) { const [a, p] = TR[i - 1], [c, q] = TR[i]; return p + (q - p) * (y - a) / (c - a); } return .1; };
const band = (y0: number, y1: number, k = .004): P2 => { const o: P2 = []; for (let i = 0; i <= 3; i++) { const y = y0 + (y1 - y0) * i / 3; o.push([rad(y) + k, y]); } return o; };
const body = (y0: number, y1: number, k: number): P2 => { const o: P2 = []; for (let i = 0; i <= 8; i++) { const y = y0 + (y1 - y0) * i / 8; o.push([rad(y) + k, y]); } return o; };
const scatter = (b: Builder, n: number, y0: number, y1: number, r: (y: number) => number, f: (q: Builder, i: number) => void) => { for (let i = 0; i < n; i++) { const a = i * 2.399, y = y0 + (y1 - y0) * ((i * .7549 + .13) % 1), k = r(y); b.at({ x: Math.sin(a) * k, y, z: Math.cos(a) * k, ry: a }, q => f(q, i)); } };
const hairBase: F = b => b.geo(dome(H + .022, 1.5), W, { y: H + .012, z: -.018, rx: -.3 });
const fringe: F = b => b.ball(.13, W, { x: .11, y: H + .185, z: .18, sy: .55, rz: -.55 }, 12, 8).ball(.12, W, { x: -.11, y: H + .19, z: .175, sy: .5, rz: .5 }, 12, 8);
const eyes = (f: (x: number) => void) => { f(-.1); f(.1); };
const temples = (b: Builder, c = W) => { for (const s of [-1, 1]) b.box(.012, .018, .3, c, { x: s * .247, y: H + .006, z: .135, ry: -s * .36 }, .004, 1); b.cap(.0105, .05, c, { y: H + .016, z: .302, rz: PI / 2 }, 6); };
const earring = (b: Builder, f: (q: Builder) => void) => { for (const s of [-1, 1]) b.at({ x: s * .322, y: H - .07, z: .01 }, f); };
const petals = (b: Builder, r: number, n = 5) => { for (let i = 0; i < n; i++) { const a = i * 2 * PI / n; b.ball(r, W, { x: Math.cos(a) * r, y: Math.sin(a) * r, sz: .4 }, 8, 5); } b.ball(r * .62, '#ffd34d', { z: r * .3, sz: .6 }, 7, 5); };
const heart = (b: Builder, s: number, t: T, c = W) => b.at({ ...t, s }, q => q.ball(.5, c, { x: -.36, y: .2, sz: .34 }, 10, 7).ball(.5, c, { x: .36, y: .2, sz: .34 }, 10, 7).geo(new THREE.ConeGeometry(.79, .95, 12), c, { y: -.42, rz: PI, sz: .2 }));
const neckRing = { y: .388, z: .012, rx: PI / 2 + .24 };
const strand = (b: Builder, n: number, r: number, f: (q: Builder, i: number, a: number) => void) => { for (let i = 0; i < n; i++) { const a = i * 2 * PI / n; b.at({ x: Math.sin(a) * r, y: .388 - Math.cos(a) * r * .235, z: .012 + Math.cos(a) * r, ry: a }, q => f(q, i, a)); } };
const watch = (b: Builder, band: string, face: (q: Builder) => void) => b.ring(.054, .015, band, { y: -.215, rx: PI / 2 }, PI * 2, 14).at({ x: .058, y: -.215, rz: -PI / 2 }, face);

export const OUTFIT: Record<string, F> = {
  /* body */
  torsof: b => b.lathe([[0, -.03], [.16, -.03], [.2, 0], [.205, .06], [.172, .2], [.168, .3], [.155, .37], [.115, .44], [0, .47]], W, {}, 20),
  yoke: b => { b.geo(wrap(body(.345, .47, .006), 0, PI * 2, 20), W); },
  straps: b => { for (const s of [-1, 1]) b.ring(.1, .014, W, { x: s * .088, y: .345, z: 0, ry: PI / 2, sx: 1.2 }, PI, 12); },
  arm: b => b.cap(.066, .19, W, { y: -.1 }, 12).ring(.062, .012, '#ececec', { y: -.2, rx: PI / 2 }, PI * 2, 12),
  shorts: b => b.cyl(.1, .088, .22, W, { y: -.2 }, .012, 14),
  foot: b => b.ball(.082, W, { y: -.355, z: .05, sx: .85, sy: .55, sz: 1.45 }, 10, 6),
  lashes: b => { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) b.cap(.0085, .034, '#2b2230', { x: s * (.139 + i * .008), y: H + .05 - i * .022, z: .247 - i * .006, rz: -s * (.95 + i * .25), ry: s * .5 }, 5); },
  moustache: b => { for (const s of [-1, 1]) b.ball(.062, W, { x: s * .05, y: H - .068, z: .262, sy: .42, sz: .5, rz: -s * .28 }, 9, 6); },
  /* on the chest */
  stripes: b => { for (let i = 0; i < 4; i++) b.geo(wrap(band(.045 + i * .085, .085 + i * .085), 0, PI * 2, 20), W); },
  t_heart: b => heart(b, .066, { y: .23, z: .196, rx: -.1 }), collar: b => { b.ring(.118, .022, W, { y: .43, rx: PI / 2 + .12 }, PI * 2, 18); for (const s of [-1, 1]) b.box(.085, .05, .016, W, { x: s * .05, y: .365, z: .158, rz: s * .55, rx: -.42 }, .007, 1); },
  placket: b => b.box(.04, .13, .012, W, { y: .25, z: .183, rx: -.16 }, .004, 1), buttons: b => { for (let i = 0; i < 4; i++) b.ball(.0125, W, { y: .07 + i * .075, z: rad(.07 + i * .075) + .012, sz: .6 }, 7, 5); },
  hood: b => b.ball(.17, W, { y: .41, z: -.12, sy: .55, sz: .72 }, 14, 9).ring(.135, .03, W, { y: .415, z: .012, rx: PI / 2 + .2 }, PI * 2, 18).cap(.008, .08, '#f4f4f4', { x: -.05, y: .31, z: .186 }, 5).cap(.008, .06, '#f4f4f4', { x: .05, y: .32, z: .184 }, 5),
  pocket: b => b.box(.21, .1, .035, '#eeeeee', { y: .07, z: .198 }, .016, 2), jacket: b => { const p = body(-.07, .425, .016); b.geo(wrap(p, .34, PI * 2 - .68, 24), W).geo(inner(wrap(p.map(([r, y]) => [r - .006, y] as [number, number]), .34, PI * 2 - .68, 24)), '#9a9a9a'); for (const s of [-1, 1]) b.box(.05, .012, .008, '#dddddd', { x: s * .125, y: .07, z: .184, ry: s * .6 }, .003, 1); },
  lapel: b => { for (const s of [-1, 1]) b.box(.055, .2, .02, '#f0f0f0', { x: s * .066, y: .215, z: .182, rz: -s * .26, rx: -.17, ry: s * .25 }, .01, 1).box(.05, .05, .018, W, { x: s * .098, y: .345, z: .156, rz: s * .5, rx: -.3, ry: s * .4 }, .008, 1); },
  belt: b => b.geo(wrap(band(-.012, .034, .012), 0, PI * 2, 20), W).box(.06, .05, .02, '#ffe08a', { y: -.013, z: .208 }, .008, 1).box(.03, .022, .024, '#8a6a2a', { y: .001, z: .208 }, .003, 1),
  bowtie: b => { for (const s of [-1, 1]) b.cyl(.014, .046, .075, W, { x: s * .006, y: .385, z: .168, rz: -s * PI / 2, sz: .5 }, .008, 8); b.ball(.022, '#dddddd', { y: .385, z: .172 }, 8, 6); },
  midi: b => b.lathe([[.27, -.24], [.28, -.23], [.24, -.08], [.208, .05], [.2, .085]], W, {}, 22), gown: b => b.lathe([[.32, -.375], [.335, -.36], [.28, -.2], [.225, -.04], [.207, .06], [.2, .1]], W, {}, 26).ring(.325, .016, '#f2f2f2', { y: -.352, rx: PI / 2 }, PI * 2, 26),
  sarong: b => b.geo(wrap([[.262, -.17], [.235, -.06], [.21, .04], [.2, .07]], .55, PI * 2 - .75, 22), W).geo(inner(wrap([[.256, -.17], [.229, -.06], [.204, .04], [.194, .07]], .55, PI * 2 - .75, 22)), '#dddddd').ball(.035, W, { x: .09, y: .05, z: .2 }, 9, 6).box(.03, .12, .012, W, { x: .11, y: -.08, z: .205, rz: .2 }, .005, 1),
  bib: b => b.geo(wrap(body(.02, .34, .014), -.58, 1.16, 10), W).box(.1, .065, .012, '#e6e6e6', { y: .2, z: .2, rx: -.1 }, .006, 1).ball(.016, '#ffe08a', { x: -.082, y: .325, z: .172 }, 7, 5).ball(.016, '#ffe08a', { x: .082, y: .325, z: .172 }, 7, 5).at({}, q => { for (const s of [-1, 1]) q.ring(.115, .014, W, { x: s * .088, y: .325, ry: PI / 2, sx: 1.38 }, PI, 14); }),
  sparkle: b => scatter(b, 40, -.04, .36, y => rad(y) + .024, (q, i) => gem(q, i % 4 ? .009 : .016, {}, i % 3 ? W : '#fff3c2')), flowers: b => scatter(b, 13, .03, .33, y => rad(y) + .004, q => petals(q, .02)), dots: b => { scatter(b, 20, .04, .34, y => rad(y) + .002, q => q.ball(.017, W, { sz: .35 }, 8, 5)); scatter(b, 14, -.12, .02, y => .272 - (y + .13) * .36, q => q.ball(.021, W, { sz: .35 }, 8, 5)); },
  waist: b => b.geo(wrap(band(-.014, .03, .01), 0, PI * 2, 20), W).cap(.008, .07, W, { x: -.018, y: -.04, z: .21, rz: .2 }, 5).cap(.008, .07, W, { x: .018, y: -.04, z: .21, rz: -.2 }, 5),
  glitter: b => scatter(b, 60, -.34, .06, y => .213 + Math.max(0, .06 - y) ** 1.25 * .38, (q, i) => gem(q, i % 5 ? .01 : .018, {}, i % 3 ? W : '#fff3c2')),
  /* necklaces */
  n_chain: b => strand(b, 26, .163, q => q.ball(.0135, W, { sx: 1.25 }, 7, 5)), n_pearls: b => strand(b, 20, .166, q => q.ball(.023, W, {}, 9, 7)), n_gem: b => gem(b, .038, { y: .315, z: .206, sz: .6, sy: 1.25 }).ring(.03, .006, '#ffe08a', { y: .318, z: .207, sy: 1.2 }, PI * 2, 12),
  n_diamond: b => { strand(b, 18, .168, (q, _i, a) => gem(q, .02 + Math.max(0, Math.cos(a)) * .012, { sz: .7 })); gem(b, .046, { y: .305, z: .212, sz: .6, sy: 1.2 }); for (const s of [-1, 1]) gem(b, .03, { x: s * .05, y: .32, z: .2, sz: .6 }); },
  scarf: b => b.ring(.132, .05, W, { y: .425, z: .01, rx: PI / 2 + .1 }, PI * 2, 20).box(.085, .22, .035, W, { x: .07, y: .17, z: .2, rx: -.1, rz: -.08 }, .015, 2).box(.087, .03, .037, '#dddddd', { x: .066, y: .2, z: .2, rx: -.1, rz: -.08 }, .006, 1).box(.09, .025, .04, '#dddddd', { x: .07, y: .165, z: .2, rx: -.1, rz: -.08 }, .006, 1),
  /* on the back */
  backpack: b => { b.box(.3, .32, .15, W, { y: .07, z: -.265 }, .06, 3).box(.22, .14, .05, '#e4e4e4', { y: .1, z: -.345 }, .025, 2).cap(.008, .12, '#ffe08a', { y: .255, z: -.345, rz: PI / 2 }, 5).ring(.035, .01, '#dddddd', { y: .4, z: -.24 }, PI, 10); for (const s of [-1, 1]) b.ring(.135, .02, W, { x: s * .115, y: .25, z: -.01, ry: PI / 2, sx: 1.42, sy: 1.28 }, PI, 14); },
  purse: b => b.box(.2, .15, .085, W, { x: -.3, y: -.05, z: .02, ry: PI / 2 }, .03, 2).box(.2, .07, .09, '#e2e2e2', { x: -.3, y: .03, z: .02, ry: PI / 2 }, .02, 1).ball(.016, '#ffd75e', { x: -.348, y: .035, z: .02 }, 7, 5).ring(.085, .011, '#ffd75e', { x: -.285, y: .1, z: .02, ry: PI / 2, sy: 2.5 }, PI, 14),
  cape: b => { const p: P2 = [[.35, -.35], [.3, -.15], [.245, .1], [.215, .3], [.17, .4]]; b.geo(wrap(p, PI - 1.5, 3, 18), W).geo(inner(wrap(p.map(([r, y]) => [r - .008, y] as [number, number]), PI - 1.5, 3, 18)), '#ffe6ae').ring(.15, .024, '#f4f0ff', { y: .41, rx: PI / 2 + .1 }, PI * 2, 18).ball(.026, '#ffd75e', { y: .37, z: .165 }, 8, 6); },
  /* hair */
  h_fade: b => b.geo(dome(H + .018, 1.5), '#a8a8a8', { y: H + .01, z: -.018, rx: -.28 }).geo(dome(H + .03, .92), W, { y: H + .02, z: .005, rx: .06, sy: 1.14 }).ball(.1, W, { x: -.07, y: H + .25, z: .14, sx: 1.5, sy: .62, rz: .18 }, 12, 8).ball(.09, W, { x: .09, y: H + .255, z: .13, sx: 1.3, sy: .6, rz: -.2 }, 12, 8), h_bald: () => {},
  h_pony: b => { hairBase(b); fringe(b); b.ring(.058, .024, '#ff8fb0', { y: H + .14, z: -.3, rx: .5 }, PI * 2, 12); for (let i = 0; i < 6; i++) b.ball(.1 - Math.abs(i - 2) * .013, W, { y: H + .16 - i * .082, z: -.36 - Math.sin(i * .62) * .055 }, 11, 8); },
  h_braids: b => { hairBase(b); fringe(b); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) b.ball(.062 - i * .004, W, { x: s * (.275 + Math.sin(i * .5) * .025), y: H - .05 - i * .072, z: .015 + i * .008, sy: .85 }, 9, 7); b.ring(.036, .016, '#ffcb3d', { x: s * .285, y: H - .455, z: .06, rx: PI / 2 }, PI * 2, 10).ball(.04, W, { x: s * .285, y: H - .5, z: .062, sy: 1.25 }, 8, 6); } },
  h_afro: b => { b.ball(.345, W, { y: H + .125, z: -.1 }, 18, 12); for (let i = 0; i < 46; i++) { const a = i * 2.39996, v = 1 - 2 * (i + .5) / 46, q = Math.sqrt(1 - v * v), x = Math.sin(a) * q * .31, y = v * .31, z = Math.cos(a) * q * .31; if (z > .06 && y < .125 || y < -.24) continue; b.ball(.105, W, { x, y: H + .125 + y, z: z - .1 }, 9, 7); } },
  /* on the head */
  beanie: b => b.geo(dome(H + .05, 1.4), W, { y: H + .045, z: -.02, rx: -.16 }).ring(H + .022, .042, '#eaeaea', { y: H + .115, z: -.018, rx: PI / 2 - .16 }, PI * 2, 28).ball(.075, '#fff6ea', { y: H + .385, z: -.075 }, 10, 8),
  cowboy: b => { const g = new THREE.SphereGeometry(.5, 32, 10).scale(.94, .07, 1.06), v = g.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i); v.setY(i, v.getY(i) + x * x * .78 - z * z * .16); } g.computeVertexNormals(); b.geo(g, W, { y: H + .165, z: -.02, rx: -.03 }); b.cyl(.27, .215, .24, W, { y: H + .15, z: -.02, rx: -.05, sz: 1.1 }, .06, 22).ball(.1, '#d4d4d4', { y: H + .39, z: .0, sx: .6, sy: .25, sz: 1.5 }, 10, 6).cyl(.276, .268, .045, '#8c6a48', { y: H + .18, z: -.02, rx: -.05, sz: 1.1 }, .008, 22).ball(.03, '#ffd75e', { y: H + .21, z: .285, sz: .4 }, 8, 6); },
  bow: b => b.at({ x: .15, y: H + .27, z: .04, rz: -.45, ry: .3 }, q => { for (const s of [-1, 1]) q.cyl(.02, .085, .13, W, { rz: -s * PI / 2, sz: .5 }, .012, 10); q.ball(.035, '#e2e2e2', {}, 9, 7); for (const s of [-1, 1]) q.box(.04, .11, .012, '#efefef', { x: s * .035, y: -.12, rz: s * .4 }, .005, 1); }),
  flower: b => b.at({ x: .225, y: H + .17, z: .13, ry: .95, rx: -.3 }, q => { petals(q, .058); q.ball(.05, '#8fd07a', { x: -.075, y: -.06, sz: .25, sx: 1.4, rz: .7 }, 8, 5); }),
  tiara: b => { b.ring(.27, .014, W, { y: H + .16, z: -.01, rx: PI / 2 - .32 }, PI * 2, 30); for (let i = -3; i <= 3; i++) { const a = i * .27, h = .1 - Math.abs(i) * .02; b.at({ x: Math.sin(a) * .265, y: H + .205 - Math.abs(i) * .008, z: Math.cos(a) * .262 - .005, ry: a, rx: -.3 }, q => { q.cyl(.012, .004, h, W, { x: -.02, rz: -.2 }, .002, 6).cyl(.012, .004, h, W, { x: .02, rz: .2 }, .002, 6); gem(q, i ? .019 : .03, { y: h * .55, z: .012 }, i % 2 ? '#bff0ff' : '#ffc4dc'); }); } },
  /* glasses */
  g_round: b => { eyes(x => b.ring(.068, .0125, W, { x, y: H + .005, z: .284, ry: x * 2.6 }, PI * 2, 18)); temples(b); }, g_frame: b => { eyes(x => b.ring(.076, .008, W, { x, y: H, z: .291, ry: x * 2.6, sy: .95 }, PI * 2, 18)); temples(b); b.cap(.006, .05, W, { y: H + .05, z: .3, rz: PI / 2 }, 5); },
  g_sun: b => { eyes(x => b.box(.145, .115, .022, W, { x: x * 1.02, y: H - .053, z: .287, ry: x * 2.6 }, .011, 2).box(.035, .012, .004, '#ffffff', { x: x - .03, y: H + .03, z: .302, rz: .6, ry: x * 2.6 }, .002, 1)); temples(b); }, g_cat: b => { eyes(x => { const s = Math.sign(x); b.ball(.073, W, { x, y: H, z: .283, sz: .2, sy: .82, ry: x * 2.6 }, 14, 9).cyl(.034, .004, .085, W, { x: x + s * .035, y: H + .03, z: .276, rz: -s * 1.05, ry: x * 2.6, sz: .4 }, .004, 8); }); temples(b); },
  g_heart: b => { eyes(x => heart(b, .086, { x: x * 1.04, y: H + .006, z: .288, ry: x * 2.6 })); temples(b); }, g_avi: b => eyes(x => b.ball(.073, W, { x, y: H - .002, z: .284, sz: .18, sy: .95, ry: x * 2.6, rz: Math.sign(x) * .25 }, 14, 9)),
  g_mask: b => { const r = H * 1.03 + .02; b.geo(wrap([[r - .012, H - .062], [r + .004, H - .05], [r + .008, H + .05], [r - .004, H + .07]], -.98, 1.96, 18), W).geo(wrap([[r + .006, H + .052], [r, H + .074]], -1, 2, 18), '#8c8c8c'); for (const s of [-1, 1]) b.box(.014, .05, .2, W, { x: s * .288, y: H - .012, z: .08 }, .005, 1); },
  /* earrings */
  e_stud: b => earring(b, q => q.ball(.024, W, {}, 9, 7)), e_hoop: b => earring(b, q => q.ring(.052, .01, W, { y: -.052, ry: .6 }, PI * 2, 16)), e_drop: b => earring(b, q => q.ball(.012, '#ffe08a', {}, 6, 5).ball(.034, W, { y: -.05 }, 10, 8)), e_gem: b => earring(b, q => { gem(q, .036, { y: -.055, sy: 1.35, sz: .7 }); }),
  /* wrists */
  bracelet: b => b.ring(.055, .014, W, { y: -.212, rx: PI / 2 }, PI * 2, 14).ball(.019, '#ffffff', { x: -.055, y: -.222 }, 7, 5), w_digital: b => watch(b, W, q => q.box(.075, .025, .085, '#dddddd', {}, .012, 1).box(.055, .008, .062, '#9df0c0', { y: .022 }, .003, 1)), w_classic: b => watch(b, W, q => q.cyl(.043, .043, .022, '#ffe08a', {}, .005, 14).cyl(.034, .034, .008, '#ffffff', { y: .018 }, .002, 14)),
  w_gold: b => watch(b, W, q => { q.cyl(.05, .048, .026, W, {}, .006, 16).cyl(.036, .036, .008, '#2d3550', { y: .022 }, .002, 14); for (let i = 0; i < 8; i++) gem(q, .009, { x: Math.cos(i * PI / 4) * .042, y: .03, z: Math.sin(i * PI / 4) * .042 }, '#ffffff'); }),
  /* shoes */
  flipflop: b => { b.box(.15, .03, .26, W, { y: -.405, z: .05 }, .014, 2); for (const s of [-1, 1]) b.cap(.011, .085, '#e8e8e8', { x: s * .034, y: -.325, z: .09, rx: 1.15, ry: s * .55 }, 6); },
  boot: b => b.ball(.1, W, { y: -.345, z: .045, sx: .88, sy: .62, sz: 1.35 }, 11, 7).cyl(.084, .1, .2, W, { y: -.36 }, .015, 14).ring(.093, .014, '#dcdcdc', { y: -.17, rx: PI / 2 }, PI * 2, 14).box(.155, .04, .25, '#6e5a4a', { y: -.405, z: .045 }, .015, 1), dressshoe: b => b.ball(.1, W, { y: -.35, z: .055, sx: .8, sy: .54, sz: 1.5 }, 12, 8).box(.14, .026, .27, '#8a7a72', { y: -.405, z: .055 }, .012, 1).box(.05, .006, .05, '#ffffff', { y: -.298, z: .07, rx: .25 }, .002, 1),
  heel: b => b.box(.11, .026, .2, W, { y: -.39, z: .07, rx: .22 }, .012, 1).ball(.07, W, { y: -.365, z: .135, sx: .85, sy: .5, sz: .9 }, 10, 6).cyl(.014, .022, .085, W, { y: -.405, z: -.035 }, .004, 7).ring(.066, .01, W, { y: -.29, z: -.005, rx: PI / 2 + .3 }, PI * 2, 12),
};
/** Pieces that hide the knees: the legs take shorter steps. */
export const LONG = new Set(['midi', 'gown']);
/** Pieces not drawn on someone sitting down. */
export const STANDING = new Set(['midi', 'gown', 'sarong', 'skirt', 'cape', 'glitter']);
export const CAST = new Set(['head', 'torso', 'torsof', 'leg', 'skirt', 'midi', 'gown', 'sarong', 'cape', 'backpack', 'h_afro', 'bag', 'broom', 'cap', 'straw', 'beret', 'chef', 'top', 'crown', 'baker', 'beanie', 'cowboy', 'visor']);
