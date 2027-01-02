import { HomeDef, RoomDef, homeById, roomAt } from '../data/homes';
import { Rect, Wall } from './place';

/** Walls, doors, windows and railings of a home, worked out from the rooms of its plan. */
export interface Hole { a: number; b: number; kind: 'door' | 'exit' | 'window'; }
/** Stretch of wall on a line. `v` runs along z at x, otherwise along x at z. `m` is the room on the small side, `p` on the big side. */
export interface Seg { v: boolean; x: number; z: number; len: number; kind: 'inner' | 'outer' | 'rail'; m?: RoomDef; p?: RoomDef; holes: Hole[]; }
export interface Shell { h: HomeDef; segs: Seg[]; /** things a body cannot cross */ blocks: Rect[]; /** where wall items go */ faces: (Wall & { seg: Seg })[]; doors: { x: number; z: number; w: number; v: boolean; exit: boolean }[]; }
export const WALL = { t: .16, h: 2.7, low: .34 };
const C = .5, cache = new Map<string, Shell>();

export function shellOf(id: string): Shell {
  const had = cache.get(id); if (had) return had; const h = homeById(id), nx = Math.round(h.W / C), nz = Math.round(h.D / C), at = (i: number, j: number) => i < 0 || j < 0 || i >= nx || j >= nz ? undefined : roomAt(h, (i + .5) * C, (j + .5) * C), segs: Seg[] = [];
  const scan = (v: boolean) => { const lines = v ? nx : nz, run = v ? nz : nx; for (let l = 0; l <= lines; l++) { let cur: Seg | null = null; for (let k = 0; k < run; k++) { const m = v ? at(l - 1, k) : at(k, l - 1), p = v ? at(l, k) : at(k, l), same = m?.id === p?.id || !!m?.out && !!p?.out; if (same || !m && !p) { cur = null; continue; } const kind = m && p && !m.out && !p.out ? 'inner' : (!m || m.out) && (!p || p.out) ? 'rail' : 'outer'; if (cur && cur.kind === kind && cur.m?.id === m?.id && cur.p?.id === p?.id) cur.len += C; else segs.push(cur = { v, x: v ? l * C : k * C, z: v ? k * C : l * C, len: C, kind, m, p, holes: [] }); } } };
  scan(false); scan(true); const doors: Shell['doors'] = [];
  for (const [x, z, w] of h.doors) { const s = segs.filter(s => s.v ? Math.abs(s.x - x) < .3 && z > s.z && z < s.z + s.len : Math.abs(s.z - z) < .3 && x > s.x && x < s.x + s.len).sort((a, b) => Math.abs(a.v ? a.x - x : a.z - z) - Math.abs(b.v ? b.x - x : b.z - z))[0]; if (!s) continue; const t = s.v ? z - s.z : x - s.x, exit = Math.abs(z - h.D) < .01 && Math.abs(x - h.door) < .01; s.holes.push({ a: Math.max(.12, t - w / 2), b: Math.min(s.len - .12, t + w / 2), kind: exit ? 'exit' : 'door' }); doors.push({ x: s.v ? s.x : x, z: s.v ? z : s.z, w, v: s.v, exit }); }
  for (const s of segs) { s.holes.sort((a, b) => a.a - b.a); if (s.kind !== 'outer') continue; const r = s.m && !s.m.out ? s.m : s.p!; if (h.blind?.includes(r.id)) continue; let from = 0; const free: [number, number][] = []; for (const o of s.holes) { free.push([from, o.a]); from = o.b; } free.push([from, s.len]); for (const [a, b] of free) { const L = b - a; if (L < 1.7) continue; const n = Math.max(1, Math.floor(L / 3.1)), w = Math.min(1.5, L - .9); for (let i = 0; i < n; i++) { const c = a + L * (i + .5) / n; s.holes.push({ a: c - w / 2, b: c + w / 2, kind: 'window' }); } } s.holes.sort((a, b) => a.a - b.a); }
  const blocks: Rect[] = [], faces: Shell['faces'] = [], t = WALL.t;
  for (const s of segs) {
    let from = s.kind === 'rail' ? 0 : -t / 2; const end = s.kind === 'rail' ? s.len : s.len + t / 2, add = (a: number, b: number) => { if (b - a > .02) { const c = (a + b) / 2, k = s.kind === 'rail' ? .12 : t; blocks.push(s.v ? { x: s.x, z: s.z + c, w: k, d: b - a, a: 0 } : { x: s.x + c, z: s.z, w: b - a, d: k, a: 0 }); } };
    for (const o of s.holes) if (o.kind !== 'window') { add(from, o.a); from = o.b; } add(from, end); if (s.kind === 'rail' || !s.p) continue;
    const e = .1, holes = s.holes.map(o => [o.a - e - (o.kind === 'window' ? .06 : .04), o.b - e + (o.kind === 'window' ? .06 : .04)] as [number, number]); faces.push({ seg: s, r: s.v ? 2 : 0, x: s.v ? s.x + t / 2 : s.x + e, z: s.v ? s.z + e : s.z + t / 2, len: s.len - 2 * e, holes });
  }
  const out = { h, segs, blocks, faces, doors }; cache.set(id, out); return out;
}
/** Walls in front of somebody are lowered: those with an indoor room behind them, seen from where the person is. */
export const lowered = (s: Seg, x: number, z: number) => s.kind !== 'rail' && !!s.m && !s.m.out && (s.v ? x < s.x + .05 : z < s.z + .05);
