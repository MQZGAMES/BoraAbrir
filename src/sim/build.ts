import { ITEM } from '../data/catalog';
import { floorOf, paintOf } from '../data/finish';
import { Piece, Site, Surface, body, half, into, out, pieceOf } from './place';
import { ShopSite } from './shopsite';

export type From = 'new' | 'move' | 'store' | 'copy';
/** What the player holds while deciding. Nothing changes in the place until it is confirmed. */
export interface Ghost { p: Piece; from: From; /** reason it cannot stand there */ why: string; /** to pay on confirmation; 0 for what is already owned */ price: number; /** station a copy is made of */ of?: string; /** where it stood */ was?: Piece; }
interface Step { state: string; inv: string; money: number; stat?: 'furniture' | 'moved'; }
const GRID = .25, FREE = .05, round = (n: number, k: number) => Math.round(n / k) * k;

/** Build mode without any drawing: what is held, whether it fits, confirm, cancel, undo. Works for any site. */
export class Build {
  ghost: Ghost | null = null; /** positions stick to a grid */ snap = true; past: Step[] = [];
  constructor(readonly site: Site) {}
  private get g() { return this.site.g; }

  /* ── holding something ── */
  /** A catalogue item, from storage when there is one and paid otherwise. */
  take(item: string, c: number, x: number, z: number) { const t = ITEM.get(item)!; return this.hold({ ...pieceOf({ u: 0, i: item, x, z, r: 0, c }), k: 'i:' }, 'new', this.g.stored(item, c) ? 0 : t.price); }
  /** A station or piece of decoration of the shop that was put away. */
  fetch(k: string, x: number, z: number) { const p = this.site instanceof ShopSite ? this.site.storage().find(p => p.k === k) : undefined; return !!p && this.hold({ ...p, x, z }, 'store', 0); }
  copy(of: string, x: number, z: number) { const e = this.site instanceof ShopSite ? this.site.copies.find(e => e.of === of) : undefined; return !!e && this.hold({ ...e.piece, x, z }, 'copy', e.price, of); }
  private hold(p: Piece, from: From, price: number, of?: string) { const at = this.site.find(p) ?? p; this.ghost = { p: { ...at }, from, price, of, why: '' }; this.test(); return true; }
  /** Starts moving something that is already there. */
  pick(k: string) { const p = this.site.piece(k); if (!p) return false; this.ghost = { p: { ...p }, from: 'move', price: 0, why: '', was: p }; return true; }
  get changed() { const g = this.ghost, w = g?.was; return !!g && (!w || w.x !== g.p.x || w.z !== g.p.z || w.r !== g.p.r || w.c !== g.p.c); }
  private test() { const g = this.ghost!; g.why = g.from === 'move' && !this.changed ? '' : this.site.check(g.p); }
  /** Follows the finger: sticks to the grid, to walls and to the top of tables. */
  moveTo(x: number, z: number) {
    const g = this.ghost; if (!g || g.p.fixed) return; const p = g.p, k = this.snap ? GRID : FREE, { x: ox, z: oz, r: or } = p;
    if (p.spot === 'wall') { const q = this.site.hang(x, z, p.w); if (!q) return; const along = q.r % 4 === 0; p.r = q.r; p.x = along ? round(q.x, k) : q.x; p.z = along ? q.z : round(q.z, k); }
    else { const [hw, hd] = half(body(p)); p.x = Math.max(hw, Math.min(this.site.W - hw, round(x, k))); p.z = Math.max(hd, Math.min(this.site.D + 1 - hd, round(z, k))); if (this.snap && p.spot === 'floor' && !p.station) this.cling(p, hw, hd); if (p.spot === 'top') { const t = this.site.under(p); if (t) { const [u, v] = into(t, p.x, p.z), m = Math.max(0, t.w / 2 - p.w / 2), n = Math.max(0, t.d / 2 - p.d / 2), [X, Z] = out(t, Math.max(-m, Math.min(m, u)), Math.max(-n, Math.min(n, v))); p.x = X; p.z = Z; } } }
    if (ox !== p.x || oz !== p.z || or !== p.r) this.test();
  }
  /** Close to a wall, furniture leans on it. */
  private cling(p: Piece, hw: number, hd: number) { for (const q of this.site.walls()) { if (q.r === 0 && p.x > q.x - .1 && p.x < q.x + q.len + .1 && p.z - hd - q.z < .2 && p.z - hd - q.z > -.35) p.z = q.z + hd + .03; if (q.r === 2 && p.z > q.z - .1 && p.z < q.z + q.len + .1 && p.x - hw - q.x < .2 && p.x - hw - q.x > -.35) p.x = q.x + hw + .03; } }
  turn(dir = 1) { const g = this.ghost; if (!g || g.p.spot === 'wall' || g.p.fixed) return; const k = g.p.square ? 2 : 1; g.p.r = (g.p.r + dir * k + 8) % 8; this.moveTo(g.p.x, g.p.z); this.test(); }
  tint(c: number) { const g = this.ghost; if (!g) return; g.p.c = c; if (g.from === 'new') g.price = this.g.stored(g.p.item!.id, c) ? 0 : g.p.item!.price; }
  cancel() { this.ghost = null; }

  /* ── changing the place ── */
  /** Runs a change that can be undone. */
  private step(f: () => boolean, stat?: Step['stat']) { const s: Step = { state: this.site.state(), inv: JSON.stringify(this.g.s.inv), money: this.g.s.money, stat }; if (!f()) return false; s.money -= this.g.s.money; this.past.push(s); if (this.past.length > 60) this.count(this.past.shift()!); this.g.dirty = true; this.site.sync(); return true; }
  private count(s: Step) { if (s.stat) this.g.stat(s.stat); }
  /** Puts down what is held. Returns its key, or '' when it cannot be done. */
  confirm(): string {
    const g = this.ghost; if (!g) return ''; if (!this.changed) { this.ghost = null; return g.p.k; } this.test(); if (g.why) return ''; if (g.price > this.g.s.money) { g.why = 'Falta dinheiro'; return ''; } let key = g.p.k; const { p, was } = g, S = this.site;
    const ok = this.step(() => {
      if (g.from === 'new') { const i = p.item!.id, c = p.c ?? 0; if (this.g.stored(i, c)) this.g.store(i, c, -1); else if (!this.g.pay(p.item!.price, S.cash, S.ref)) return false; key = S.add(i, p); return true; }
      if (g.from === 'copy') { if (!this.g.pay(g.price, 'equip', S.ref)) return false; key = (S as ShopSite).copy(g.of!, p); return true; }
      const load = was ? S.riders(p.k).map(q => [q, ...into(was, q.x, q.z)] as const) : []; S.put(p); for (const [q, u, v] of load) { [q.x, q.z] = out(p, u, v); q.r = (q.r + p.r - was!.r + 8) % 8; } return true;
    }, g.from === 'new' && g.price ? 'furniture' : g.from === 'move' ? 'moved' : undefined);
    if (ok) this.ghost = null; return ok ? key : '';
  }
  /** Small things on top of a piece that goes away are stored with it. */
  private clear(k: string) { for (const q of this.site.riders(k)) this.site.stow('i:' + q.u); }
  store(k: string) { const ok = !this.site.keeps(k) && this.step(() => { this.clear(k); return this.site.stow(k); }); if (ok) this.ghost = null; return ok; }
  sell(k: string) { let n = 0; if (this.step(() => { if (!this.site.worth(k)) return false; this.clear(k); n = this.site.sell(k); return n > 0; })) this.ghost = null; return n; }
  /** New floor or colour. Going back to the original is free. */
  finish(s: Surface, id: string) { const price = this.cost(s, id); return (this.site.style[s.key] ?? s.base) !== id && this.step(() => { if (price && !this.g.pay(price, this.site.cash, this.site.ref)) return false; if (id === s.base) delete this.site.style[s.key]; else this.site.style[s.key] = id; return true; }); }
  cost(s: Surface, id: string) { return id === s.base || !id ? 0 : Math.round(s.m2 * (s.wall ? paintOf(id, 'cream') : floorOf(id, 'oak')).m2); }
  /** Plain choices, such as the accent colour. */
  choose(key: string, v: string) { return this.step(() => { if (v) this.site.style[key] = v; else delete this.site.style[key]; return true; }); }
  undo() { const s = this.past[this.past.length - 1]; this.ghost = null; if (!s || this.g.s.money + s.money < -1e-6) return false; this.past.pop(); this.site.load(s.state); this.g.s.inv = JSON.parse(s.inv); if (s.money) { this.g.s.money = Math.max(0, this.g.s.money + s.money); this.g.note(this.site.cash, s.money, this.site.ref); } this.g.dirty = true; this.site.sync(); return true; }
  /** Leaving build mode: what was done stays done. */
  end() { this.ghost = null; for (const s of this.past.splice(0)) this.count(s); }
}
