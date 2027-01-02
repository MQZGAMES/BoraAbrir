import { ITEM, Item, Spot } from '../data/catalog';
import type { Role, StationDef } from '../data/types';
import type { Cash } from '../data/money';
import type { Game } from './game';
import { startsOn } from './act';

/** Rules for placing things freely, shared by shops and homes. Pure geometry: no rendering, no DOM. */

/** One piece of the catalogue standing somewhere. `r` counts eighths of a turn, `c` is the colour, `on` a switch (lamp, parasol). */
export interface Placed { u: number; i: string; x: number; z: number; r: number; c: number; on?: 1; }
/** What the player changed in a shop, on top of its original plan. */
export interface StaffContract { id: string; role: Role; }
export interface ShopLay {
  /** new place of a station or of a piece of the original decoration (`d:3`) */ pos: Record<string, [x: number, z: number, rot: number]>;
  /** pieces of the original plan kept in storage */ off: string[]; /** copies bought by the player and the plan they follow */ extra: { id: string; of: string }[];
  items: Placed[]; /** people hired besides the original team */ staff: StaffContract[]; /** table parasols folded by the player */ shut: string[]; /** other duties given to somebody of the team */ jobs: Record<string, Role>; /** floor, walls and colours */ style: Record<string, string>; /** last number given to a copy or item */ n: number;
}
export const newLay = (): ShopLay => ({ pos: {}, off: [], extra: [], items: [], staff: [], shut: [], jobs: {}, style: {}, n: 0 });

export interface Rect { x: number; z: number; w: number; d: number; a: number; }
export const turn = (r: number) => r * Math.PI / 4;
export const rect = (x: number, z: number, w: number, d: number, r = 0): Rect => ({ x, z, w, d, a: turn(r) });
/** World position of a point given in the local space of something turned by `r` eighths. */
export const out = (o: { x: number; z: number; r: number }, lx: number, lz: number): [number, number] => { const a = turn(o.r), c = Math.cos(a), n = Math.sin(a); return [o.x + lx * c + lz * n, o.z - lx * n + lz * c]; };
export const into = (o: { x: number; z: number; r: number }, x: number, z: number): [number, number] => { const a = turn(o.r), c = Math.cos(a), n = Math.sin(a), dx = x - o.x, dz = z - o.z; return [dx * c - dz * n, dx * n + dz * c]; };
/** Distance from a point to a rectangle; 0 inside. */
export const gap = (q: Rect, x: number, z: number) => { const c = Math.cos(q.a), n = Math.sin(q.a), dx = x - q.x, dz = z - q.z, lx = Math.abs(dx * c - dz * n) - q.w / 2, lz = Math.abs(dx * n + dz * c) - q.d / 2; return Math.hypot(Math.max(lx, 0), Math.max(lz, 0)); };
/** Half sizes of the upright box around a turned rectangle. */
export const half = (q: Rect): [number, number] => { const c = Math.abs(Math.cos(q.a)), n = Math.abs(Math.sin(q.a)); return [(q.w * c + q.d * n) / 2, (q.w * n + q.d * c) / 2]; };
/** Separating axes: true when two rectangles share more than `slack`. */
export function overlap(p: Rect, q: Rect, slack = .03) {
  for (const a of [p.a, p.a + Math.PI / 2, q.a, q.a + Math.PI / 2]) { const ux = Math.cos(a), uz = -Math.sin(a), R = (r: Rect) => r.w / 2 * Math.abs(Math.cos(r.a) * ux - Math.sin(r.a) * uz) + r.d / 2 * Math.abs(Math.sin(r.a) * ux + Math.cos(r.a) * uz); if (Math.abs((q.x - p.x) * ux + (q.z - p.z) * uz) > R(p) + R(q) - slack) return false; } return true;
}
/** Pushes a round body out of a rectangle. */
export function push(q: Rect, p: { x: number; z: number }, R: number) {
  const c = Math.cos(q.a), n = Math.sin(q.a), dx = p.x - q.x, dz = p.z - q.z, lx = dx * c - dz * n, lz = dx * n + dz * c, hx = q.w / 2, hz = q.d / 2, cx = Math.max(-hx, Math.min(lx, hx)), cz = Math.max(-hz, Math.min(lz, hz)); let ox = lx - cx, oz = lz - cz; const d = Math.hypot(ox, oz); if (d >= R) return false;
  let nx: number, nz: number; if (d > 1e-4) { nx = cx + ox / d * R; nz = cz + oz / d * R; } else if (hx - Math.abs(lx) < hz - Math.abs(lz)) { nx = (Math.sign(lx) || 1) * (hx + R); nz = lz; } else { nx = lx; nz = (Math.sign(lz) || 1) * (hz + R); }
  p.x = q.x + nx * c + nz * n; p.z = q.z - nx * n + nz * c; return true;
}

/** Anything build mode can pick up: catalogue items (`i:12`), stations (`s:grill1`) and original decoration (`d:3`). */
export interface Piece { k: string; spot: Spot; name: string; x: number; z: number; r: number; w: number; d: number; h: number; item?: Item; c?: number; /** station model and definition */ model?: string; def?: StationDef; station?: boolean; /** only quarter turns */ square?: boolean; /** never in the way */ soft?: boolean; /** stays where it is */ fixed?: boolean; }
/** Stretch of wall where things hang: runs along x (r 0 or 4) or along z (r 2 or 6) and faces the side `r` points to. */
export interface Wall { x: number; z: number; len: number; r: number; /** doors and windows, measured from the start */ holes?: [number, number][]; }
export const hangs = (h: number) => Math.max(.55, 1.62 - h / 2);
export const pieceOf = (p: Placed): Piece => { const t = ITEM.get(p.i)!; return { k: 'i:' + p.u, spot: t.on, name: t.name, x: p.x, z: p.z, r: p.r, w: t.w, d: t.d, h: t.h, item: t, c: p.c }; };
export const isSolid = (t: Item) => t.on === 'floor';
export const body = (p: Piece) => rect(p.x, p.z, p.w, p.d, p.r);

/** Floor or wall that can be redecorated. `m2` sets the price. */
export interface Surface { key: string; name: string; wall?: boolean; out?: boolean; m2: number; /** finish used while nothing else is chosen */ base: string; }
/** A place that can be furnished. Shops and homes give the walls, the free area and the rules about passages. */
export abstract class Site {
  constructor(readonly g: Game) {}
  /** category of the statement for what is bought here */ abstract readonly cash: Cash; /** business or home */ abstract readonly ref: string; abstract readonly W: number; abstract readonly D: number;
  abstract readonly items: Placed[]; abstract readonly style: Record<string, string>; abstract readonly surfaces: Surface[];
  /** Everything that can change, as text, and back again: this is what undo uses. */
  abstract state(): string; abstract load(s: string): void;
  protected abstract next(): number;
  abstract walls(): Wall[];
  /** '' when the floor area may be used, otherwise the reason. */
  abstract zone(p: Piece): string;
  /** Other things that stand on the floor. */
  abstract others(k: string): Piece[];
  /** '' when everybody can still get everywhere with the piece there. */
  abstract flow(p: Piece): string;
  /** Applies what changed to the running place. */
  abstract sync(): void;
  /** Writes the position of something that is here or comes out of storage. */
  put(p: Piece) { const q = this.items.find(q => 'i:' + q.u === p.k); if (q) { q.x = p.x; q.z = p.z; q.r = p.r; q.c = p.c ?? 0; } }
  add(item: string, p: Piece) { const u = this.next(); this.items.push({ u, i: item, x: p.x, z: p.z, r: p.r, c: p.c ?? 0, ...(startsOn(ITEM.get(item)?.use) ? { on: 1 as const } : {}) }); return 'i:' + u; }
  /** Why something has to stay; '' when it may go to storage. */
  keeps(_k: string) { return ''; }
  /** Takes something away from the floor and keeps it in storage. */
  stow(k: string) { const i = this.items.findIndex(q => 'i:' + q.u === k); if (i < 0) return false; const [q] = this.items.splice(i, 1); this.g.store(q.i, q.c); return true; }
  /** What selling it gives; 0 when it cannot be sold. */
  worth(k: string) { const p = this.items.find(q => 'i:' + q.u === k); return p ? this.g.resale(p.i) : 0; }
  sell(k: string) { const i = this.items.findIndex(q => 'i:' + q.u === k); const n = i < 0 ? 0 : this.g.resale(this.items[i].i); if (!n) return 0; const [q] = this.items.splice(i, 1); this.g.earn(n, 'vmovel', q.i); return n; }
  piece(k: string): Piece | undefined { const p = k[0] === 'i' ? this.items.find(p => p.u === +k.slice(2)) : undefined; return p && pieceOf(p); }
  /** Surfaces that hold small things. */
  tops(k: string): Piece[] { return this.items.map(pieceOf).filter(p => p.k !== k && p.item!.top !== undefined); }
  /** Table under a small item. */
  under(p: { x: number; z: number; k?: string }) { return this.tops(p.k ?? '').filter(t => gap(body(t), p.x, p.z) <= 0).sort((a, b) => b.item!.top! - a.item!.top!)[0]; }
  /** Small things standing on a piece: they travel with it. */
  riders(k: string) { const p = this.piece(k); return p?.item?.top === undefined ? [] : this.items.filter(q => ITEM.get(q.i)!.on === 'top' && this.under({ x: q.x, z: q.z, k: 'i:' + q.u })?.k === k); }
  /** Height where an item rests. */
  rest(p: Placed) { const t = ITEM.get(p.i)!; return t.on === 'top' ? this.under({ x: p.x, z: p.z, k: 'i:' + p.u })?.item?.top ?? 0 : t.on === 'wall' ? hangs(t.h) : t.on === 'ceil' && t.id !== 'pergola' ? 2.05 : 0; }
  /** The wall closest to a point, as a place for something `w` wide. */
  hang(x: number, z: number, w: number): { x: number; z: number; r: number } | null {
    let best: { x: number; z: number; r: number } | null = null, bd = 1e9; for (const q of this.walls()) { if (q.len < w) continue; const along = q.r % 4 === 0, t = Math.max(w / 2, Math.min(q.len - w / 2, along ? x - q.x : z - q.z)), px = along ? q.x + t : q.x, pz = along ? q.z : q.z + t, d = Math.hypot(px - x, pz - z); if (d < bd - .01) { bd = d; best = { x: px, z: pz, r: q.r }; } } return best;
  }
  /** '' when the piece may stand there, otherwise the reason in plain words. */
  check(p: Piece): string {
    if (p.spot === 'wall') {
      const q = this.walls().find(q => { const along = q.r % 4 === 0, t = along ? p.x - q.x : p.z - q.z; return q.r === p.r && Math.abs(along ? p.z - q.z : p.x - q.x) < .08 && t >= p.w / 2 - .02 && t <= q.len - p.w / 2 + .02; }); if (!q) return 'Encoste em uma parede'; const along = q.r % 4 === 0, t = along ? p.x - q.x : p.z - q.z, y = hangs(p.h);
      if (q.holes?.some(([a, b]) => t + p.w / 2 > a + .02 && t - p.w / 2 < b - .02)) return 'Há uma porta ou janela aqui';
      for (const o of this.items) { const e = pieceOf(o); if (e.k === p.k || e.spot !== 'wall' || e.r !== p.r || Math.abs(along ? e.z - p.z : e.x - p.x) > .1) continue; const u = along ? e.x - q.x : e.z - q.z, v = hangs(e.h); if (Math.abs(t - u) < (p.w + e.w) / 2 - .02 && y < v + e.h - .02 && v < y + p.h - .02) return 'Já há algo nesta parede'; } return '';
    }
    if (p.spot === 'top') { const t = this.under(p); if (!t) return 'Coloque sobre uma mesa, rack ou bancada'; for (const o of this.items) { const e = pieceOf(o); if (e.k !== p.k && e.spot === 'top' && Math.hypot(e.x - p.x, e.z - p.z) < (Math.min(e.w, e.d) + Math.min(p.w, p.d)) / 2 - .02) return 'Encosta em ' + e.name.toLowerCase(); } return ''; }
    const z = this.zone(p); if (z) return z; if (p.spot === 'rug' || p.soft || (p.spot === 'ceil' && p.item?.id !== 'pergola')) return ''; if (p.spot === 'ceil') return '';
    const b = body(p); for (const o of this.others(p.k)) if (!o.soft && overlap(b, body(o))) return 'Encosta em ' + o.name.toLowerCase(); return this.flow(p);
  }
  /** Nearest valid place to a wish, looking around in growing circles. */
  find(p: Piece, max = 9): Piece | null {
    if (p.spot === 'wall') { for (const q of this.walls()) if (q.len >= p.w) for (let t = p.w / 2; t <= q.len - p.w / 2; t += .25) { const along = q.r % 4 === 0, c = { ...p, x: along ? q.x + t : q.x, z: along ? q.z : q.z + t, r: q.r }; if (Math.hypot(c.x - p.x, c.z - p.z) <= max && !this.check(c)) return c; } return null; }
    if (p.spot === 'top') { for (const t of this.tops(p.k).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))) for (const [u, v] of [[0, 0], [-.3, 0], [.3, 0], [-.38, .1], [.38, -.1], [0, .25], [0, -.25]]) { const [x, z] = out(t, u * t.w, v * t.d), c = { ...p, x, z, r: t.r }; if (!this.check(c)) return c; } return null; }
    for (let R = 0; R <= max; R += .5) { const n = Math.max(1, Math.round(R * 8)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .4, c = { ...p, x: Math.round((p.x + Math.cos(a) * R) * 4) / 4, z: Math.round((p.z + Math.sin(a) * R) * 4) / 4 }; if (!this.check(c)) return c; } } return null;
  }
}
