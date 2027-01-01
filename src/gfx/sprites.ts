import * as THREE from 'three';
import { ITEMS } from '../data/items';
import type { Icons } from './icons';

/** One texture with every 2D sprite of the world: item icons, digits, bubbles, emotes and particles. */
const CW = 1536, CH = 1024, S = 128, COLS = 12, /** drawn larger than these units, for dense screens */ K = 1.5;
export const cells = new Map<string, [number, number, number, number]>();
export let atlasTex: THREE.CanvasTexture;
const reg = (id: string, x: number, y: number, w: number, h: number) => cells.set(id, [x / CW, 1 - (y + h) / CH, w / CW, h / CH]);

export function makeAtlas(icons: Icons, font: string) {
  const c = document.createElement('canvas'); c.width = CW * K; c.height = CH * K; const g = c.getContext('2d')!; g.scale(K, K); let n = 0;
  const cell = (id: string, f: (g: CanvasRenderingContext2D) => void) => { const x = n % COLS * S, y = Math.floor(n / COLS) * S; n++; g.save(); g.beginPath(); g.rect(x, y, S, S); g.clip(); g.translate(x, y); f(g); g.restore(); reg(id, x + 1, y + 1, S - 2, S - 2); };
  for (const id in ITEMS) cell(id, q => icons.draw(id, q, 6, 6, 116));
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const glyph = (id: string, t: string, size = 112, fill = '#ffffff', line = '#3a2335') => cell(id, q => { q.font = `800 ${size}px ${font}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 20; q.strokeStyle = line; q.strokeText(t, 64, 70); q.fillStyle = fill; q.fillText(t, 64, 70); });
  for (const d of '0123456789') glyph('n' + d, d); glyph('n+', '+'); glyph('n.', ','); glyph('nx', '×'); glyph('nm', 'mil', 62); glyph('nM', 'mi', 74); glyph('nB', 'bi', 74); glyph('nT', 'tri', 74); glyph('nMAX', 'MAX', 56);
  const radial = (q: CanvasRenderingContext2D, stops: [number, string][], r = 62) => { const k = q.createRadialGradient(64, 64, 0, 64, 64, r); stops.forEach(s => k.addColorStop(...s)); q.fillStyle = k; q.fillRect(0, 0, 128, 128); };
  const face = (fill: string, edge: string, f: (q: CanvasRenderingContext2D) => void) => (q: CanvasRenderingContext2D) => { q.beginPath(); q.arc(64, 64, 54, 0, 7); q.fillStyle = '#fff'; q.fill(); const k = q.createLinearGradient(0, 14, 0, 114); k.addColorStop(0, fill); k.addColorStop(1, edge); q.beginPath(); q.arc(64, 64, 47, 0, 7); q.fillStyle = k; q.fill(); q.fillStyle = q.strokeStyle = '#4a2a25'; q.lineWidth = 7; q.lineCap = 'round'; f(q); };
  const eyes = (q: CanvasRenderingContext2D) => { for (const x of [47, 81]) { q.beginPath(); q.ellipse(x, 54, 6, 9, 0, 0, 7); q.fill(); } }, star = (q: CanvasRenderingContext2D, x: number, y: number, R: number, r: number, n = 5) => { q.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, k = i % 2 ? r : R; q.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } q.closePath(); };
  const heart = (q: CanvasRenderingContext2D, x: number, y: number, s: number) => { q.beginPath(); q.moveTo(x, y + s * .9); q.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .8, y - s * 1.25, x, y - s * .35); q.bezierCurveTo(x + s * .8, y - s * 1.25, x + s * 1.7, y - s * .2, x, y + s * .9); q.closePath(); };
  cell('blob', q => radial(q, [[0, 'rgba(40,20,40,.62)'], [.45, 'rgba(40,20,40,.42)'], [1, 'rgba(40,20,40,0)']])); cell('glow', q => radial(q, [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']])); cell('puff', q => { for (const [x, y, r] of [[50, 72, 30], [80, 74, 28], [64, 52, 32]]) { const k = q.createRadialGradient(x - 6, y - 8, 2, x, y, r); k.addColorStop(0, '#fff'); k.addColorStop(.7, 'rgba(255,255,255,.9)'); k.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = k; q.fillRect(0, 0, 128, 128); } });
  cell('dot', q => { q.fillStyle = '#fff'; q.beginPath(); q.arc(64, 64, 58, 0, 7); q.fill(); }); cell('sq', q => { q.fillStyle = '#fff'; q.beginPath(); q.roundRect(14, 30, 100, 68, 12); q.fill(); }); cell('ring', q => { q.strokeStyle = '#fff'; q.lineWidth = 11; q.beginPath(); q.arc(64, 64, 55, 0, 7); q.stroke(); q.fillStyle = 'rgba(255,255,255,.28)'; q.fill(); });
  cell('spark', q => { star(q, 64, 64, 60, 12, 4); q.fillStyle = '#fff'; q.fill(); }); cell('star', q => { star(q, 64, 68, 56, 27); q.lineWidth = 12; q.lineJoin = 'round'; q.strokeStyle = '#8a4b12'; q.stroke(); const k = q.createLinearGradient(0, 10, 0, 118); k.addColorStop(0, '#ffe868'); k.addColorStop(1, '#ffab1f'); q.fillStyle = k; q.fill(); });
  cell('coin', q => { q.beginPath(); q.arc(64, 64, 56, 0, 7); q.fillStyle = '#b56a10'; q.fill(); const k = q.createLinearGradient(0, 10, 0, 118); k.addColorStop(0, '#ffe36a'); k.addColorStop(1, '#ffb020'); q.beginPath(); q.arc(64, 62, 50, 0, 7); q.fillStyle = k; q.fill(); q.beginPath(); q.arc(64, 62, 36, 0, 7); q.lineWidth = 6; q.strokeStyle = '#e08c14'; q.stroke(); q.fillStyle = '#c87510'; q.font = `800 62px ${font}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('$', 64, 67); });
  cell('love', face('#ffdf6b', '#ffb53d', q => { q.fillStyle = '#ff4d6d'; heart(q, 45, 55, 13); q.fill(); heart(q, 83, 55, 13); q.fill(); q.fillStyle = '#7d2f2f'; q.beginPath(); q.arc(64, 72, 21, .1, Math.PI - .1); q.fill(); })); cell('ok', face('#ffe98a', '#ffc64a', q => { eyes(q); q.beginPath(); q.arc(64, 70, 18, .35, Math.PI - .35); q.stroke(); })); cell('miss', face('#ffd08a', '#ff9a5c', q => { eyes(q); q.beginPath(); q.moveTo(50, 84); q.lineTo(78, 84); q.stroke(); })); cell('sad', face('#a9d4ff', '#6fa6ec', q => { eyes(q); q.beginPath(); q.arc(64, 94, 17, Math.PI + .4, -.4); q.stroke(); }));
  cell('heart', q => { heart(q, 64, 66, 44); q.lineWidth = 12; q.strokeStyle = '#fff'; q.lineJoin = 'round'; q.stroke(); q.fillStyle = '#ff4d6d'; q.fill(); }); cell('alert', q => { q.beginPath(); q.arc(64, 64, 56, 0, 7); q.fillStyle = '#fff'; q.fill(); q.beginPath(); q.arc(64, 64, 47, 0, 7); q.fillStyle = '#ff4d4d'; q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.roundRect(56, 30, 16, 42, 8); q.fill(); q.beginPath(); q.arc(64, 88, 9, 0, 7); q.fill(); });
  cell('crown', q => { q.beginPath(); q.moveTo(18, 98); q.lineTo(12, 40); q.lineTo(40, 62); q.lineTo(64, 24); q.lineTo(88, 62); q.lineTo(116, 40); q.lineTo(110, 98); q.closePath(); q.lineJoin = 'round'; q.lineWidth = 14; q.strokeStyle = '#7d4210'; q.stroke(); q.fillStyle = '#ffcb3d'; q.fill(); q.fillStyle = '#ff5f7c'; q.beginPath(); q.arc(64, 76, 9, 0, 7); q.fill(); }); cell('chev', q => { q.strokeStyle = '#fff'; q.lineWidth = 24; q.lineCap = q.lineJoin = 'round'; q.beginPath(); q.moveTo(26, 84); q.lineTo(64, 44); q.lineTo(102, 84); q.stroke(); }); cell('check', q => { q.beginPath(); q.arc(64, 64, 56, 0, 7); q.fillStyle = '#fff'; q.fill(); q.beginPath(); q.arc(64, 64, 47, 0, 7); q.fillStyle = '#3fbf62'; q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 14; q.lineCap = q.lineJoin = 'round'; q.beginPath(); q.moveTo(42, 66); q.lineTo(58, 82); q.lineTo(88, 48); q.stroke(); });
  // soft rounded square: contact shadow below furniture
  cell('ao', q => { q.filter = `blur(${13 * K}px)`; q.fillStyle = 'rgba(50,24,44,.95)'; q.beginPath(); q.roundRect(27, 27, 74, 74, 10); q.fill(); q.filter = 'none'; });
  cell('foot', q => { q.fillStyle = '#fff'; for (const [x, r] of [[46, -.1], [82, .1]]) { q.save(); q.translate(x, 64); q.rotate(r); q.beginPath(); q.ellipse(0, -14, 13, 21, 0, 0, 7); q.fill(); q.beginPath(); q.ellipse(0, 26, 10, 12, 0, 0, 7); q.fill(); q.restore(); } });
  // order bubbles for 1, 2 and 3 items
  let x = 0; for (const [i, w] of [[1, 190], [2, 320], [3, 450]]) { const y = CH - S; g.save(); g.translate(x, y); g.shadowColor = 'rgba(40,20,40,.35)'; g.shadowBlur = 8 * K; g.shadowOffsetY = 4 * K; g.fillStyle = '#fffdf8'; g.beginPath(); g.roundRect(8, 6, w - 16, 94, 34); g.moveTo(w / 2 - 15, 98); g.lineTo(w / 2, 119); g.lineTo(w / 2 + 15, 98); g.fill(); g.restore(); reg('bub' + i, x, y, w, S); x += w + 4; }
  if (n > COLS * (CH / S - 1)) console.warn('sprite atlas is full', n); atlasTex = new THREE.CanvasTexture(c); atlasTex.colorSpace = THREE.NoColorSpace; atlasTex.premultiplyAlpha = true; atlasTex.anisotropy = 4; return c;
}

const VS = (flat: boolean) => `attribute vec3 iPos; attribute vec4 iBox; attribute vec4 iUv; attribute vec4 iCol; attribute float iRot; varying vec2 vUv; varying vec4 vCol;
void main(){ vUv = iUv.xy + uv * iUv.zw; vCol = iCol; float c = cos(iRot), s = sin(iRot); vec2 p = (position.xy + iBox.zw) * iBox.xy; p = vec2(p.x*c - p.y*s, p.x*s + p.y*c);
${flat ? 'vec4 mv = viewMatrix * vec4(iPos + vec3(p.x, 0., -p.y), 1.);' : 'vec4 mv = viewMatrix * vec4(iPos, 1.); mv.xy += p;'} gl_Position = projectionMatrix * mv; }`;
const FS = `uniform sampler2D map; varying vec2 vUv; varying vec4 vCol; void main(){ vec4 t = texture2D(map, vUv, -.6); gl_FragColor = vec4(t.rgb * vCol.rgb * vCol.a, t.a * vCol.a); if (gl_FragColor.a < .004) discard;}`;
const N = 17, c3 = new THREE.Color(), colors = new Map<string, THREE.Color>();
/** Sprite colours stay in sRGB from canvas to screen. All quads of one layer in a single draw call. `flat` lies on the floor, otherwise it faces the camera. */
export class Sprites {
  mesh: THREE.Mesh; private d: Float32Array; private ib: THREE.InstancedInterleavedBuffer; private geo = new THREE.InstancedBufferGeometry(); n = 0;
  constructor(private max: number, o: { flat?: boolean; over?: boolean; order: number }) {
    const q = new THREE.PlaneGeometry(1, 1); this.geo.index = q.index; this.geo.setAttribute('position', q.attributes.position); this.geo.setAttribute('uv', q.attributes.uv);
    this.d = new Float32Array(max * N); this.ib = new THREE.InstancedInterleavedBuffer(this.d, N); this.ib.setUsage(THREE.DynamicDrawUsage); const a = (n: string, s: number, off: number) => this.geo.setAttribute(n, new THREE.InterleavedBufferAttribute(this.ib, s, off)); a('iPos', 3, 0); a('iBox', 4, 3); a('iUv', 4, 7); a('iCol', 4, 11); a('iRot', 1, 15);
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ uniforms: { map: { value: atlasTex } }, vertexShader: VS(!!o.flat), fragmentShader: FS, transparent: true, depthWrite: false, depthTest: !o.over, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: !!o.flat, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.mesh.frustumCulled = false; this.mesh.renderOrder = o.order;
  }
  dispose() { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
  begin() { this.n = 0; }
  /** ox/oy shift the quad on screen, in quad sizes. */
  add(id: string, x: number, y: number, z: number, w: number, h = w, color: string | THREE.Color = '#ffffff', a = 1, rot = 0, ox = 0, oy = 0) {
    if (this.n >= this.max || a <= 0) return; const u = cells.get(id); if (!u) return; let c: THREE.Color; if (typeof color === 'string') { c = colors.get(color)!; if (!c) { c3.set(color).convertLinearToSRGB(); colors.set(color, c = c3.clone()); } } else c = color; const d = this.d; let i = this.n++ * N;
    d[i++] = x; d[i++] = y; d[i++] = z; d[i++] = w; d[i++] = h; d[i++] = ox; d[i++] = oy; d[i++] = u[0]; d[i++] = u[1]; d[i++] = u[2]; d[i++] = u[3]; d[i++] = c.r; d[i++] = c.g; d[i++] = c.b; d[i++] = a; d[i] = rot;
  }
  end() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, this.n * N); this.ib.needsUpdate = true; } }
}
