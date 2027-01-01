import * as THREE from 'three';
import { model } from './models';
import { uber } from './material';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3();
const heights = new Map<string, number>(), NEST: Record<string, number> = { plate: .5, platedirty: .5, pizza: .8, pizzaraw: .8, croissant: .7, fruit: .82, veggies: .72, trash: .7, donut: .8, money: 1 };
/** Height a stacked unit adds (slightly less than the model, so piles look settled). */
export function itemH(id: string) { let h = heights.get(id); if (h === undefined) { const b = model(id).boundingBox!; heights.set(id, h = Math.max(.05, b.max.y * (NEST[id] ?? .92))); } return h; }

/** Every loose object of the world (products, bills, vehicles): one draw call per type. */
export class Items {
  group = new THREE.Group(); private m = new Map<string, THREE.InstancedMesh>(); private n = new Map<string, number>();
  dispose() { for (const m of this.m.values()) m.dispose(); }
  begin() { for (const k of this.n.keys()) this.n.set(k, 0); }
  add(id: string, x: number, y: number, z: number, yaw = 0, s = 1, rx = 0, rz = 0, sy = 1) {
    let m = this.m.get(id), i = this.n.get(id) ?? 0;
    if (!m || i >= m.instanceMatrix.count) { const cap = m ? m.instanceMatrix.count * 2 : id.startsWith('c:') || id === 'truck' || id === 'moto' ? 8 : 64, o = m; m = new THREE.InstancedMesh(model(id), uber, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (o) { (m.instanceMatrix.array as Float32Array).set(o.instanceMatrix.array as Float32Array); this.group.remove(o); o.dispose(); } m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.m.set(id, m); this.group.add(m); }
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, yaw, rz)), S.set(s, s * sy, s)); m.setMatrixAt(i, M); this.n.set(id, i + 1);
  }
  end() { for (const [k, m] of this.m) { const c = this.n.get(k) ?? 0; m.count = c; m.visible = c > 0; if (c) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, c * 16); m.instanceMatrix.needsUpdate = true; } } }
}
