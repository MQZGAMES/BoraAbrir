import { ITEM } from '../data/catalog';
import { ITEMS } from '../data/items';
import { SHAPES } from '../data/shapes';
import { PAINTS } from '../data/finish';
import type { Role, StationDef } from '../data/types';
import type { Cash } from '../data/money';
import { Piece, Site, Surface, Wall, body, gap, half, newLay, pieceOf } from './place';
import { EXTRA_STATIONS, Sim } from './sim';

/** Front of the shop where the player may also put things: metres of pavement. */
const STRIP: [number, number] = [.22, 1];
/** Hanging things that make sense under the open sky. */
const AIRY = new Set(['stringlights', 'bunting', 'pergola']);
const BASE: Record<string, number> = { table: 60, shelf: 90, checkout: 120, producer: 160, counter: 130, bin: 15 };
const EXTRA_MAX = 14;
export const STAFF_MAX = 4;
export const DUTY: Partial<Record<Role, string>> = { runner: 'Repositor', waiter: 'Garçom', cleaner: 'Limpeza' };

/** A shop being furnished: stations of the business, original decoration and catalogue items, all free to move. */
export class ShopSite extends Site {
  readonly cash: Cash = 'loja';
  constructor(readonly sim: Sim) { super(sim.g); }
  get ref() { return this.sim.def.id; } get W() { return this.sim.W; } get D() { return this.sim.D; } private get lay() { return this.sim.lay; }
  get items() { return this.lay.items; } get style() { return this.lay.style; }
  protected next() { return ++this.lay.n; }
  /** The closest placed computer within reach of the player. */
  computer() {
    const { x, z } = this.sim.player;
    let nearest: (typeof this.items)[number] | undefined;
    let distance = .95;
    for (const item of this.items) {
      if (ITEM.get(item.i)?.use !== 'pc') continue;
      const d = gap(body(pieceOf(item)), x, z);
      if (d > distance) continue;
      distance = d;
      nearest = item;
    }
    return nearest;
  }
  get surfaces(): Surface[] {
    const d = this.sim.def, k = d.theme.kitchenZ, L: Surface[] = []; if (d.outdoor === 'beach') return L; L.push({ key: 'salao', name: 'Piso do salão', out: !!d.outdoor, m2: Math.round(this.W * (this.D - k)), base: '' }); if (k > 0) L.push({ key: 'cozinha', name: 'Piso da cozinha', out: !!d.outdoor, m2: Math.round(this.W * k), base: '' });
    if (!d.outdoor) L.push({ key: 'parede', name: 'Paredes', wall: true, m2: Math.round((this.W + this.D) * 2.9), base: '' }); return L;
  }
  state() { return JSON.stringify(this.lay); }
  load(s: string) { this.sim.g.b(this.ref).lay = { ...newLay(), ...JSON.parse(s) }; }
  sync() { this.sim.sync(); }

  /* ── pieces ── */
  private station(d: StationDef, k = 's:' + d.id): Piece { const h = SHAPES[d.model]; return { k, spot: 'floor', name: h.label + (d.make?.out && d.kind === 'producer' ? ' · ' + ITEMS[d.make.out].name : ''), x: d.x, z: d.z, r: (d.rot ?? 0) * 2, w: h.foot[0], d: h.foot[1], h: h.h, model: d.model, def: d, station: true, square: true }; }
  /** Original decoration still in place, with the changes of the player. */
  decor(all = false): Piece[] { return this.sim.def.decor.flatMap((d, i) => { const k = 'd:' + i, off = this.lay.off.includes(k); if ((d.w ?? 0) > this.W || off !== all && all || off && !all) return []; const p = this.lay.pos[k], wall = (d.y ?? 0) > .1; return [{ k, spot: 'floor' as const, name: wall ? 'Enfeite da parede' : 'Decoração original', x: p?.[0] ?? d.x, z: p?.[1] ?? d.z, r: p?.[2] ?? 0, w: .7, d: .7, h: 1, model: d.model, soft: true, fixed: wall || undefined }]; }); }
  piece(k: string): Piece | undefined { if (k[0] === 'i') return super.piece(k); if (k[0] === 'd') return this.decor().find(p => p.k === k); const s = this.sim.byId.get(k.slice(2)); return s && { ...this.station(s.def), x: s.x, z: s.z, r: s.rot * 2, fixed: s.def.vehicle ? true : undefined }; }
  others(k: string): Piece[] { return [...this.sim.stations.map(s => this.piece('s:' + s.id)!), ...this.decor(), ...this.items.map(pieceOf).filter(p => p.spot === 'floor')].filter(p => p.k !== k); }
  /** Everything of this shop waiting in storage. */
  storage(): Piece[] { const all = this.all(); return [...this.lay.off.filter(k => k[0] !== 'd' || k[1] !== ':').flatMap(id => { const d = all.get(id); return d ? [this.station(d)] : []; }), ...this.decor(true)]; }
  /** Plans of every station this shop has, copies included. */
  private all() { const d = this.sim.def, done = this.g.b(this.ref).done, m = new Map([...d.start, ...d.unlocks.filter(u => u.add && done.includes(u.id)).map(u => u.add!), ...EXTRA_STATIONS].map(s => [s.id, s])); for (const e of this.lay.extra) { const t = m.get(e.of); if (t) m.set(e.id, { ...t, id: e.id }); } return m; }
  put(p: Piece) { if (p.k[0] === 'i') return super.put(p); const id = p.k[0] === 's' ? p.k.slice(2) : p.k; this.lay.pos[id] = [p.x, p.z, p.station ? p.r / 2 : p.r]; this.lay.off = this.lay.off.filter(k => k !== id); }
  keeps(k: string) { return k[0] === 's' ? this.sim.vital(k.slice(2)) : ''; }
  stow(k: string) { if (k[0] === 'i') return super.stow(k); if (this.keeps(k)) return false; const id = k[0] === 's' ? k.slice(2) : k; if (!this.lay.off.includes(id)) this.lay.off.push(id); return true; }
  worth(k: string) { if (k[0] === 'i') return super.worth(k); const e = this.lay.extra.find(e => 's:' + e.id === k); return e && !this.keeps(k) ? Math.round(this.price(e.of, 1) * .5) : 0; }
  sell(k: string) { if (k[0] === 'i') return super.sell(k); const n = this.worth(k); if (!n) return 0; const id = k.slice(2); this.lay.extra = this.lay.extra.filter(e => e.id !== id); delete this.lay.pos[id]; this.lay.off = this.lay.off.filter(o => o !== id); this.g.earn(n, 'vmovel', this.ref); return n; }

  /* ── more equipment ── */
  /** Each copy of the same station costs more than the one before. */
  price(of: string, less = 0) { const d = this.all().get(of)!, n = this.lay.extra.filter(e => e.of === of).length - less; return Math.round((BASE[d.kind] ?? 100) * (d.seats === 4 ? 1.7 : 1) * this.sim.def.scale * Math.pow(1.6, Math.max(0, n))); }
  /** What may be bought again for this shop. */
  get copies(): { of: string; piece: Piece; price: number }[] {
    if (this.lay.extra.length >= EXTRA_MAX) return []; const seen = new Set<string>(), L: { of: string; piece: Piece; price: number }[] = [], own = new Set(this.lay.extra.map(e => e.id)), till = [...this.all().values()].some(s => s.kind === 'checkout' && s.id[0] !== '+'); for (const d of this.all().values()) { if (!(d.kind in BASE) || d.vehicle || own.has(d.id) || d.id[0] === '+' && (till || this.sim.def.mode !== 'table')) continue; const key = d.model + (d.make?.out ?? '') + (d.holds ?? ''); if (seen.has(key)) continue; seen.add(key); L.push({ of: d.id, piece: this.station(d, 's:x' + (this.lay.n + 1)), price: this.price(d.id) }); } return L;
  }
  copy(of: string, p: Piece) { const id = 'x' + this.next(); this.lay.extra.push({ id, of }); this.lay.pos[id] = [p.x, p.z, p.r / 2]; return 's:' + id; }

  /* ── rules ── */
  walls(): Wall[] { const d = this.sim.def; if (d.outdoor) return []; const holes: [number, number][] = []; for (let z = 2.9; z < this.D - 1; z += 3.2) holes.push([z - .85, z + .85]); return [{ x: .1, z: .04, len: this.W - .2, r: 0 }, { x: .04, z: .1, len: this.D - .5, r: 2, holes: holes.map(([a, b]) => [a - .1, b - .1]) }]; }
  zone(p: Piece): string {
    const d = this.sim.def, t = p.item, [hw, hd] = half(body(p)), x0 = p.x - hw, x1 = p.x + hw, z0 = p.z - hd, z1 = p.z + hd, solid = p.spot === 'floor' && !p.soft, aisle = Math.abs(p.x - d.door);
    if (p.spot === 'ceil') { if (d.outdoor && !AIRY.has(t!.id)) return 'Precisa de um teto'; if (!d.outdoor && t!.id === 'pergola') return 'Só em áreas externas'; }
    if (!d.outdoor && p.z > this.D && !p.station) { if (t?.where === 'in' || p.spot === 'ceil') return 'Só em áreas internas'; if (z0 < this.D + STRIP[0] || z1 > this.D + STRIP[1] + (p.spot === 'rug' ? .8 : 0) || x0 < .2 || x1 > this.W - .2) return 'Na calçada, encoste na fachada'; return solid && aisle < 1.25 + hw ? 'Deixe a entrada livre' : ''; }
    if (!d.outdoor && t?.where === 'out') return 'Só em áreas externas'; if (d.outdoor && t?.where === 'in') return 'Só em áreas internas'; if (x0 < .04 || x1 > this.W - .08 || z0 < .04 || z1 > this.D - .3) return 'Fora da área da loja';
    return solid && aisle < 1.15 + hw && z1 > this.D - 1.6 ? 'Deixe a entrada livre' : '';
  }
  flow(p: Piece) { return this.sim.trial(p); }

  /* ── team ── */
  get wage() { return Math.round(220 * this.sim.def.scale * Math.pow(1.9, this.lay.staff.length)); }
  /** Another person for the floor, with any duty. */
  hire(role: Role) { if (this.lay.staff.length >= STAFF_MAX || !DUTY[role] || !this.g.pay(this.wage, 'equipe', this.ref)) return null; const id = 'h' + this.next(); this.lay.staff.push({ id, role }); this.g.stat('hired'); this.sim.hire(role, undefined, false, id); return id; }
}
export const paintName = (id: string) => PAINTS.find(p => p.id === id)?.name ?? '';
