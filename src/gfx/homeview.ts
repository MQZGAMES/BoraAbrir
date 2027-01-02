import { ITEM } from '../data/catalog';
import type { HomeEv, HomeSim } from '../sim/homesim';
import { Placed, pieceOf, turn } from '../sim/place';
import type { Build } from '../sim/build';
import { lookOf, type Look } from './characters';
import { Furniture, Ghost, drawOf, dress } from './furnish';
import { HomeShell } from './homeshell';
import type { Stage } from './stage';
import { World } from './world';

const PI = Math.PI, SKY = { city: ['#a9dcf6', '#c9b8a6'], green: ['#a5def6', '#8ecf6b'], sea: ['#9fe0f8', '#f0d9a8'] } as const;
/** A home while the player is in it. */
export class HomeView extends World {
  shell: HomeShell; private stuff = new Furniture(); private ghost = new Ghost(); private look: Look; private phase = 0; private squash = 0; private lean = 0; private y = 0; private first = true; /** build mode, while it is on */ build: Build | null = null; /** key of the selected piece */ mark = '';
  constructor(readonly sim: HomeSim, stage: Stage) {
    super(stage, 6); const site = sim.site, v = site.h.skin.view; this.look = lookOf(sim.g.s.look, false); stage.mood(SKY[v][0], SKY[v][1]); stage.view(.9); this.shell = new HomeShell(site.shell, k => site.finish(k)); this.group.add(this.shell.group, this.stuff.group, this.ghost.group); this.sync();
  }
  get me() { return this.build ? this.stage.focus : this.sim.player; }
  refreshPlayer() { this.look = lookOf(this.sim.g.s.look, false); this.squash = .25; }
  /** Draws the furniture again; only the areas that changed are rebuilt. */
  sync() {
    const s = this.sim.site, hide = this.build?.ghost?.from === 'move' ? this.build.ghost.p.k : '', up = new Set(hide ? s.riders(hide).map(q => q.u) : []), kept = s.items.filter(o => 'i:' + o.u !== hide && !up.has(o.u)), wall = kept.filter(o => ITEM.get(o.i)!.on === 'wall');
    const stand = (o: Placed) => ({ id: drawOf(o), x: o.x, y: s.rest(o), z: o.z, yaw: turn(o.r) }); this.stuff.set(kept.filter(o => ITEM.get(o.i)!.on !== 'wall').map(stand)); this.shell.hang(wall.map(o => ({ ...stand(o), r: o.r }))); this.stage.r.shadowMap.needsUpdate = true;
  }
  get site() { return this.sim.site; }
  repaint(key: string) { this.shell.restyle(key); this.stage.r.shadowMap.needsUpdate = true; }
  on(e: HomeEv) {
    const p = this.sim.player; if (e.e === 'layout') this.sync(); if (e.e === 'up') this.squash = .16; if (e.e === 'step' && this.sim.swim) for (let i = 0; i < 4; i++) this.part('dot', p.x, .05, p.z, { vx: (Math.random() - .5) * 1.6, vz: (Math.random() - .5) * 1.6, vy: 1.4, g: 6, d: .5, s0: .12, s1: .05, c: '#eafcff' });
    if (e.e === 'deed') { this.squash = .2; if (e.on !== undefined) { this.sync(); this.poof(e.x, e.z, e.use === 'parasol' ? 6 : 3); } if (e.use === 'pool') for (let i = 0; i < 22; i++) { const a = Math.random() * 7, v = .6 + Math.random() * 1.8; this.part('dot', e.x, .1, e.z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2 + Math.random() * 2, g: 9, d: .8, s0: .16, s1: .06, c: '#dff8ff' }); } else for (let i = 0; i < 5; i++) this.part('spark', e.x + (Math.random() - .5) * .6, e.y + .1, e.z + (Math.random() - .5) * .6, { vy: .9 + Math.random() * .5, d: .6, s0: .25, s1: .05, c: '#ffe27a' }); }
    if (e.e === 'done') for (let i = 0; i < (e.rest ? 9 : 3); i++) this.part(i % 3 ? 'heart' : 'spark', e.x + (Math.random() - .5) * .7, e.y + Math.random() * .3, e.z, { vy: .8 + Math.random() * .6, vx: (Math.random() - .5) * .6, d: 1 + Math.random() * .4, s0: .26, s1: .3, c: i % 3 ? '#ff7d9c' : '#ffd95a', over: true }); if (e.e === 'slept') this.celebrate(40);
  }
  /** A piece just set down. */
  drop(x: number, z: number) { this.poof(x, z, 8); this.stage.shake(.06); }
  update(dt: number) {
    const T = this.t += dt, s = this.sim, p = s.player, f = this.stage.focus, R = this.stage.dist * .62, near = (x: number, z: number) => Math.abs(x - f.x) + Math.abs(z - f.z) < R; this.begin();
    const c = this.build ? f : p; this.shell.update(T, dt, c.x, c.z, this.first); dress(this.flat, this.air, s.site.items, o => s.site.rest(o), T, (x, z) => near(x, z));
    const move = p.v > .5; if (move) { const was = Math.floor(this.phase / PI); this.phase += dt * (5.6 + Math.min(6, p.v) * 1.9); if (!s.swim && Math.floor(this.phase / PI) !== was) this.part('puff', p.x, .08, p.z, { vy: .3, d: .35, s0: .16, s1: .34, a: .4, drag: 2 }); } this.squash += (0 - this.squash) * Math.min(1, dt * 9); this.lean += ((move ? .07 : 0) - this.lean) * Math.min(1, dt * 8); this.y += (p.y - this.y) * Math.min(1, dt * 14); if (this.first) this.y = p.y;
    const pose = s.pose, lie = p.anim === 'sleep' || p.anim === 'lounge'; this.crowd.draw(this.look, { x: p.x, y: this.y + (s.swim ? Math.sin(T * 2.4) * .04 : 0), z: p.z, yaw: p.yaw, scale: 1, squash: this.squash, anim: pose || s.swim ? p.anim : move ? 'walk' : 'idle', phase: this.phase, t: T, carry: 0, run: move ? Math.min(1, p.v / 2.6 + .25) : 0, blink: p.anim === 'sleep' || T % 3.7 < .12 ? 1 : 0, mood: 1, lean: this.lean });
    if (s.swim) { for (let i = 0; i < 2; i++) { const k = (T * .6 + i / 2) % 1; this.flat.add('ring', p.x, -.1, p.z, .8 + k * 1.1, undefined, '#ffffff', .55 * (1 - k)); } } else if (!lie) { this.flat.add('blob', p.x, this.y + .03, p.z, .95 * this.look.size, undefined, '#ffffff', .7); if (!pose && !this.build) this.flat.add('ring', p.x, .036, p.z, 1.15, undefined, '#ffffff', .5); }
    if (p.anim === 'sleep') for (let i = 0; i < 3; i++) { const k = (T * .45 + i / 3) % 1; this.over.add('puff', p.x + .25 + k * .35, this.y + 1 + k * .9, p.z, .12 + k * .16, undefined, '#ffffff', .9 * (1 - k)); }
    const h = s.h; if (!this.build) { this.flat.add('glow', h.door, .03, h.D - .35, 1.7, undefined, '#ffe08a', .35 + Math.sin(T * 3) * .1); if (!s.pose && !s.swim) { const d = s.deeds()[0]; if (d) { this.over.add('dot', d.x, d.y + .3 + Math.sin(T * 4) * .05, d.z, .17, undefined, '#ffffff', .95); this.over.add('dot', d.x, d.y + .3 + Math.sin(T * 4) * .05, d.z, .1, undefined, '#3fae5f', 1); } } }
    const b = this.build, g = b?.ghost; this.ghost.show(g ? g.p : null, { id: g ? drawOf({ i: g.p.item!.id, c: g.p.c ?? 0, on: 1 }) : '', y: g ? s.site.rest({ i: g.p.item!.id, x: g.p.x, z: g.p.z, r: g.p.r, c: g.p.c ?? 0, u: -1 }) : 0, ok: !g?.why, snap: !!b?.snap, t: T });
    if (b && !g && this.mark) { const q = s.site.items.find(o => 'i:' + o.u === this.mark); if (q) { const m = pieceOf(q); this.flat.add('sq', m.x, .05, m.z, m.w + .3 + Math.sin(T * 5) * .05, m.d + .3 + Math.sin(T * 5) * .05, '#ffd14a', .6, turn(m.r)); } }
    this.step(dt); this.point(T); this.end(); this.first = false;
  }
  dispose() { this.shell.dispose(); this.stuff.dispose(); this.ghost.dispose(); super.dispose(); }
}
