import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { initMaterials } from './material';

const kits = new Map<string, THREE.BufferGeometry>();
export const kitNames = () => [...kits.keys()];
export function kit(id: string) { const g = kits.get(id); if (!g) throw new Error('unknown kit model ' + id); return g; }

/** Loads the packed kits. Quantized attributes are expanded so geometries can be merged freely. */
export async function loadAssets(onProgress: (k: number) => void) {
  const base = import.meta.env.BASE_URL + 'assets/';
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never);
  const [gltf, tex] = await Promise.all([
    new Promise<{ scene: THREE.Group }>((ok, fail) => loader.load(base + 'models.glb', ok as never, e => onProgress(e.total ? e.loaded / e.total : .5), fail)),
    new THREE.TextureLoader().loadAsync(base + 'atlas.webp'),
  ]);
  initMaterials(tex); gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    // GLTFLoader strips ':' from node names; the pipeline uses single-letter prefixes.
    const raw = (m.userData.name as string) || m.name || (m.parent?.name ?? ''); const id = raw.includes(':') ? raw : raw[0] + ':' + raw.slice(1);
    const src = m.geometry, n = src.attributes.position.count, g = new THREE.BufferGeometry(), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(src.attributes.position, i).applyMatrix4(m.matrixWorld).toArray(pos, i * 3);
      v.fromBufferAttribute(src.attributes.normal, i).applyMatrix3(nm).normalize().toArray(nor, i * 3);
      uv[i * 2] = src.attributes.uv.getX(i); uv[i * 2 + 1] = src.attributes.uv.getY(i);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    g.setIndex(src.index); g.computeBoundingBox(); kits.set(id, g);
  });
  onProgress(1);
}
