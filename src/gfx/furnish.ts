import * as THREE from 'three';
import { ITEM, modelOf } from '../data/catalog';
import { Piece, Placed, body, half, pieceOf, turn } from '../sim/place';
import { uber } from './material';
import { model } from './models';
import type { Sprites } from './sprites';

/** Model of a placed item, in the state it is in. */
export const drawOf = (p: { i: string; c: number; on?: 1 }) => { const t = ITEM.get(p.i)!, id = modelOf(t, p.c); return t.use === 'parasol' && !p.on ? id.replace('i_umbrella', 'i_umbrella_c') : id; };
export interface Stand { id: string; x: number; y: number; z: number; yaw: number; }
const ATTR: [string, number][] = [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]];
/** Joins many models in one geometry: a furnished room costs a couple of draw calls. */
export function merge(list: Stand[]): THREE.BufferGeometry {
  const gs = list.map(s => model(s.id)), nv = gs.reduce((a, g) => a + g.attributes.position.count, 0), ni = gs.reduce((a, g) => a + (g.index ? g.index.count : g.attributes.position.count), 0), A = ATTR.map(([, n]) => new Float32Array(nv * n)), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0;
  list.forEach((s, j) => {
    const g = gs[j], c = Math.cos(s.yaw), n = Math.sin(s.yaw), count = g.attributes.position.count, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.color;
    for (let i = 0; i < count; i++) { const o = (v + i) * 3, x = P.getX(i), z = P.getZ(i), a = N.getX(i), b = N.getZ(i); A[0][o] = s.x + x * c + z * n; A[0][o + 1] = s.y + P.getY(i); A[0][o + 2] = s.z - x * n + z * c; A[1][o] = a * c + b * n; A[1][o + 1] = N.getY(i); A[1][o + 2] = -a * n + b * c; A[2][(v + i) * 2] = U.getX(i); A[2][(v + i) * 2 + 1] = U.getY(i); if (K) { A[3][o] = K.getX(i); A[3][o + 1] = K.getY(i); A[3][o + 2] = K.getZ(i); } else A[3][o] = A[3][o + 1] = A[3][o + 2] = 1; }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[k++] = v + g.index.getX(i); else for (let i = 0; i < count; i++) I[k++] = v + i; v += count;
  });
  const out = new THREE.BufferGeometry(); ATTR.forEach(([id, n], i) => out.setAttribute(id, new THREE.BufferAttribute(A[i], n))); out.setIndex(new THREE.BufferAttribute(I, 1)); out.computeBoundingSphere(); return out;
}
/** Furniture that stands still, joined by areas of 8 m so what is off screen is skipped. */
export class Furniture {
  group = new THREE.Group(); private parts = new Map<string, { key: string; mesh: THREE.Mesh }>();
  set(list: Stand[]) {
    const areas = new Map<string, Stand[]>(); for (const s of list) { const k = Math.floor(s.x / 8) + ',' + Math.floor(s.z / 8); let a = areas.get(k); if (!a) areas.set(k, a = []); a.push(s); }
    for (const [k, p] of this.parts) if (!areas.has(k)) { this.group.remove(p.mesh); p.mesh.geometry.dispose(); this.parts.delete(k); }
    for (const [k, a] of areas) { const key = a.map(s => `${s.id},${s.x.toFixed(3)},${s.y.toFixed(3)},${s.z.toFixed(3)},${s.yaw.toFixed(3)}`).join(';'), had = this.parts.get(k); if (had?.key === key) continue; const g = merge(a); if (had) { had.mesh.geometry.dispose(); had.mesh.geometry = g; had.key = key; } else { const mesh = new THREE.Mesh(g, uber); mesh.castShadow = mesh.receiveShadow = true; this.group.add(mesh); this.parts.set(k, { key, mesh }); } }
  }
  dispose() { for (const p of this.parts.values()) p.mesh.geometry.dispose(); this.parts.clear(); }
}
/** Contact shadows and light of the furniture, drawn as sprites. */
export function dress(flat: Sprites, air: Sprites, items: Placed[], rest: (p: Placed) => number, T: number, near: (x: number, z: number) => boolean) {
  for (const p of items) {
    if (!near(p.x, p.z)) continue; const t = ITEM.get(p.i)!; if (t.on === 'floor' && t.h > .12) flat.add('ao', p.x, .02, p.z, t.w * 1.5, t.d * 1.5, '#ffffff', .42, turn(p.r)); if (!p.on) continue; const y = rest(p) + t.h;
    if (t.use === 'lamp') { const big = t.id === 'chandelier' ? 2.6 : t.on === 'top' || t.h < .6 ? 1.15 : 1.6, c = t.id === 'neon' ? ['#ff4f8b', '#35d6ff', '#ffc63a', '#7dff8a'][p.c] ?? '#ff4f8b' : '#ffdf9a'; const ly = t.on === 'ceil' ? rest(p) + .1 : t.on === 'wall' ? rest(p) + t.h * .6 : y - Math.min(.25, t.h * .18); if (t.id === 'stringlights') { const a = turn(p.r); for (let i = -2; i <= 2; i++) air.add('glow', p.x + Math.cos(a) * i * .6, 2.15, p.z - Math.sin(a) * i * .6, .55, undefined, c, .55); } else air.add('glow', p.x, ly, p.z, big, undefined, c, .5 + Math.sin(T * 1.7 + p.u) * .03); if (t.on !== 'wall') flat.add('glow', p.x, .03, p.z, big * 2.5, undefined, c, .2); }
    else if (t.use === 'fire') { for (let i = 0; i < 3; i++) { const k = (T * 1.5 + i / 3 + p.u * .3) % 1, a = turn(p.r), f = t.id === 'fireplace' ? .1 : 0; air.add('puff', p.x + Math.sin(a) * f + Math.sin(T * 7 + i * 2) * .05, (t.id === 'fireplace' ? .25 : .3) + k * .45, p.z + Math.cos(a) * f, .42 * (1 - k * .6), undefined, k < .35 ? '#ffe27a' : '#ff8a3c', .85 * (1 - k)); } flat.add('glow', p.x, .035, p.z, 3.2, undefined, '#ff9a4a', .28 + Math.sin(T * 9) * .03); }
    else if (t.use === 'tv') { const a = turn(p.r), c = ['#8fc7ff', '#ffb3d1', '#b8ffcf', '#ffe3a1'][Math.floor(T * .7 + p.u) % 4]; air.add('glow', p.x + Math.sin(a) * .25, rest(p) + t.h * .58, p.z + Math.cos(a) * .25, t.w * 1.5, t.h * 1.6, c, .42 + Math.sin(T * 11) * .05); flat.add('glow', p.x + Math.sin(a) * 1, .035, p.z + Math.cos(a) * 1, 2.6, undefined, c, .2); }
    else if (t.use === 'music') { for (let i = 0; i < 2; i++) { const k = (T * .5 + i / 2 + p.u * .17) % 1; air.add('dot', p.x + Math.sin(T * 2 + i * 3) * .25, y + .15 + k * .7, p.z, .11, undefined, i ? '#ff94b8' : '#8fd0ff', 1 - k); } }
  }
}

/** Things held in build mode: see-through copy, footprint, arrow of the front and the grid around. */
export class Ghost {
  group = new THREE.Group(); private mats = { ok: see('#c9ffd0'), no: see('#ff8f86') }; private mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mats.ok); private foot: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; private dir: THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>; private grid: THREE.LineSegments; private y = 0; private id = '';
  constructor() {
    const flat = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false }); this.foot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), flat('#4fe07a', .42)); const s = new THREE.Shape(); s.moveTo(-.2, 0); s.lineTo(.2, 0); s.lineTo(0, .24); this.dir = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false }));
    const pts: number[] = [], R = 4; for (let i = -R * 2; i <= R * 2; i++) { const a = i / 2; pts.push(a, 0, -R, a, 0, R, -R, 0, a, R, 0, a); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); this.grid = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .34, depthWrite: false })); for (const m of [this.foot, this.dir, this.grid]) m.renderOrder = 3; this.group.add(this.mesh, this.foot, this.dir, this.grid); this.group.visible = false; this.mesh.castShadow = true;
  }
  /** `held` is null while nothing is being placed; `mark` shows a selected piece that stays where it is. */
  show(p: Piece | null, o: { id: string; y: number; ok: boolean; snap: boolean; t: number }) {
    this.group.visible = !!p; if (!p) { this.id = ''; return; } if (this.id !== o.id) { this.id = o.id; this.mesh.geometry = model(o.id); this.y = .35; } this.y += (.09 - this.y) * .2; this.mesh.material = o.ok ? this.mats.ok : this.mats.no; this.mesh.position.set(p.x, o.y + this.y + Math.sin(o.t * 4) * .015, p.z); this.mesh.rotation.y = turn(p.r);
    const c = o.ok ? '#37d867' : '#ff4d45', wall = p.spot === 'wall'; this.foot.visible = this.dir.visible = !wall; this.foot.material.color.set(c); this.foot.position.set(p.x, .045, p.z); this.foot.rotation.y = turn(p.r); this.foot.scale.set(p.w + .08, 1, p.d + .08); this.dir.position.set(p.x + Math.sin(turn(p.r)) * (p.d / 2 + .1), .05, p.z + Math.cos(turn(p.r)) * (p.d / 2 + .1)); this.dir.rotation.y = turn(p.r); this.dir.material.color.set(c); this.grid.visible = o.snap && !wall; this.grid.position.set(Math.round(p.x * 2) / 2, .04, Math.round(p.z * 2) / 2);
  }
  dispose() { this.mats.ok.dispose(); this.mats.no.dispose(); this.foot.material.dispose(); this.dir.material.dispose(); this.grid.geometry.dispose(); }
}
const see = (c: string) => { const m = uber.clone(); m.color.set(c); m.transparent = true; m.opacity = .88; m.onBeforeCompile = uber.onBeforeCompile; m.customProgramCacheKey = uber.customProgramCacheKey; return m; };
/** Half sizes of what a tap on the floor should hit, generous for small things. */
export const hitBox = (p: Placed | Piece) => { const q = 'k' in p ? p : pieceOf(p), [a, b] = half(body(q)); return [Math.max(.38, a), Math.max(.38, b)]; };
