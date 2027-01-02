import type { Build } from '../src/sim/build';
import type { ShopSite } from '../src/sim/shopsite';
import type { Agent, Sim } from '../src/sim/sim';
import { rng } from './bot';

/** Rearranges a whole shop at random, only with moves that build mode accepts. */
export function shuffle(sim: Sim, site: ShopSite, b: Build, seed: number, furniture = 6) {
  const r = rng(seed); let moved = 0; for (let round = 0; round < 2; round++) for (const s of [...sim.stations].sort(() => r() - .5)) { if (s.def.vehicle || !b.pick('s:' + s.id)) continue; for (let t = 0; t < 14; t++) { if (r() < .5) b.turn(); b.moveTo(1 + r() * (sim.W - 2), .8 + r() * (sim.D - 2)); if (b.changed && !b.ghost!.why) break; } if (!b.changed || b.ghost!.why) b.cancel(); else if (b.confirm()) moved++; else b.cancel(); }
  const I = ['ficus', 'bookshelf', 'booth', 'partplant', 'aquarium', 'column', 'armchair', 'planterbox']; for (let i = 0; i < furniture; i++) { b.take(I[Math.floor(r() * I.length)], 0, 1 + r() * (sim.W - 2), 1 + r() * (sim.D - 2)); if (!b.confirm()) b.cancel(); } b.end(); return moved;
}
/** Watches people for the bugs that matter: going round in circles, not getting anywhere, standing on each other. */
export class Watch {
  orbit: string[] = []; stuck: string[] = []; close = 0; total = 0; private m = new Map<number, { x: number; z: number; t: number; yaw: number; sum: number; len: number; still: number; sx: number; sz: number; leg: string }>();
  constructor(private sim: Sim) {}
  private tag(a: Agent) { return `${a.role ?? a.kind}/${a.st}/${a.job ? a.job.item + '>' + a.job.dst.id : ''}@${a.x.toFixed(1)},${a.z.toFixed(1)} t${this.sim.t.toFixed(0)}`; }
  step(dt: number) {
    for (const a of this.sim.agents) {
      if (a.kind === 'player' || a.kind === 'car' || a.kind === 'moto') continue; let w = this.m.get(a.id); if (!w) this.m.set(a.id, w = { x: a.x, z: a.z, t: 0, yaw: a.yaw, sum: 0, len: 0, still: 0, sx: a.x, sz: a.z, leg: '' }); let d = a.yaw - w.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); w.yaw = a.yaw; /* turning round between two errands is not circling */ const leg = a.st + a.q?.id + a.job?.phase + a.job?.src?.id + a.job?.dst.id + a.carry.length; if (leg !== w.leg) { w.leg = leg; w.sum = 0; } else w.sum += d; w.t += dt;
      if (w.t > 3) { if (Math.abs(w.sum) > 6.6 && Math.hypot(a.x - w.x, a.z - w.z) < .8 && a.v > 0) this.orbit.push(this.tag(a)); w.t = 0; w.sum = 0; w.x = a.x; w.z = a.z; }
      if (Math.hypot(a.x - w.sx, a.z - w.sz) > .25 || a.v === 0) { w.still = 0; w.sx = a.x; w.sz = a.z; } else if ((w.still += dt) > 4) { this.stuck.push(this.tag(a)); w.still = -20; }
    }
    const S = this.sim.agents.filter(a => a.kind === 'staff' && a.v === 0); for (const m of S) if (m.role === 'manager') for (const c of S) if (c.at) { this.total++; if (Math.hypot(m.x - c.x, m.z - c.z) < .55) this.close++; }
  }
}
