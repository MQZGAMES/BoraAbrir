import * as THREE from 'three';
import { model } from './models';
import { uber } from './material';
import { Crowd, type Look } from './characters';

/** Zoom, position and turn of a portrait. */
export interface Frame { s: number; y: number; x?: number; yaw?: number; }
/** Items that are clearer as what they become. */
const AS: Record<string, string> = { kit: 'beachset@0' };
/** Real pixels of a picture shown with this many CSS pixels: dense screens get dense pictures. */
const dots = (css: number) => Math.round(Math.max(16, css) * Math.min(3, Math.max(1, devicePixelRatio || 1)));
/** Renders 3D models into small transparent pictures: order bubbles and menus always match what is on the shelves. */
export class Icons {
  private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-.5, .5, .5, -.5, -20, 20); private urls = new Map<string, string>(); private mesh: THREE.Mesh; private spin = new THREE.Group();
  constructor(private r: THREE.WebGLRenderer, env: THREE.Texture) {
    this.scene.environment = env; this.scene.environmentIntensity = .6; const sun = new THREE.DirectionalLight(0xfff4e0, 2.6); sun.position.set(2, 6, 5); this.scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xffd9b8, 1.2)); this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), uber); this.spin.add(this.mesh); this.scene.add(this.spin);
  }
  set env(t: THREE.Texture) { this.scene.environment = t; }
  theme = { counter: '#e8483f', set: 'diner' }; private crowd: Crowd | null = null; private faces = new Map<string, string>();
  /** Station model in the colours of the current shop. */
  variant(m: string) { return m === 'counter3' || m === 'window3' ? `${m}@${this.theme.counter}` : m === 'table' || m === 'table4' ? `${m}@${this.theme.set}` : m; }
  /** Head and shoulders of a character, the whole body, or any other framing. */
  portrait(look: Look, ctx: CanvasRenderingContext2D, x: number, y: number, size: number, full: boolean | Frame = false) {
    const f: Frame = full === true ? { s: .5, y: -.45 } : full || { s: .84, y: -.86 };
    const k = this.crowd ??= new Crowd(2); k.begin(); k.draw({ ...look, size: 1 }, { x: 0, y: 0, z: 0, yaw: f.yaw ?? .5, scale: 1, squash: 0, anim: 'idle', phase: 0, t: .4, carry: 0, run: 0, blink: 0, mood: 1, lean: 0 }); k.end(); this.mesh.visible = false; this.scene.add(k.group); k.group.scale.setScalar(f.s); k.group.rotation.x = .22; k.group.position.set(f.x ?? 0, f.y, 0); this.shoot(ctx, x, y, size); this.scene.remove(k.group); this.mesh.visible = true;
  }
  private id(key: string, full: boolean | Frame, px: number) { return `${key}|${px}|${typeof full === 'object' ? 'f' : +full}`; }
  cached(key: string, full: boolean | Frame, css: number) { return this.faces.get(this.id(key, full, dots(css))); }
  face(key: string, look: Look, full: boolean | Frame = false, css = 64) { const size = dots(css); key = this.id(key, full, size); let u = this.faces.get(key); if (!u) { const c = document.createElement('canvas'); c.width = c.height = size; this.portrait(look, c.getContext('2d')!, 0, 0, size, full); this.faces.set(key, u = c.toDataURL()); } return u; }
  draw(id: string, ctx: CanvasRenderingContext2D, x: number, y: number, size: number, yaw = .62, pitch = .55) {
    const g = model(AS[id] ?? id), b = g.boundingBox!, s = b.getSize(new THREE.Vector3());
    this.mesh.geometry = g; this.mesh.position.copy(b.getCenter(new THREE.Vector3())).negate(); this.spin.rotation.set(pitch, yaw, 0, 'XYZ'); const w = s.x * Math.cos(yaw) + s.z * Math.sin(yaw), h = s.y * Math.cos(pitch) + (s.x * Math.sin(yaw) + s.z * Math.cos(yaw)) * Math.sin(pitch); this.spin.scale.setScalar(.93 / Math.max(w, h));
    this.shoot(ctx, x, y, size);
  }
  private shoot(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
    const r = this.r, dpr = r.getPixelRatio(), px = Math.min(Math.round(size * ctx.getTransform().a), r.domElement.width, r.domElement.height), css = px / dpr, old = r.shadowMap.enabled, oc = new THREE.Color(), oa = r.getClearAlpha(); r.getClearColor(oc); r.shadowMap.enabled = false; r.setClearColor(0, 0); r.setScissorTest(true); r.setScissor(0, 0, css, css); r.setViewport(0, 0, css, css); r.clear(); r.render(this.scene, this.cam);
    ctx.drawImage(r.domElement, 0, r.domElement.height - px, px, px, x, y, size, size); r.setScissorTest(false); const v = r.getSize(new THREE.Vector2()); r.setViewport(0, 0, v.x, v.y); r.shadowMap.enabled = old; r.setClearColor(oc, oa);
  }
  url(id: string, css = 56) {
    const size = dots(css), key = id + size; let u = this.urls.get(key); if (!u) { const c = document.createElement('canvas'); c.width = c.height = size; this.draw(id, c.getContext('2d')!, 0, 0, size); this.urls.set(key, u = c.toDataURL()); } return u;
  }
}
