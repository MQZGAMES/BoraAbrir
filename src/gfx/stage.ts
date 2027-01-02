import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Tuner } from './tuner';

const PITCH = 50 * Math.PI / 180, YAW = Math.PI / 4, FOV = 28;
const DIR = new THREE.Vector3(Math.cos(PITCH) * Math.sin(YAW), Math.sin(PITCH), Math.cos(PITCH) * Math.cos(YAW));
const V = new THREE.Vector3(), SUN = new THREE.Vector3(2.4, 11, 7.2);
export type Quality = 'auto' | 'high' | 'low';
/** Painted textures pick a slightly finer level than usual: lettering and floor joints stay crisp on dense screens. */
THREE.ShaderChunk.map_fragment = THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -.5 )');

/** Renderer, camera and light. Keeps the frame rate by lowering the quality while a device struggles. */
export class Stage {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(FOV, 1, 4, 140); env: THREE.Texture; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight;
  focus = new THREE.Vector3(6, 0, 6); zoom = 1; w = 1; h = 1; lost = false; private tuner = new Tuner(() => devicePixelRatio); private mode: Quality = 'auto'; private frame = 0; private shakeT = 0; private aim: { x: number; z: number; t: number; zoom: number } | null = null; private zoomNow = 1; private base = 1; /** front camera of the clothing shop: aim, distance that fits the character and how many pixels the picture moves to leave room for the menu */ studio: { x: number; y: number; z: number; tall: number; right: number; bottom: number } | null = null;
  constructor(canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); const r = this.r;
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.04; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = true;
    this.env = this.bake(); this.scene.environmentIntensity = .42;
    this.sun = new THREE.DirectionalLight(0xfff0d6, 2.5); this.sun.castShadow = true; const c = this.sun.shadow.camera; c.left = c.bottom = -15; c.right = c.top = 15; c.near = 1; c.far = 48; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .035; this.sun.shadow.radius = 2.6; this.sun.shadow.intensity = .78;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xd9a987, 1.05); this.scene.add(this.sun, this.sun.target, this.hemi);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.env = this.bake(); this.onEnv?.(this.env); });
    this.applyLevel(); this.resize();
  }
  /** Ambient light lives only in the graphics card, so it is made again when the system takes the card away (app in background). */
  private bake() { const pm = new THREE.PMREMGenerator(this.r), t = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); this.scene.environment = t; this.r.shadowMap.needsUpdate = true; return t; }
  onEnv: ((t: THREE.Texture) => void) | null = null;
  mood(sky: string, ground: string) { const s = new THREE.Color(sky); this.scene.background = s; this.scene.fog = new THREE.Fog(s, 52, 92); this.hemi.color.set('#ffffff').lerp(s, .3); this.hemi.groundColor.set(ground).lerp(new THREE.Color('#e0a888'), .7); this.sun.color.set('#fff1da').lerp(s, .08); }
  /** How much of the world fits on screen: 1 inside a shop, more in the streets. */
  view(base: number) { this.base = base; const c = this.sun.shadow.camera, r = 15 * Math.pow(base, 1.15); c.left = c.bottom = -r; c.right = c.top = r; c.far = 30 + r * 1.5; c.updateProjectionMatrix(); this.studio = null; this.tuner.rest(); this.cam.clearViewOffset(); this.pan = null; this.cover = { right: 0, bottom: 0 }; this.shift.x = this.shift.y = 0; this.zoomNow = this.zoom; this.r.shadowMap.needsUpdate = true; }
  get quality() { return this.mode; }
  get level() { return this.tuner.level; } get fps() { return Math.round(1000 / this.tuner.ms); }
  setQuality(q: Quality) { this.mode = q; this.tuner.reset(q === 'low' ? 5 : q === 'high' ? 0 : 1); this.stale = true; }
  /** Changing the resolution erases the canvas, so it only happens right before a frame is drawn: never between drawing and showing it. */
  private stale = false;
  private applyLevel() { const [dpr, size] = this.tuner.at(this.level), s = this.sun.shadow; this.dpr = dpr; if (s.mapSize.x !== size) { s.mapSize.set(size, size); s.map?.dispose(); s.map = null; } this.r.shadowMap.needsUpdate = true; } private dpr = 1;
  resize() {
    this.dpr = this.tuner.at(this.level)[0]; this.w = Math.max(1, innerWidth); this.h = Math.max(1, innerHeight); const r = this.r, c = r.domElement; if (r.getPixelRatio() !== this.dpr) r.setPixelRatio(this.dpr); if (c.width !== Math.floor(this.w * this.dpr) || c.height !== Math.floor(this.h * this.dpr)) r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix();
  }
  /** Distance that shows about ten tiles across in portrait and more on wide screens. */
  get dist() { const t = Math.tan(FOV * Math.PI / 360), a = this.w / this.h; return Math.max(Math.min(9.6, 9.6) / (2 * t * a), 14.5 / (2 * t)) * this.zoomNow * this.base; }
  zoomBy(k: number) { this.zoom = Math.max(.72, Math.min(1.5, this.zoom * k)); }
  /** Build mode: the camera stays with this spot instead of the player. */
  pan: { x: number; z: number } | null = null; /** pixels hidden under a menu, so the middle of the picture is the middle of what can be seen */ cover = { right: 0, bottom: 0 }; private shift = { x: 0, y: 0 };
  /** Point of the world at a height, under a point of the screen. */
  under(px: number, py: number, y = 0): [number, number] { const o = this.cam.position; V.set(px / this.w * 2 - 1, 1 - py / this.h * 2, .5).unproject(this.cam).sub(o); const k = (y - o.y) / V.y; return [o.x + V.x * k, o.z + V.z * k]; }
  /** The floor follows the finger. */
  slide(dx: number, dy: number) { const p = this.pan; if (!p) return; const x = this.w / 2, y = this.h / 2, a = this.under(x, y), b = this.under(x - dx, y - dy); p.x += b[0] - a[0]; p.z += b[1] - a[1]; }
  /** Shows a place for a moment, then returns to the player. */
  look(x: number, z: number, secs = 1.6, zoom = 1) { this.aim = { x, z, t: secs, zoom }; }
  get looking() { return !!this.aim; }
  shake(t = .25) { this.shakeT = Math.max(this.shakeT, t); }
  snap(x: number, z: number) { this.focus.set(x, 0, z); this.aim = null; }
  follow(x: number, z: number, dt: number) {
    let tx = x - .25, tz = z - .25, k = 5.5, zoom = this.zoom; if (this.pan) { tx = this.pan.x; tz = this.pan.z; k = 20; } else if (this.aim) { tx = this.aim.x; tz = this.aim.z; k = 4; zoom *= this.aim.zoom; if ((this.aim.t -= dt) <= 0) this.aim = null; }
    const e = 1 - Math.exp(-k * dt); this.focus.x += (tx - this.focus.x) * e; this.focus.z += (tz - this.focus.z) * e; this.zoomNow += (zoom - this.zoomNow) * (1 - Math.exp(-6 * dt)); this.place(dt);
  }
  private place(dt: number) {
    const f = this.focus, c = this.cam, u = this.studio, near = u ? 1 : 4; if (c.near !== near) { c.near = near; c.updateProjectionMatrix(); } if (u) { const w = this.w - u.right, h = this.h - u.bottom, t = Math.tan(FOV * Math.PI / 360), d = Math.max(u.tall / (2 * t) * this.h / h, u.tall * .98 / (2 * t) * this.h / w); c.setViewOffset(this.w, this.h, u.right / 2, u.bottom / 2, this.w, this.h); c.position.set(u.x, u.y + d * .13, u.z + d); c.lookAt(u.x, u.y, u.z); } else { c.position.copy(DIR).multiplyScalar(this.dist).add(f); const s = this.shift, e = 1 - Math.exp(-9 * dt), q = this.cover; s.x += (q.right / 2 - s.x) * e; s.y += (q.bottom / 2 - s.y) * e; if (Math.abs(s.x) + Math.abs(s.y) > .5) c.setViewOffset(this.w, this.h, s.x, s.y, this.w, this.h); else if (c.view?.enabled) { s.x = s.y = 0; c.clearViewOffset(); } } if (!u) c.lookAt(f); const fog = this.scene.fog as THREE.Fog | null; if (fog) { const d = u ? 20 : this.dist; fog.near = d + 12; fog.far = d + 52; } if (this.shakeT > 0) { this.shakeT -= dt; const a = this.shakeT * .5; c.position.x += Math.sin(this.shakeT * 90) * a; c.position.y += Math.cos(this.shakeT * 77) * a; }
    c.updateMatrixWorld(); c.updateProjectionMatrix();
    // Snap the shadow box to whole texels so edges do not shimmer while walking.
    const q = this.sun.shadow.camera.right * 4 / this.sun.shadow.mapSize.x, sx = Math.round((f.x - 1) / q) * q, sz = Math.round((f.z - 1) / q) * q; this.sun.target.position.set(sx, 0, sz); this.sun.position.copy(SUN).multiplyScalar(1.7).add(this.sun.target.position); this.sun.target.updateMatrixWorld();
  }
  project(x: number, y: number, z: number): [number, number, boolean] { V.set(x, y, z).project(this.cam); const px = (V.x + 1) / 2 * this.w, py = (1 - V.y) / 2 * this.h; return [px, py, V.z < 1 && px > 24 && px < this.w - 24 && py > 90 && py < this.h - 110]; }
  render(dt: number) {
    if (this.lost) return; if (this.stale) { this.stale = false; this.applyLevel(); this.resize(); } this.frame++; if (this.frame % this.tuner.at(this.level)[2] === 0) this.r.shadowMap.needsUpdate = true; this.r.render(this.scene, this.cam);
    if (this.mode === 'auto' && this.tuner.frame(dt)) this.stale = true;
  }
}
