import { ITEMS } from './data/items';
import { toStation } from './data/names';
import { SHAPES } from './data/shapes';
import type { Sim, Station } from './sim/sim';

export interface Hint { key: string; x: number; z: number; y: number; text: string; item?: string; }
const name = (i: string) => ITEMS[i].name.toLowerCase();
/** The most useful thing the player could do now. The tutorial of every shop is built from this, so new shops need no script. */
export function suggest(sim: Sim, help = true): Hint | null {
  const p = sim.player, g = sim.g, top = (s: Station) => SHAPES[s.def.model].h + .2, far = (x: number, z: number) => Math.hypot(x - p.x, z - p.z), cash = (s: Station): Hint => { const [x, z] = sim.cashSpot(s); return { key: 'cash' + s.id, x, z, y: s.def.kind === 'table' ? 1.1 : .5, text: 'Passe por cima para recolher o dinheiro' }; };
  const pad = sim.pads.find(d => g.s.money >= d.need - d.paid), sets = sim.stations.filter(s => s.def.setup), shut = help && sets.length > 0 && !sets.some(s => sim.ready(s)); if (pad && !shut) return { key: 'pad' + pad.u.id, x: pad.x, z: pad.z, y: .5, text: `Fique parado na marca para construir: ${pad.u.label}` }; if (!help) return null;
  // While no place is ready nobody can sit, so the first chairs come before any construction (see `shut` above).
  // Money lying around that already pays for the next construction comes first.
  const next = sim.pads[0], piles = sim.stations.filter(s => s.cash > 0); if (!shut && next && piles.length && g.s.money + piles.reduce((n, s) => n + s.cash, 0) >= next.need - next.paid) { const s = piles.sort((a, b) => b.cash / (3 + far(b.x, b.z)) - a.cash / (3 + far(a.x, a.z)))[0]; return cash(s); }
  if (p.carry.length) {
    let best: [number, Station, string] | null = null; for (const s of sim.stations) for (const i of new Set(p.carry)) { if (s.def.kind === 'bin' && i !== sim.def.dirty) continue; const r = sim.room(s, i); if (r < 1) continue; const sc = (s.stock[i] ? 1 : 3) / (2 + far(s.x, s.z)); if (!best || sc > best[0]) best = [sc, s, i]; }
    if (best) { const [, s, i] = best; return { key: `put${s.id}${i}`, x: s.x, z: s.z, y: top(s), text: s.def.setup?.item === i ? 'Monte as cadeiras e o guarda-sol' : s.def.kind === 'table' ? `Sirva ${name(i)} na mesa` : `Leve ${name(i)} ${toStation(s.def.model)}`, item: i }; }
  }
  const L: [number, Hint][] = [];
  for (const s of sim.stations) {
    if (s.cash > 0) { const h = cash(s); L.push([Math.min(5, 1 + s.cash / (6 * sim.def.scale)) / (2 + far(h.x, h.z)), h]); }
    if ((s.def.kind === 'counter' || s.def.kind === 'checkout') && !s.def.auto && !s.cashier && s.queue.length) { const a = s.queue[0], ok = s.def.kind === 'checkout' || a.list.some(i => a.want[i] > 0 && s.stock[i] > 0), [x, z] = sim.workSpot(s); if (ok) L.push([(6 + s.queue.length) / (2 + far(x, z)), { key: 'work' + s.id, x, z, y: .5, text: s.def.kind === 'checkout' ? 'Fique no caixa para cobrar os clientes' : 'Fique atrás do balcão para atender' }]); }
    const it = sim.gives(s); if (it && (s.stock[it] ?? 0) >= 1 && p.carry.length < p.cap) { let need = 0; for (const t of sim.stations) if (t !== s && sim.room(t, it) > 0) need = Math.max(need, t.def.setup?.item === it ? 4 : t.def.kind === 'table' ? 7 : it === sim.def.dirty ? 1.5 : (t.stock[it] ?? 0) < 2 ? 5 : .4); if (need) L.push([need / (2 + far(s.x, s.z)), { key: 'get' + s.def.model, x: s.x, z: s.z, y: top(s), text: it === sim.def.dirty ? `Recolha: ${name(it)}` : `Pegue ${name(it)}`, item: it }]); }
  }
  L.sort((a, b) => b[0] - a[0]); return L[0]?.[1] ?? null;
}
