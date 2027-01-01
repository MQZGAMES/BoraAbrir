import * as THREE from 'three';
import { fmt } from '../sim/game';
import type { Pad } from '../sim/sim';
import type { Icons } from './icons';
import type { Look } from './characters';

const W = 288, H = 372;
interface View { pad: Pad; mesh: THREE.Mesh; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; icon: HTMLCanvasElement | null; shown: number; afford: boolean; t: number; }
/** Construction marks on the floor: what it is, how much it costs and how much is already paid. */
export class Pads {
  group = new THREE.Group(); private v: View[] = [];
  constructor(private icons: Icons, private font: string, private accent: string, private look: (role: string) => Look, private w: () => number, private d: number) {}
  update(pads: Pad[], active: Pad | null, money: number, t: number, dt: number) {
    for (const v of [...this.v]) if (!pads.some(p => p.u.id === v.pad.u.id)) { this.group.remove(v.mesh); v.tex.dispose(); v.mesh.geometry.dispose(); (v.mesh.material as THREE.Material).dispose(); this.v.splice(this.v.indexOf(v), 1); }
    for (const p of pads) {
      let v = this.v.find(o => o.pad.u.id === p.u.id); if (!v) this.v.push(v = this.make(p)); v.pad = p; v.t += dt; const afford = money >= p.need - p.paid, k = p.paid / p.need;
      if (Math.abs(k - v.shown) > .004 || (k === 1) !== (v.shown === 1) || afford !== v.afford) { v.shown = k; v.afford = afford; this.paint(v); }
      const on = active?.u.id === p.u.id, pop = Math.min(1, v.t * 3), e = pop < 1 ? 1 - Math.pow(1 - pop, 3) * Math.cos(pop * 7) : 1, pulse = on ? 1.07 : afford ? 1 + Math.sin(t * 4.2) * .025 : 1; v.mesh.scale.setScalar(Math.max(.001, e * pulse)); v.mesh.position.set(Math.max(1.45, Math.min(this.w() - 1.5, p.x)), .03 + (on ? .01 : 0), Math.min(this.d - 1.5, p.z));
    }
  }
  private make(p: Pad): View {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 2.22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    mesh.rotation.y = Math.PI / 4; mesh.position.set(p.x, .03, p.z); mesh.renderOrder = 2; this.group.add(mesh); const icon = document.createElement('canvas'); icon.width = icon.height = 176; const q = icon.getContext('2d')!, u = p.u;
    if (u.add && u.add.model !== 'managerdesk') this.icons.draw(this.icons.variant(u.add.model), q, 0, 0, 176); else if (u.hire) this.icons.portrait(this.look(u.hire.role), q, 0, 0, 176); else { q.translate(88, 88); q.lineCap = q.lineJoin = 'round'; q.strokeStyle = this.accent; q.lineWidth = 17; for (let i = 0; i < 4; i++) { q.rotate(Math.PI / 2); q.beginPath(); q.moveTo(20, 20); q.lineTo(62, 62); q.moveTo(62, 28); q.lineTo(62, 62); q.lineTo(28, 62); q.stroke(); } }
    return { pad: p, mesh, ctx: c.getContext('2d')!, tex, icon, shown: -1, afford: false, t: 0 };
  }
  private paint(v: View) {
    const g = v.ctx, p = v.pad, k = Math.min(1, p.paid / p.need); g.clearRect(0, 0, W, H); const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    rr(6, 6, W - 12, H - 12, 40); g.fillStyle = v.afford ? 'rgba(255,255,255,.9)' : 'rgba(255,252,246,.72)'; g.fill(); g.save(); g.clip(); if (k > 0) { g.fillStyle = '#8fe38f'; g.globalAlpha = .9; g.fillRect(0, H - H * k, W, H * k); g.globalAlpha = 1; } g.restore();
    g.setLineDash([24, 15]); g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = v.afford ? '#37b352' : this.accent; rr(15, 15, W - 30, H - 30, 32); g.stroke(); g.setLineDash([]);
    if (v.icon) { g.globalAlpha = v.afford ? 1 : .92; g.drawImage(v.icon, W / 2 - 88, 84); g.globalAlpha = 1; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#4a2a3c'; let s = 46; const label = p.u.label; do g.font = `800 ${s -= 2}px ${this.font}`; while (g.measureText(label).width > W - 50 && s > 20); g.fillText(label, W / 2, 62);
    const cost = fmt(Math.ceil(p.need - p.paid)); rr(34, H - 102, W - 68, 68, 34); g.fillStyle = v.afford ? '#37b352' : '#5a4152'; g.fill(); s = 52; do g.font = `800 ${s -= 2}px ${this.font}`; while (g.measureText(cost).width > W - 150 && s > 20); const w = g.measureText(cost).width, x = W / 2 - w / 2 - 20; g.beginPath(); g.arc(x, H - 68, 20, 0, 7); g.fillStyle = '#ffc63a'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#d98a12'; g.stroke(); g.fillStyle = '#c87510'; const f = g.font; g.font = `800 27px ${this.font}`; g.fillText('$', x, H - 66); g.font = f; g.fillStyle = '#fff'; g.fillText(cost, W / 2 + 22, H - 65); v.tex.needsUpdate = true;
  }
}
