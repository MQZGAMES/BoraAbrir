import { ITEM } from '../data/catalog';
import { ITEMS } from '../data/items';
import { SHAPES } from '../data/shapes';
import { PAINTS } from '../data/finish';
import type { StationDef } from '../data/types';
import type { Cash } from '../data/money';
import { Piece, Site, Surface, Wall, body, gap, half, newLay, pieceOf } from './place';
import { Sim } from './sim';
import { stationModels } from '../data/businesses';

/** Front of the shop where the player may also put things: metres of pavement. */
const STRIP: [number, number] = [.22, 1];
/** Hanging things that make sense under the open sky. */
const AIRY = new Set(['stringlights', 'bunting', 'pergola', 'shop-stringlight']);
const BASE: Record<string, number> = { table: 60, shelf: 90, checkout: 120, producer: 160, counter: 130, bin: 15, decor: 160 };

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
  private station(d: StationDef, k = 's:' + d.id): Piece {
    const h = SHAPES[d.model], item = d.make?.out ?? (d.kind === 'shelf' && d.holds?.length === 1 ? d.holds[0] : undefined);
    const name = item ? h.label + ' · ' + ITEMS[item].name : h.label;
    return { k, spot: 'floor', name, x: d.x, z: d.z, r: (d.rot ?? 0) * 2, w: h.foot[0], d: h.foot[1], h: h.h, model: d.model, def: d, station: true, square: true };
  }
  /** Original decoration still in place, with the changes of the player. */
  decor(all = false): Piece[] { return this.sim.def.decor.flatMap((d, i) => { const k = 'd:' + i, off = this.lay.off.includes(k); if (d.retired || (d.w ?? 0) > this.W || off !== all && all || off && !all) return []; const p = this.lay.pos[k], wall = (d.y ?? 0) > .1; return [{ k, spot: 'floor' as const, name: wall ? 'Enfeite da parede' : 'Decoração original', x: p?.[0] ?? d.x, z: p?.[1] ?? d.z, r: p?.[2] ?? 0, w: .7, d: .7, h: 1, model: d.model, soft: true, fixed: wall || undefined }]; }); }
  piece(k: string): Piece | undefined { if (k[0] === 'i') return super.piece(k); if (k[0] === 'd') return this.decor().find(p => p.k === k); const s = this.sim.byId.get(k.slice(2)); return s && { ...this.station(s.def), x: s.x, z: s.z, r: s.rot * 2, fixed: s.def.vehicle ? true : undefined }; }
  others(k: string): Piece[] { return [...this.sim.stations.map(s => this.piece('s:' + s.id)!), ...this.decor(), ...this.items.map(pieceOf).filter(p => p.spot === 'floor')].filter(p => p.k !== k); }
  /** Everything of this shop waiting in storage. */
  storage(): Piece[] { const all = this.all(); return [...this.lay.off.filter(k => k[0] !== 'd' || k[1] !== ':').flatMap(id => { const d = all.get(id); return d ? [this.station(d)] : []; }), ...this.decor(true)]; }
  private all() { return new Map(this.g.stations(this.ref, true).map(s => [s.id, s])); }
  put(p: Piece) { if (p.k[0] === 'i') return super.put(p); const id = p.k[0] === 's' ? p.k.slice(2) : p.k; this.lay.pos[id] = [p.x, p.z, p.station ? p.r / 2 : p.r]; this.lay.off = this.lay.off.filter(k => k !== id); }
  keeps(k: string) { return k[0] === 's' ? this.sim.vital(k.slice(2)) : ''; }
  stow(k: string) { if (k[0] === 'i') return super.stow(k); if (this.keeps(k)) return false; const id = k[0] === 's' ? k.slice(2) : k; if (!this.lay.off.includes(id)) this.lay.off.push(id); return true; }
  worth(k: string) { if (k[0] === 'i') return super.worth(k); const e = this.lay.extra.find(e => 's:' + e.id === k); return e && !this.keeps(k) ? Math.round(this.price(e.of, 1) * .5) : 0; }
  sell(k: string) { if (k[0] === 'i') return super.sell(k); const n = this.worth(k); if (!n) return 0; const id = k.slice(2); this.lay.extra = this.lay.extra.filter(e => e.id !== id); delete this.lay.pos[id]; this.lay.off = this.lay.off.filter(o => o !== id); this.g.earn(n, 'vmovel', this.ref); return n; }

  /* ── more equipment ── */
  /** Each copy of the same station costs more than the one before. */
  price(of: string, less = 0) { const d = stationModels(this.sim.def).find(s => s.id === of)!;
    const n = this.lay.extra.filter(e => e.of === of).length - less;
    const first = this.sim.def.unlocks.find(u => u.add?.id === of);
    const base = Math.max(BASE[d.kind] * (d.seats === 4 ? 1.7 : 1), first?.cost ?? 0);
    return Math.round(base * this.sim.def.scale * (1 + .6 * Math.max(0, n))); }
  /** What may be bought again for this shop. */
  get copies(): { of: string; piece: Piece; price: number }[] {
    const seen = new Set<string>(), choices: { of: string; piece: Piece; price: number }[] = [];
    const models = stationModels(this.sim.def);
    const defaultCheckout = models.some(s => s.kind === 'checkout' && s.id !== '+till');
    for (const d of models) {
      if (d.vehicle || (d.id === '+till' && defaultCheckout)) continue;
      const key = stationVariant(d);
      if (seen.has(key)) continue;
      seen.add(key);
      choices.push({ of: d.id, piece: this.station(d, 's:x' + (this.lay.n + 1)), price: this.price(d.id) });
    }
    return choices;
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
}
export const paintName = (id: string) => PAINTS.find(p => p.id === id)?.name ?? '';

/** A variant is distinct when its seats, recipe, products or service differ. */
export const stationVariant = (d: StationDef) => JSON.stringify([d.model, d.kind, d.seats, d.make?.out, d.holds, d.auto, d.vehicle]);
