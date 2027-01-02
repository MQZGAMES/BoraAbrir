// Packs the CC0 source kits into ONE compressed GLB + ONE texture atlas.
// Every model shares a single material, so the whole world renders in few draw calls.
//   node scripts/build-assets.mjs <dir with the source kits> [--all]
// Without --all only the models referenced in src/ (e.g. 'r:oven') are packed.
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { weld, reorder, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const SRC = process.argv[2] || process.env.BORA_ASSETS;
const ALL = process.argv.includes('--all');
/** `--also=fk` packs every model of those kits too (handy while modelling). */ const ALSO = (process.argv.find(a => a.startsWith('--also=')) ?? '').slice(7);
if (!SRC) throw new Error('usage: build-assets.mjs <source kits dir> [--all]');
const CELL = 512, COLS = 3, ROWS = 2;
// prefix -> kit folder + atlas cell. Cell 5 stays white (vertex-coloured models made in code).
const PACKS = {
  r: { dir: 'kk-Restaurant-Bits', cell: 0 },
  f: { dir: 'kk-Furniture-Bits', cell: 1 },
  c: { dir: 'kk-City-Builder-Bits', cell: 2 },
  b: { dir: 'tiny_treats_baked_goods_1.0', cell: 3 },
  k: { dir: 'tiny_treats_charming_kitchen_1.0', cell: 4 },
};
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name === '.git' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

let used = null;
if (!ALL) {
  const text = walk('src').filter(f => f.endsWith('.ts')).map(f => fs.readFileSync(f, 'utf8')).join('\n');
  used = new Set([...text.matchAll(/['"`]([rfcbk]:[A-Za-z0-9_]+)['"`]/g)].map(m => m[1]));
}

await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const out = new Document(); const buf = out.createBuffer(); const scene = out.createScene('models'); const mat = out.createMaterial('atlas');
const layers = [{ input: await sharp({ create: { width: CELL, height: CELL, channels: 3, background: '#ffffff' } }).png().toBuffer(), left: 2 * CELL, top: CELL }];
const found = new Set();

for (const [key, pack] of Object.entries(PACKS)) {
  const files = walk(path.join(SRC, pack.dir)); const ox = pack.cell % COLS, oy = Math.floor(pack.cell / COLS); const names = new Set(); let tex = null;
  for (const f of files.filter(f => /\.(gltf|glb)$/.test(f))) {
    const name = path.basename(f).replace(/\.(gltf|glb)$/, ''); const id = `${key}:${name}`;
    if (names.has(name) || (used && !used.has(id) && !ALSO.includes(key))) continue;
    names.add(name); found.add(id);
    const doc = await io.read(f); tex ??= doc.getRoot().listTextures()[0]?.getImage();
    const pos = [], nor = [], uv = [], idx = [];
    for (const node of doc.getRoot().listNodes()) {
      const mesh = node.getMesh(); if (!mesh) continue; const m = node.getWorldMatrix();
      for (const p of mesh.listPrimitives()) {
        const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices(); const base = pos.length / 3; const a = [], n = [], u = [];
        for (let i = 0; i < P.getCount(); i++) {
          P.getElement(i, a); N.getElement(i, n); U ? U.getElement(i, u) : (u[0] = u[1] = .5);
          pos.push(m[0]*a[0]+m[4]*a[1]+m[8]*a[2]+m[12], m[1]*a[0]+m[5]*a[1]+m[9]*a[2]+m[13], m[2]*a[0]+m[6]*a[1]+m[10]*a[2]+m[14]);
          const nx = m[0]*n[0]+m[4]*n[1]+m[8]*n[2], ny = m[1]*n[0]+m[5]*n[1]+m[9]*n[2], nz = m[2]*n[0]+m[6]*n[1]+m[10]*n[2], l = Math.hypot(nx, ny, nz) || 1;
          nor.push(nx / l, ny / l, nz / l);
          uv.push((ox + Math.min(.997, Math.max(.003, u[0]))) / COLS, (oy + Math.min(.997, Math.max(.003, u[1]))) / ROWS);
        }
        for (let i = 0; i < (I ? I.getCount() : P.getCount()); i++) idx.push(base + (I ? I.getScalar(i) : i));
      }
    }
    const acc = (t, arr) => out.createAccessor().setType(t).setArray(arr).setBuffer(buf);
    const prim = out.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', new Uint32Array(idx)))
      .setAttribute('POSITION', acc('VEC3', new Float32Array(pos))).setAttribute('NORMAL', acc('VEC3', new Float32Array(nor))).setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(uv)));
    scene.addChild(out.createNode(id).setMesh(out.createMesh(id).addPrimitive(prim)));
  }
  if (!tex) tex = await io.read(files.find(f => /\.(gltf|glb)$/.test(f))).then(d => d.getRoot().listTextures()[0].getImage());
  layers.push({ input: await sharp(Buffer.from(tex)).resize(CELL, CELL, { kernel: 'lanczos3' }).removeAlpha().png().toBuffer(), left: ox * CELL, top: oy * CELL });
}
const missing = used ? [...used].filter(u => !found.has(u)) : [];
if (missing.length) { console.error('models not found:', missing.join(', ')); process.exitCode = 1; }
await out.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }));
out.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
fs.mkdirSync('public/assets', { recursive: true });
await io.write('public/assets/models.glb', out);
await sharp({ create: { width: CELL * COLS, height: CELL * ROWS, channels: 3, background: '#fff' } }).composite(layers).webp({ quality: 92 }).toFile('public/assets/atlas.webp');
console.log(`${found.size} models`, (fs.statSync('public/assets/models.glb').size / 1024 | 0) + 'KB', 'atlas', (fs.statSync('public/assets/atlas.webp').size / 1024 | 0) + 'KB');
