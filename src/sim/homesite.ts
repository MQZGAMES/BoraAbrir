import { homeById, roomAt } from '../data/homes';
import type { Cash } from '../data/money';
import { HomeSave, newHome } from './game';
import type { Game } from './game';
import { Piece, Placed, Rect, Site, Surface, Wall, body, gap, half, overlap, pieceOf, rect } from './place';
import { Shell, shellOf } from './shell';

const C = .25, R = .3;
/** A home being furnished. Works without a running scene, so plans and starter furniture can be tested. */
export class HomeSite extends Site {
  readonly cash: Cash = 'movel'; readonly shell: Shell; readonly pools: Rect[]; private nx: number; private nz: number; private base: Uint8Array; private room: Int8Array; private free: { key: string; seen: Uint8Array } | null = null; /** told when something changed */ changed: () => void = () => {};
  constructor(g: Game, readonly ref: string) {
    super(g); const h = this.h; this.shell = shellOf(ref); this.pools = (h.pools ?? []).map(([a, b, c, d]) => rect((a + c) / 2, (b + d) / 2, c - a, d - b)); this.nx = Math.round(h.W / C); this.nz = Math.round(h.D / C); this.base = new Uint8Array(this.nx * this.nz); this.room = new Int8Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) { const r = roomAt(h, (i + .5) * C, (j + .5) * C); this.room[j * this.nx + i] = r ? h.rooms.findIndex(q => q.id === r.id) : -1; if (!r) this.base[j * this.nx + i] = 1; } for (const q of [...this.shell.blocks, ...this.pools]) this.stamp(this.base, q, R - .04);
  }
  get h() { return homeById(this.ref); } get W() { return this.h.W; } get D() { return this.h.D; } /** the furnished showroom while the home is not owned */ private demo?: HomeSave; private get v() { return this.g.s.homes[this.ref] ?? (this.demo ??= newHome(this.ref)); }
  get items() { return this.v.items; } get style() { return this.v.style; }
  protected next() { return ++this.v.n; }
  get surfaces(): Surface[] {
    const ids = [...new Set(this.h.rooms.map(r => r.id))], m = (id: string) => this.h.rooms.filter(r => r.id === id).reduce((a, { r }) => a + (r[2] - r[0]) * (r[3] - r[1]), 0), L: Surface[] = [];
    for (const id of ids) { const r = this.h.rooms.find(r => r.id === id)!, a = m(id); L.push({ key: id, name: r.name, out: r.out, m2: Math.round(a), base: r.floor }); if (r.wall) L.push({ key: id + '.w', name: r.name, wall: true, m2: Math.round(Math.sqrt(a) * 4 * 2.4), base: r.wall }); } return L;
  }
  /** Finish in use on a floor or wall. */
  finish(key: string) { const r = this.h.rooms.find(r => r.id === key.replace('.w', ''))!; return this.style[key] || (key.endsWith('.w') ? r.wall ?? 'cream' : r.floor); }
  state() { return JSON.stringify({ items: this.v.items, style: this.v.style, n: this.v.n }); }
  load(s: string) { Object.assign(this.v, JSON.parse(s)); }
  sync() { this.free = null; this.g.dirty = true; this.changed(); }
  walls(): Wall[] { return this.shell.faces; }
  others(k: string): Piece[] { return this.items.map(pieceOf).filter(p => p.spot === 'floor' && p.k !== k); }
  zone(p: Piece): string {
    const t = p.item!, b = body(p), [hw, hd] = half(b), h = this.h, r = roomAt(h, p.x, p.z); if (!r || p.x - hw < .02 || p.z - hd < .02 || p.x + hw > h.W - .02 || p.z + hd > h.D - .02) return 'Fora da área da casa';
    if (p.spot === 'ceil' ? t.where === 'in' && r.out || !r.out && t.where === 'out' : t.where && (t.where === 'out') !== !!r.out) return t.where === 'out' ? 'Só em áreas externas' : 'Só em áreas internas'; if (p.spot === 'ceil' && r.out && !['stringlights', 'bunting', 'pergola', 'lampbamboo', 'lampind'].includes(t.id)) return 'Precisa de um teto';
    if (p.spot === 'ceil' && t.id !== 'pergola') return ''; for (const q of this.shell.blocks) if (overlap(b, q, p.spot === 'rug' ? .09 : .03)) return 'Encosta na parede'; if (this.pools.some(q => overlap(b, q, .01))) return 'Só fora da piscina'; if (p.spot !== 'floor') return '';
    for (const d of this.shell.doors) if (overlap(b, d.v ? rect(d.x, d.z, d.exit ? 1.6 : .9, Math.min(d.w, 1.5) - .1) : rect(d.x, d.z, Math.min(d.w, 1.5) - .1, d.exit ? 1.9 : .9), .02)) return d.exit ? 'Deixe a entrada livre' : 'Deixe a porta livre'; return '';
  }
  private stamp(m: Uint8Array, q: Rect, e: number) { const [hw, hd] = half(q), i0 = Math.max(0, Math.floor((q.x - hw - e) / C)), i1 = Math.min(this.nx - 1, Math.ceil((q.x + hw + e) / C)), j0 = Math.max(0, Math.floor((q.z - hd - e) / C)), j1 = Math.min(this.nz - 1, Math.ceil((q.z + hd + e) / C)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (gap(q, (i + .5) * C, (j + .5) * C) < e) m[j * this.nx + i] = 1; }
  /** Cells a person can reach from the exit: 1 free but cut off, 2 reached. */
  private reach(extra: Piece[]) {
    const m = this.base.slice(), n = this.nx, out = new Uint8Array(m.length); for (const p of extra) this.stamp(m, body(p), R - .06); for (let k = 0; k < m.length; k++) if (!m[k]) out[k] = 1; const Q: number[] = [], h = this.h; for (let j = this.nz - 1; j > this.nz - 8 && !Q.length; j--) for (let i = Math.floor((h.door - .6) / C); i < (h.door + .6) / C; i++) { const k = j * n + i; if (out[k] === 1) { out[k] = 2; Q.push(k); } }
    while (Q.length) { const k = Q.pop()!, i = k % n; for (const o of [i > 0 ? k - 1 : -1, i < n - 1 ? k + 1 : -1, k - n, k + n]) if (o >= 0 && o < out.length && out[o] === 1) { out[o] = 2; Q.push(o); } } return out;
  }
  flow(p: Piece): string {
    if (this.free?.key !== p.k) this.free = { key: p.k, seen: this.reach(this.others(p.k)) }; const now = this.reach([...this.others(p.k), p]), was = this.free.seen, rooms = new Set<number>(), keep = new Set<number>(); let lost = 0;
    for (let k = 0; k < now.length; k++) { if (was[k] === 2) { rooms.add(this.room[k]); if (now[k] === 1) lost++; if (now[k] === 2) keep.add(this.room[k]); } } return lost > 16 || rooms.size > keep.size ? 'Isso fecharia a passagem' : '';
  }
  /** True where a person can stand and walk away from. */
  open(x: number, z: number) { const s = this.standing; const i = Math.floor(x / C), j = Math.floor(z / C); return i >= 0 && j >= 0 && i < this.nx && j < this.nz && s[j * this.nx + i] === 2; }
  private get standing() { if (this.free?.key !== '*') this.free = { key: '*', seen: this.reach(this.others('')) }; return this.free.seen; }
  /** Closest spot where a person can stand. */
  spot(x: number, z: number): [number, number] { const s = this.standing; let best: [number, number] = [this.h.door, this.h.D - .8], bd = 1e9; for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) if (s[j * this.nx + i] === 2) { const a = (i + .5) * C, b = (j + .5) * C, d = Math.hypot(a - x, b - z); if (d < bd) { bd = d; best = [a, b]; } } return best; }
  /** Problems of what is placed: used to check plans and starter furniture. */
  audit(): string[] { return this.items.flatMap((q: Placed) => { const p = pieceOf(q), w = this.check(p); return w ? [`${q.i} @${q.x},${q.z} r${q.r}: ${w}`] : []; }); }
}
