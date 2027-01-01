import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const PITCH = 50 * Math.PI / 180, YAW = Math.PI / 4, FOV = 28;
const DIR = new THREE.Vector3(Math.cos(PITCH) * Math.sin(YAW), Math.sin(PITCH), Math.cos(PITCH) * Math.cos(YAW));
const V = new THREE.Vector3(), SUN = new THREE.Vector3(2.4, 11, 7.2);
export type Quality = 'auto' | 'high' | 'low';
/** Steps of the automatic quality: pixel ratio, shadow map size, frames between shadow updates. */
const LEVELS: [number, number, number][] = [[2, 2048, 1], [1.6, 2048, 1], [1.3, 1024, 1], [1, 1024, 2], [.8, 1024, 3]];

/** Renderer, camera and light. Keeps the frame rate by lowering the resolution when a device struggles. */
export class Stage {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(FOV, 1, 4, 140); env: THREE.Texture; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight;
  focus = new THREE.Vector3(6, 0, 6); zoom = 1; w = 1; h = 1; level = 0; fps = 60; lost = false; private mode: Quality = 'auto'; private acc = 0; private n = 0; private warm = 2.5; private frame = 0; private shakeT = 0; private aim: { x: number; z: number; t: number; zoom: number } | null = null; private zoomNow = 1;
  constructor(canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); const r = this.r;
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.04; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = true;
    const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); this.scene.environment = this.env; this.scene.environmentIntensity = .42;
    this.sun = new THREE.DirectionalLight(0xfff0d6, 2.5); this.sun.castShadow = true; const c = this.sun.shadow.camera; c.left = c.bottom = -15; c.right = c.top = 15; c.near = 1; c.far = 48; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .035; this.sun.shadow.radius = 2.6; this.sun.shadow.intensity = .78;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xd9a987, 1.05); this.scene.add(this.sun, this.sun.target, this.hemi);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; });
    this.applyLevel(); this.resize();
  }
  mood(sky: string, ground: string) { const s = new THREE.Color(sky); this.scene.background = s; this.scene.fog = new THREE.Fog(s, 52, 92); this.hemi.color.set('#ffffff').lerp(s, .3); this.hemi.groundColor.set(ground).lerp(new THREE.Color('#e0a888'), .7); this.sun.color.set('#fff1da').lerp(s, .08); }
  get quality() { return this.mode; }
  setQuality(q: Quality) { this.mode = q; this.level = q === 'low' ? 3 : 0; this.warm = 2; this.applyLevel(); this.resize(); }
  private applyLevel() { const [dpr, size] = LEVELS[this.level], s = this.sun.shadow; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, dpr)); if (s.mapSize.x !== size) { s.mapSize.set(size, size); s.map?.dispose(); s.map = null; } }
  resize() {
    this.w = Math.max(1, innerWidth); this.h = Math.max(1, innerHeight); this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix();
  }
  /** Distance that shows about ten tiles across in portrait and more on wide screens. */
  get dist() { const t = Math.tan(FOV * Math.PI / 360), a = this.w / this.h; return Math.max(Math.min(9.6, 9.6) / (2 * t * a), 14.5 / (2 * t)) * this.zoomNow; }
  zoomBy(k: number) { this.zoom = Math.max(.72, Math.min(1.5, this.zoom * k)); }
  /** Shows a place for a moment, then returns to the player. */
  look(x: number, z: number, secs = 1.6, zoom = 1) { this.aim = { x, z, t: secs, zoom }; }
  get looking() { return !!this.aim; }
  shake(t = .25) { this.shakeT = Math.max(this.shakeT, t); }
  snap(x: number, z: number) { this.focus.set(x, 0, z); this.aim = null; }
  follow(x: number, z: number, dt: number) {
    let tx = x - .25, tz = z - .25, k = 5.5, zoom = this.zoom; if (this.aim) { tx = this.aim.x; tz = this.aim.z; k = 4; zoom *= this.aim.zoom; if ((this.aim.t -= dt) <= 0) this.aim = null; }
    const e = 1 - Math.exp(-k * dt); this.focus.x += (tx - this.focus.x) * e; this.focus.z += (tz - this.focus.z) * e; this.zoomNow += (zoom - this.zoomNow) * (1 - Math.exp(-6 * dt)); this.place(dt);
  }
  private place(dt: number) {
    const f = this.focus, c = this.cam; c.position.copy(DIR).multiplyScalar(this.dist).add(f); c.lookAt(f); if (this.shakeT > 0) { this.shakeT -= dt; const a = this.shakeT * .5; c.position.x += Math.sin(this.shakeT * 90) * a; c.position.y += Math.cos(this.shakeT * 77) * a; }
    c.updateMatrixWorld(); c.updateProjectionMatrix();
    // Snap the shadow box to whole texels so edges do not shimmer while walking.
    const q = 30 / this.sun.shadow.mapSize.x * 2, sx = Math.round((f.x - 1) / q) * q, sz = Math.round((f.z - 1) / q) * q; this.sun.target.position.set(sx, 0, sz); this.sun.position.copy(SUN).multiplyScalar(1.7).add(this.sun.target.position); this.sun.target.updateMatrixWorld();
  }
  project(x: number, y: number, z: number): [number, number, boolean] { V.set(x, y, z).project(this.cam); const px = (V.x + 1) / 2 * this.w, py = (1 - V.y) / 2 * this.h; return [px, py, V.z < 1 && px > 24 && px < this.w - 24 && py > 90 && py < this.h - 110]; }
  render(dt: number) {
    if (this.lost) return; this.frame++; const every = LEVELS[this.level][2]; if (this.frame % every === 0) this.r.shadowMap.needsUpdate = true; this.r.render(this.scene, this.cam);
    if (this.warm > 0) { this.warm -= dt; return; } if (dt > .2) return; this.acc += dt; this.n++; if (this.acc < 1.6) return; const ms = this.acc / this.n * 1000; this.fps = Math.round(1000 / ms); this.acc = this.n = 0;
    if (this.mode === 'auto' && ms > 21 && this.level < LEVELS.length - 1) { this.level++; this.warm = 1; this.applyLevel(); this.resize(); }
  }
}
