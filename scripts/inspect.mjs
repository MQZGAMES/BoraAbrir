// Prints size, triangle count and UV range for every source model.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';
import fs from 'node:fs'; import path from 'node:path';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const walk = d => fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name==='.git'?[]:e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const seen=new Set();
for (const root of process.argv.slice(2)) for (const f of walk(root)) {
  if(!/\.(gltf|glb)$/.test(f)) continue; const n=path.basename(f).replace(/\.(gltf|glb)$/,''); const k=root+n; if(seen.has(k)) continue; seen.add(k);
  const doc=await io.read(f); const r=doc.getRoot(); const b=getBounds(r.listScenes()[0]); let t=0,lo=9,hi=-9;
  for(const m of r.listMeshes()) for(const p of m.listPrimitives()){t+=(p.getIndices()?.getCount()??0)/3; const uv=p.getAttribute('TEXCOORD_0'); if(uv){lo=Math.min(lo,...uv.getMinNormalized([]));hi=Math.max(hi,...uv.getMaxNormalized([]));}}
  const s=b.max.map((v,i)=>(v-b.min[i]).toFixed(1)).join('x');
  process.stdout.write(`${n} ${s} y${b.min[1].toFixed(1)} t${t}${lo<0||hi>1?' UV!':''} m${r.listMaterials().length}${r.listNodes().length>1?' n'+r.listNodes().length:''} | `);
}
