import { ITEM, Use } from '../data/catalog';
import { roomAt } from '../data/homes';
import { ACTS, Act, isSwitch } from './act';
import type { Game } from './game';
import { HomeSite } from './homesite';
import { Placed, Rect, body, gap, out, pieceOf, push, turn } from './place';
import type { Anim } from './sim';

/** Something the player can do right now. */
export interface Deed { k: string; use: Use | 'pool' | 'up'; label: string; icon: string; x: number; z: number; y: number; on?: boolean; }
export type HomeEv = { e: 'deed'; use: Use | 'pool'; act: Act; x: number; y: number; z: number; on?: boolean } | { e: 'done'; use: Use | 'pool'; say: string; x: number; y: number; z: number; rest: number } | { e: 'pc' } | { e: 'slept'; zest: number } | { e: 'layout' } | { e: 'exit' } | { e: 'step' } | { e: 'up' };
interface Pose { k: string; use: Use | 'pool'; act: Act; t: number; done: boolean; back: [number, number]; x: number; z: number; y: number; yaw: number; }

/** Life at home: walking around and using what is there. Headless like the other simulations. */
export class HomeSim {
  input = { x: 0, z: 0 }; t = 0; ev: HomeEv[] = []; player: { x: number; z: number; y: number; yaw: number; v: number; anim: Anim }; readonly site: HomeSite; pose: Pose | null = null; /** in the pool */ swim: Rect | null = null; private solids: Rect[] = []; private armed = false; private steps = 0; /** last time of each pleasant moment */ private fun = new Map<string, number>(); /** only looking around: a home for sale */ readonly visit: boolean;
  constructor(readonly g: Game, readonly id: string, at?: [number, number]) {
    this.visit = !g.hasHome(id); this.site = new HomeSite(g, id); this.site.changed = () => this.refresh(); const h = this.site.h, [x, z] = at ?? [h.door, h.D - 1.15]; this.player = { x, z, y: 0, yaw: Math.PI, v: 0, anim: 'idle' }; this.solids = this.site.others('').map(body); if (!this.site.open(x, z)) [this.player.x, this.player.z] = this.site.spot(x, z);
  }
  get h() { return this.site.h; } get room() { return roomAt(this.h, this.player.x, this.player.z); }
  private refresh() { this.solids = this.site.others('').map(body); if (this.pose && this.pose.k !== 'pool' && !this.site.piece(this.pose.k)) this.rise(); if (!this.pose && !this.swim && !this.site.open(this.player.x, this.player.z)) { const s = this.site.spot(this.player.x, this.player.z); if (Math.hypot(s[0] - this.player.x, s[1] - this.player.z) > .4) [this.player.x, this.player.z] = s; } this.ev.push({ e: 'layout' }); }
  update(dt: number) {
    this.t += dt; const p = this.player, m = Math.min(1, Math.hypot(this.input.x, this.input.z));
    if (this.pose) { const q = this.pose; q.t += dt; p.v = 0; if (q.act.dur && q.t >= q.act.dur && !q.done) { q.done = true; this.finish(q); if (q.use !== 'sleep') this.rise(); } else if (!q.act.dur && !q.done && q.act.rest && q.t > 5) { q.done = true; this.finish(q); } if (m > .25 && q.t > .35 && this.pose) this.rise(); }
    else this.walk(dt, m);
    this.g.background(dt); this.g.s.played += dt;
  }
  private walk(dt: number, m: number) {
    const p = this.player, R = this.swim ? .1 : .3, top = this.swim ? 2.1 : 4.6; if (m > .05) { const n = Math.hypot(this.input.x, this.input.z), s = top * Math.max(.4, m); p.x += this.input.x / n * s * dt; p.z += this.input.z / n * s * dt; p.v += (s - p.v) * Math.min(1, dt * 12); let d = Math.atan2(this.input.x, this.input.z) - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * Math.min(1, dt * 13); if ((this.steps += s * dt) > .85) { this.steps = 0; this.ev.push({ e: 'step' }); } } else p.v *= Math.max(0, 1 - dt * 14);
    if (this.swim) { const q = this.swim, e = .45; p.x = Math.max(q.x - q.w / 2 + e, Math.min(q.x + q.w / 2 - e, p.x)); p.z = Math.max(q.z - q.d / 2 + e, Math.min(q.z + q.d / 2 - e, p.z)); p.y = -.62; p.anim = 'swim'; return; }
    p.anim = 'idle'; p.y = 0; for (let k = 0; k < 3; k++) { let hit = false; for (const q of this.solids) if (Math.abs(q.x - p.x) + Math.abs(q.z - p.z) < 5) hit = push(q, p, R) || hit; for (const q of this.site.pools) hit = push(q, p, R) || hit; for (const q of this.site.shell.blocks) hit = push(q, p, R) || hit; if (!hit) break; }
    const h = this.h; p.x = Math.max(R, Math.min(h.W - R, p.x)); p.z = Math.max(R, p.z); const door = Math.abs(p.x - h.door) < .8; if (!door) p.z = Math.min(h.D - R, p.z); if (p.z < h.D - 1) this.armed = true; if (p.z > h.D - .12) { p.z = h.D - .12; if (this.armed) { this.armed = false; this.ev.push({ e: 'exit' }); } }
  }
  /** What is at hand, best first. */
  deeds(): Deed[] {
    const L: (Deed & { d: number })[] = [], p = this.player, items = this.site.items; if (this.swim) return [{ k: 'pool', use: 'up', label: 'Sair da piscina', icon: 'up', x: p.x, z: p.z, y: 1 }];
    if (this.pose) { if (this.pose.act.dur) return []; const q = this.pose, room = roomAt(this.h, q.x, q.z)?.id; for (const o of items) { const t = ITEM.get(o.i)!; if ((t.use === 'tv' || t.use === 'parasol' || t.use === 'music' || t.use === 'lamp' || t.use === 'fire') && roomAt(this.h, o.x, o.z)?.id === room) { const d = Math.hypot(o.x - q.x, o.z - q.z) + (t.use === 'lamp' ? 9 : 0); if (d < (t.use === 'tv' ? 9 : 4) || t.use === 'lamp' && q.use === 'sleep' && d < 14) L.push({ ...this.deed(o), d }); } } L.sort((a, b) => a.d - b.d); return [{ k: q.k, use: 'up', label: 'Levantar', icon: 'up', x: q.x, z: q.z, y: 1.2 }, ...L.slice(0, 1)]; }
    for (const q of this.site.pools) { const d = gap(q, p.x, p.z); if (d < .8) L.push({ k: 'pool', use: 'pool', label: ACTS.pool.label, icon: ACTS.pool.icon, x: Math.max(q.x - q.w / 2 + .7, Math.min(q.x + q.w / 2 - .7, p.x)), z: Math.max(q.z - q.d / 2 + .7, Math.min(q.z + q.d / 2 - .7, p.z)), y: .5, d: d + .3 }); }
    for (const o of items) { const t = ITEM.get(o.i)!; if (!t.use) continue; const q = pieceOf(o), d = gap(body(q), p.x, p.z), far = t.on === 'wall' ? 1.15 : t.on === 'top' ? 1.05 : t.on === 'ceil' ? 1.2 : .85; if (d > far || roomAt(this.h, o.x, o.z)?.id !== roomAt(this.h, p.x, p.z)?.id) continue; const a = Math.atan2(o.x - p.x, o.z - p.z) - p.yaw, face = (1 - Math.cos(a)) * .22; L.push({ ...this.deed(o), d: d + face + (t.use === 'lamp' ? .45 : t.on === 'top' ? .12 : 0) }); }
    L.sort((a, b) => a.d - b.d); const first = L[0]; if (!first) return []; const top = L.filter((o, i) => L.findIndex(q => q.use === o.use) === i && (o === first || o.k !== first.k)); return top.slice(0, 3);
  }
  private deed(o: Placed): Deed { const t = ITEM.get(o.i)!, a = ACTS[t.use!], q = pieceOf(o); return { k: q.k, use: t.use!, label: o.on && a.off ? a.off : a.label, icon: a.icon, x: o.x, z: o.z, y: Math.min(2.1, this.site.rest(o) + t.h), on: !!o.on }; }
  act(d: Deed) {
    if (d.use === 'up') return this.rise(); const p = this.player, act = ACTS[d.use];
    if (d.use === 'pool') { this.swim = this.site.pools.find(q => gap(q, d.x, d.z) <= 0) ?? null; if (this.swim) { p.x = d.x; p.z = d.z; p.y = -.62; this.say(d, act); this.pleasure('pool', act); } return; }
    const o = this.site.items.find(o => 'i:' + o.u === d.k); if (!o) return; const t = ITEM.get(o.i)!; if (isSwitch(t.use)) { if (o.on) delete o.on; else o.on = 1; this.g.dirty = true; this.say(d, act, !!o.on); if (o.on && t.use !== 'lamp') this.pleasure(t.use!, act); return; }
    const at = t.at ?? [], best = at.map(s => ({ s, q: out(o, s[0], s[1]) })).sort((a, b) => Math.hypot(a.q[0] - p.x, a.q[1] - p.z) - Math.hypot(b.q[0] - p.x, b.q[1] - p.z))[0]; const back: [number, number] = [p.x, p.z]; let [x, z] = best?.q ?? [p.x, p.z], yaw = best ? turn(o.r) + best.s[2] : Math.atan2(o.x - p.x, o.z - p.z); const y = best?.s[3] ?? 0; if (best && !this.sits(d.use) && !this.site.open(x, z)) { [x, z] = back; yaw = Math.atan2(o.x - p.x, o.z - p.z); }
    this.pose = { k: d.k, use: d.use, act, t: 0, done: false, back, x, z, y, yaw }; Object.assign(p, { x, z, y, yaw, v: 0, anim: act.anim }); this.say(d, act); if (d.use === 'pc') this.ev.push({ e: 'pc' });
    if (d.use === 'sleep') { const n = this.visit ? 0 : this.g.sleep(this.id); this.pose.done = true; if (n) this.ev.push({ e: 'slept', zest: n }); }
  }
  private sits(u: string) { return ['sit', 'sleep', 'lounge', 'pc', 'swim', 'bath', 'yoga', 'piano', 'gym'].includes(u); }
  private say(d: Deed, act: Act, on?: boolean) { this.ev.push({ e: 'deed', use: d.use as Use, act, x: d.x, y: d.y, z: d.z, on }); }
  private finish(q: Pose) { const rest = q.act.rest && !this.visit ? this.once(q.use) : 0, p = this.player; this.ev.push({ e: 'done', use: q.use, say: q.act.say ?? 'Que descanso', x: p.x, y: q.y + 1.7, z: p.z, rest }); }
  private pleasure(use: string, act: Act) { const p = this.player; if (!act.rest || this.visit) return; const rest = this.once(use); if (rest) this.ev.push({ e: 'done', use: use as Use, say: act.say ?? 'Que delícia', x: p.x, y: 1.8, z: p.z, rest }); }
  /** The same moment only counts again after a while. */
  private once(use: string) { const was = this.fun.get(use); if (was !== undefined && this.t - was < 600) return 0; this.fun.set(use, this.t); return this.g.relax(); }
  rise() { const p = this.player, q = this.pose; if (this.swim) { const w = this.swim; this.swim = null; const s = this.site.spot(p.x + Math.sign(p.x - w.x) * .4, p.z + .6); [p.x, p.z] = s; } else if (q) { this.pose = null; const ok = this.site.open(...q.back); [p.x, p.z] = ok ? q.back : this.site.spot(q.x, q.z); } p.y = 0; p.anim = 'idle'; this.ev.push({ e: 'up' }); }
}
