import * as THREE from 'three';
import type { Builder } from './builder';

/** Faces and beards. Each face is a head (shape, nose, eyelids and lines, tinted with the skin), eyes, brows and the mouth at rest. */
const PI = Math.PI, H = .285, W = '#ffffff', INK = '#2b2230', LIP = '#8d3f39';
type F = (b: Builder) => void;
/** Shape of the skull: how square the jaw is, how long and wide the face is and how much the chin sticks out. */
interface Shape { jaw: number; long: number; wide: number; chin: number; }
export const SHAPES = { round: { jaw: 2, long: 0, wide: 1, chin: 0 }, man: { jaw: 2.55, long: .035, wide: .99, chin: .012 }, square: { jaw: 3.5, long: .05, wide: 1.01, chin: .022 }, slim: { jaw: 2.15, long: .1, wide: .95, chin: .016 } } satisfies Record<string, Shape>;
export type ShapeId = keyof typeof SHAPES;
/** Moves a point of a ball to its place on a head of that shape. */
function mould(s: Shape, x: number, y: number, z: number): [number, number, number] {
  const u = Math.max(0, Math.min(.995, -y / H)), front = Math.max(0, Math.min(1, z / H * 2.2 + .55)), f = u > 0 ? Math.min(1.6, Math.pow(1 - Math.pow(u, s.jaw), 1 / s.jaw) / Math.sqrt(1 - u * u)) : 1;
  return [x * 1.03 * s.wide * (1 + (f - 1) * front), H + y * .96 - s.long * u * u * front, z + (z > 0 ? s.chin * Math.exp(-((x / .1) ** 2)) * Math.exp(-(((u - .74) / .17) ** 2)) : 0)];
}
function skull(s: Shape) { const g = new THREE.SphereGeometry(H, 26, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...mould(s, p.getX(i), p.getY(i), p.getZ(i))); if (s !== SHAPES.round) { g.computeVertexNormals(); /* the seam of the ball is closed again */ const n = g.attributes.normal; for (let j = 0; j <= 20; j++) { const a = j * 27, c = a + 26, x = n.getX(a) + n.getX(c), y = n.getY(a) + n.getY(c), z = n.getZ(a) + n.getZ(c), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(c, x / l, y / l, z / l); } } return g; }
/** Hair that grows on the face: a shell between two lines, thick in the middle and thin at the edges. `a` is the angle from the nose. */
function shell(s: Shape, wide: number, top: (a: number) => number, low: (a: number) => number, base: number, bulge: number, drop = 0, na = 34, nt = 9) {
  const g = new THREE.BufferGeometry(), P: number[] = [], I: number[] = []; for (let i = 0; i <= na; i++) { const a = -wide + 2 * wide * i / na, k = Math.abs(a); for (let j = 0; j <= nt; j++) { const t = j / nt, th = top(k) + (low(k) - top(k)) * t, r = bulge > .02 && !j ? H - .006 : H + base + bulge * Math.pow(Math.sin(PI * Math.min(1, t * .88 + .06)), .55) * (1 - Math.pow(k / wide, 8)), [x, y, z] = mould(s, Math.sin(a) * Math.sin(th) * r, Math.cos(th) * r, Math.cos(a) * Math.sin(th) * r); P.push(x, y - drop * t * t * Math.max(0, 1 - k), z); if (i < na && j < nt) { const o = i * (nt + 1) + j; I.push(o, o + 1, o + nt + 1, o + 1, o + nt + 2, o + nt + 1); } } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const two = (f: (x: number, s: number) => void) => { f(-.1, -1); f(.1, 1); };
const ears: F = b => { for (const s of [-1, 1]) b.ball(.055, W, { x: s * .285, y: H - .02, sx: .6 }, 9, 6).ball(.03, '#e6b9a4', { x: s * .306, y: H - .018, z: .016, sx: .45 }, 7, 5); b.cyl(.085, .08, .1, '#f0dcd0', { y: -.05 }, .01, 12); };
const nose = (b: Builder, k = 1, long = 1) => { const c = '#fdeee6'; b.cap(.017 * k, .052 * long, c, { y: H + .002, z: .285, rx: -.16 }, 8).ball(.031 * k, c, { y: H - .035 * long, z: .294, sy: .82, sz: .95 }, 11, 8); for (const s of [-1, 1]) b.ball(.018 * k, '#f3d3c4', { x: s * .027 * k, y: H - .041 * long, z: .282 }, 7, 5); };
/** Upper eyelids: the lower they are, the more serious the look. */
const lids = (b: Builder, low: number, tilt = 0) => two((x, s) => b.ball(.056, '#fbece3', { x: x * 1.01, y: H + .012 + low, z: .2435, sy: .42, sz: .52, rz: -s * tilt, ry: x * 3 }, 12, 7));
const line = (b: Builder, y: number, arc: number, c = '#dcb5a2', r = .0042) => b.ring(Math.sqrt(H * H - (y / .96) ** 2) + .0015, r, c, { y: H + y, rx: PI / 2, rz: PI / 2 - arc / 2 }, arc, 12);
const folds = (b: Builder, c = '#dfb7a5') => two((_x, s) => b.cap(.0045, .042, c, { x: s * .083, y: H - .07, z: .262, rz: s * .42, ry: s * .3 }, 5));
const bags = (b: Builder) => two(x => b.cap(.0045, .036, '#dfb7a5', { x: x * 1.02, y: H - .052, z: .2525, rz: PI / 2, ry: x * 3.4 }, 5));
const head = (s: ShapeId, more: F): F => b => { b.geo(skull(SHAPES[s]), W); ears(b); more(b); };
const brow = (r: number, len: number, tilt: number, y = .088, lift = 0): F => b => two((x, s) => b.cap(r, len, W, { x: x * 1.03, y: H + y + (s > 0 ? lift : 0), z: .256, rz: PI / 2 + s * tilt, ry: x * 3.4, sz: .75 }, 7));
const whisk = (b: Builder, r: number, y = -.068, x = .047, sy = .42) => { for (const s of [-1, 1]) b.ball(r, W, { x: s * x, y: H + y, z: .264, sy, sz: .5, rz: -s * .28 }, 10, 7); };
/** From the sideburns, down the jaw and under the mouth. */
const jawline = (chin: number, side: number, cheek = 1.86) => (a: number) => { if (a < .3) return chin; if (a < .55) return chin + (cheek - chin) * (a - .3) / .25; const k = Math.max(0, Math.min(1, (a - .82) / .46)); return cheek + .04 * Math.min(1, (a - .55) / .3) + (side - cheek - .04) * k * k * (3 - 2 * k); };

const SHAVE: Record<string, (s: Shape) => F> = {
  b_short: s => b => { b.geo(shell(s, 1.5, jawline(1.99, 1.22), () => 2.72, .002, .017), W); whisk(b, .05); },
  b_stub: s => b => b.geo(shell(s, 1.5, a => a < .4 ? 1.75 : jawline(1.75, 1.22, 1.75)(a), () => 2.7, .0022, .0006), W),
  b_goat: s => b => { b.geo(shell(s, .4, a => 1.985 - a * .25, () => 2.66, .004, .024, .03, 16), W); whisk(b, .046); for (const d of [-1, 1]) b.cap(.0155, .05, W, { x: d * .083, y: H - .1, z: .2555, rz: d * .1, ry: d * .3, sz: .7 }, 7); },
  b_full: s => b => { b.geo(shell(s, 1.5, jawline(1.985, 1.18, 1.8), a => 2.86 - a * .1, .006, .042, .075), W); whisk(b, .06, -.07, .052, .46); },
  b_strap: s => b => { b.geo(shell(s, 1.5, a => Math.max(1.16, 2.26 - a * a * .5 - a * .1), a => Math.max(1.5, 2.62 - a * a * .36), .002, .011), W); whisk(b, .043); for (const d of [-1, 1]) b.cap(.0115, .066, W, { x: d * .088, y: H - .113, z: .251, rz: d * .02, ry: d * .32, sz: .7 }, 7); b.ball(.022, W, { y: H - .13, z: .259, sz: .5 }, 8, 6); },
};
export const SHAPED = new Set(Object.keys(SHAVE));
export const FACE_PARTS: Record<string, F> = {
  hd_serious: head('man', b => { nose(b); lids(b, .044); }),
  hd_square: head('square', b => { nose(b, 1.1); lids(b, .046); b.cap(.0045, .028, '#ecd0c4', { y: H - .215 - .018, z: .214, rx: .62 }, 5); }),
  hd_charm: head('man', b => { nose(b, .94); lids(b, .049); two((_x, s) => b.cap(.004, .024, '#dfb7a5', { x: s * .092, y: H - .078, z: .2605, rz: s * .25, ry: s * .3 }, 5)); }),
  hd_mature: head('man', b => { nose(b, 1.16, 1.06); lids(b, .041, .12); bags(b); folds(b); line(b, .124, .66); line(b, .142, .46); two((_x, s) => { for (const d of [-1, 1]) b.cap(.0035, .02, '#dfb7a5', { x: s * .187, y: H + .006 + d * .012, z: .2115, rz: PI / 2 + s * d * .35, ry: s * .75 }, 4); }); }),
  hd_tough: head('square', b => { nose(b, 1.2); lids(b, .037, -.16); two((_x, s) => b.cap(.004, .018, '#d3a28f', { x: s * .019, y: H + .083, z: .2735, rz: -s * .1 }, 4)); b.cap(.0055, .088, '#d98f80', { x: -.137, y: H - .03, z: .2435, rz: -.16, ry: -.45 }, 6); }),
  hd_slim: head('slim', b => { nose(b, .95, 1.16); lids(b, .041); two((_x, s) => b.ball(.05, '#eccdbd', { x: s * .168, y: H - .09, z: .2085, sy: .3, sz: .25, rz: s * .55, ry: s * .68 }, 9, 6)); }),
  hd_calm: head('round', b => { nose(b, .85, .8); lids(b, .052); for (const s of [-1, 1]) b.ball(.046, '#ffc4b4', { x: s * .168, y: H - .085, z: .214, sz: .28, sy: .62, ry: s * .66 }, 9, 5); }),
  eyes_m: b => two(x => b.ball(.037, INK, { x, z: .2585, sz: .4, sy: 1.28, ry: x * 3.2 }, 11, 8).ball(.0125, W, { x: x + .011, y: .017, z: .2735, sz: .5 }, 6, 4)),
  eyes_n: b => two(x => b.ball(.039, INK, { x, z: .2575, sz: .4, sy: .98, ry: x * 3.2 }, 11, 8).ball(.0115, W, { x: x + .011, y: .01, z: .2735, sz: .5 }, 6, 4)),
  br_thick: brow(.0185, .066, .1, .084), br_firm: brow(.0205, .068, .3, .079), br_up: b => { brow(.0165, .062, .02, .086, .016)(b); }, br_old: brow(.019, .06, -.1, .088), br_thin: brow(.0145, .064, .16, .084),
  m_firm: b => b.cap(.0088, .062, LIP, { y: H - .096, z: .2725, rz: PI / 2 }, 7).cap(.0052, .026, '#c98574', { y: H - .117, z: .2655, rz: PI / 2 }, 5),
  m_soft: b => b.ring(.105, .0088, LIP, { y: H + .012, z: .287, rz: PI + PI / 2 - .36, rx: .14 }, .72, 12),
  m_smirk: b => b.ring(.078, .0088, LIP, { x: .004, y: H - .018, z: .2685, rz: 4.18, rx: .1 }, 1.32, 12), m_grim: b => b.ring(.12, .0092, LIP, { y: H - .212, z: .2635, rz: PI / 2 - .3, rx: .12 }, .6, 10),
  b_walrus: b => { whisk(b, .072, -.072, .05, .5); for (const s of [-1, 1]) b.ball(.036, W, { x: s * .104, y: H - .098, z: .2455, sy: 1.05, sz: .55, rz: s * .22 }, 9, 7); },
  ...Object.fromEntries(Object.entries(SHAVE).flatMap(([id, f]) => Object.entries(SHAPES).map(([k, s]) => [`${id}/${k}`, f(s)]))),
};
export interface Face { shape: ShapeId; head: string; eyes: string; brows: string; mouth: string; }
/** How each face of the wardrobe (`FACES`) is drawn. */
export const FACE: Record<string, Face> = {
  smile: { shape: 'round', head: 'head', eyes: 'eyes', brows: 'brows', mouth: 'grin' },
  serious: { shape: 'man', head: 'hd_serious', eyes: 'eyes_m', brows: 'br_thick', mouth: 'm_firm' },
  square: { shape: 'square', head: 'hd_square', eyes: 'eyes_m', brows: 'br_thick', mouth: 'm_soft' },
  charm: { shape: 'man', head: 'hd_charm', eyes: 'eyes_m', brows: 'br_up', mouth: 'm_smirk' },
  mature: { shape: 'man', head: 'hd_mature', eyes: 'eyes_n', brows: 'br_old', mouth: 'm_soft' },
  tough: { shape: 'square', head: 'hd_tough', eyes: 'eyes_n', brows: 'br_firm', mouth: 'm_grim' },
  slim: { shape: 'slim', head: 'hd_slim', eyes: 'eyes_n', brows: 'br_thin', mouth: 'm_firm' },
  calm: { shape: 'round', head: 'hd_calm', eyes: 'eyes_m', brows: 'brows', mouth: 'mouth' },
};
