import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

/** Writes the service worker with the exact list of files of this build, so the game opens offline. */
const offline = () => ({
  name: 'offline', apply: 'build' as const,
  generateBundle(this: { emitFile(f: { type: 'asset'; fileName: string; source: string }): void }, _o: unknown, bundle: Record<string, { type: string; code?: string; source?: string | Uint8Array }>) {
    const pub = (d: string): string[] => readdirSync('public/' + d).flatMap(f => statSync(`public/${d}${f}`).isDirectory() ? pub(`${d}${f}/`) : [d + f]), files = [...Object.keys(bundle).filter(f => f !== 'index.html' && !f.endsWith('.map')), ...pub('').filter(f => f !== 'og.jpg')], h = createHash('sha256');
    for (const f of Object.keys(bundle).sort()) h.update(f + (bundle[f].code ?? bundle[f].source ?? '')); for (const f of pub('')) h.update(readFileSync('public/' + f)); h.update(readFileSync('index.html'));
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const V='bora-${h.digest('hex').slice(0, 12)}',F=${JSON.stringify(['./', ...files.map(f => './' + f)])};
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('bora-')&&n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
if(r.mode==='navigate'){e.respondWith(Promise.race([fetch(r),new Promise((_,no)=>setTimeout(no,3000))]).catch(()=>caches.match('./',{ignoreVary:true})).then(x=>x||fetch(r)));return}
e.respondWith(caches.match(r,{ignoreSearch:true,ignoreVary:true}).then(x=>x||fetch(r)))});
` });
  },
});
export default defineConfig({
  base: './', plugins: [offline()],
  build: { target: 'es2021', chunkSizeWarningLimit: 900, rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
