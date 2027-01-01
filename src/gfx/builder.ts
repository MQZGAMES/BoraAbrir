import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { WHITE_UV } from './material';
import { kit } from './assets';

export interface T { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number; sx?: number; sy?: number; sz?: number; }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), NM = new THREE.Matrix3(), V = new THREE.Vector3(), C = new THREE.Color(), C2 = new THREE.Color();
const cache = new Map<string, THREE.BufferGeometry>();
const memo = (k: string, f: () => THREE.BufferGeometry) => { let g = cache.get(k); if (!g) cache.set(k, g = f()); return g; };

export type Col = number | string;

/** Accumulates primitives and kit models into one vertex-coloured geometry. */
export class Builder {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; idx: number[] = [];
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];

  push(t: T) { this.stack.push(this.stack[this.stack.length - 1].clone().multiply(mat(t))); return this; }
  pop() { this.stack.pop(); return this; }
  at(t: T, f: (b: Builder) => void) { this.push(t); f(this); this.pop(); return this; }

  geo(g: THREE.BufferGeometry, color: Col, t: T = {}, keepUv = false, top?: Col) {
    M.copy(this.stack[this.stack.length - 1]).multiply(mat(t)); NM.getNormalMatrix(M); const flip = M.determinant() < 0;
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, base = this.pos.length / 3; C.set(color as THREE.ColorRepresentation);
    let y0 = 0, y1 = 1; if (top !== undefined) { g.computeBoundingBox(); y0 = g.boundingBox!.min.y; y1 = g.boundingBox!.max.y; C2.set(top as THREE.ColorRepresentation); }
    for (let i = 0; i < p.count; i++) {
      const k = top !== undefined ? (p.getY(i) - y0) / (y1 - y0) : 0;
      V.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(V.x, V.y, V.z);
      V.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); this.nor.push(V.x, V.y, V.z);
      if (keepUv) this.uv.push(u.getX(i), u.getY(i)); else this.uv.push(WHITE_UV[0], WHITE_UV[1]);
      const r = c ? c.getX(i) : 1, gg = c ? c.getY(i) : 1, b = c ? c.getZ(i) : 1;
      if (top !== undefined) this.col.push(C.r + (C2.r - C.r) * k, C.g + (C2.g - C.g) * k, C.b + (C2.b - C.b) * k); else this.col.push(C.r * r, C.g * gg, C.b * b);
    }
    const I = g.index; const cnt = I ? I.count : p.count; const at = (i: number) => base + (I ? I.getX(i) : i);
    for (let i = 0; i < cnt; i += 3) flip ? this.idx.push(at(i), at(i + 2), at(i + 1)) : this.idx.push(at(i), at(i + 1), at(i + 2));
    return this;
  }
  /** Rounded box; origin at the bottom centre. */
  box(w: number, h: number, d: number, color: Col, t: T = {}, r = 0.05, seg = 2, top?: Col) {
    r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
    return this.geo(memo(`b${w},${h},${d},${r},${seg}`, () => (seg < 2 && r <= .02 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, seg, r)).translate(0, h / 2, 0)), color, t, false, top);
  }
  /** Bevelled cylinder / cone; origin at the bottom centre. */
  cyl(rb: number, rt: number, h: number, color: Col, t: T = {}, bevel = 0.03, seg = 20, top?: Col) {
    const b = Math.min(bevel, h / 2.2, rb * .6 || bevel, rt * .6 || bevel);
    return this.geo(memo(`c${rb},${rt},${h},${b},${seg}`, () => lathe([[0, 0], [rb - b, 0], [rb - b * .3, b * .3], [rb, b], [rt, h - b], [rt - b * .3, h - b * .3], [rt - b, h], [0, h]], seg)), color, t, false, top);
  }
  ball(r: number, color: Col, t: T = {}, w = 16, h = 12) { return this.geo(memo(`s${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h)), color, t); }
  /** Plain post with flat ends: a third of the faces of `cyl`, for things that appear by the dozen. */
  rod(rb: number, rt: number, h: number, color: Col, t: T = {}, seg = 7) { return this.geo(memo(`r${rb},${rt},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0)), color, t); }
  cap(r: number, len: number, color: Col, t: T = {}, seg = 12) { return this.geo(memo(`k${r},${len},${seg}`, () => new THREE.CapsuleGeometry(r, len, 3, seg)), color, t); }
  ring(r: number, tube: number, color: Col, t: T = {}, arc = Math.PI * 2, seg = 24) { return this.geo(memo(`t${r},${tube},${arc},${seg}`, () => new THREE.TorusGeometry(r, tube, 8, seg, arc)), color, t); }
  lathe(pts: [number, number][], color: Col, t: T = {}, seg = 20, top?: Col) { return this.geo(memo('l' + JSON.stringify(pts) + seg, () => lathe(pts, seg)), color, t, false, top); }
  plane(w: number, d: number, color: Col, t: T = {}) { return this.geo(memo(`p${w},${d}`, () => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), color, t); }
  /** Model from the CC0 kits, e.g. 'r:oven'. */
  kit(id: string, t: T = {}, tint: Col = 0xffffff) { return this.geo(kit(id), tint, t, true); }

  /** The same geometry cut into square areas, so whatever is off screen is never drawn. */
  split(size = 11) {
    const parts = new Map<string, { b: Builder; seen: Map<number, number> }>(), { pos, nor, uv, col, idx } = this;
    for (let i = 0; i < idx.length; i += 3) {
      const x = (pos[idx[i] * 3] + pos[idx[i + 1] * 3] + pos[idx[i + 2] * 3]) / 3, z = (pos[idx[i] * 3 + 2] + pos[idx[i + 1] * 3 + 2] + pos[idx[i + 2] * 3 + 2]) / 3, k = Math.floor(x / size) + ',' + Math.floor(z / size);
      let p = parts.get(k); if (!p) parts.set(k, p = { b: new Builder(), seen: new Map() }); const { b, seen } = p;
      for (let j = i; j < i + 3; j++) { const v = idx[j]; let n = seen.get(v); if (n === undefined) { n = b.pos.length / 3; seen.set(v, n); b.pos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); b.nor.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]); b.uv.push(uv[v * 2], uv[v * 2 + 1]); b.col.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]); } b.idx.push(n); }
    }
    return [...parts.values()].map(p => p.b.build());
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
function mat(t: T) { return new THREE.Matrix4().compose(P.set(t.x ?? 0, t.y ?? 0, t.z ?? 0), Q.setFromEuler(E.set(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0, 'YXZ')), S.set((t.s ?? 1) * (t.sx ?? 1), (t.s ?? 1) * (t.sy ?? 1), (t.s ?? 1) * (t.sz ?? 1))); }

/** Lathe with averaged normals except on sharp profile corners. */
function lathe(pts: [number, number][], seg: number) { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 0.0001), p[1])), seg); return g; }
export const build = (f: (b: Builder) => void) => { const b = new Builder(); f(b); return b.build(); };
