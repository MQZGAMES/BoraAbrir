import { type HomeDef, type RoomDef } from '../data/homes';

const FILL: Record<string, string> = { sala: '#ffe9c4', quarto: '#dfe3ff', suite: '#dfe3ff', cozinha: '#ffd9c7', banho: '#cfeef2', escritorio: '#e4dcf7', varanda: '#e2efc9', terraco: '#e2efc9', jardim: '#c5e8ab', quintal: '#c5e8ab', deck: '#ecd2a8', praia: '#fbe6b2', garagem: '#dcdfe5' };
/** Parts of a wall that are left after the door openings on it are taken out. */
function cuts(a: number, b: number, holes: [number, number][]) { let L: [number, number][] = [[a, b]]; for (const [c, w] of holes) L = L.flatMap(([s, e]) => c + w / 2 <= s || c - w / 2 >= e ? [[s, e]] : [[s, c - w / 2], [c + w / 2, e]]) as [number, number][]; return L.filter(([s, e]) => e - s > .05); }
/** Floor plan of a home as an <svg>, drawn from the same rooms the 3D scene is built from. */
export function planSvg(h: HomeDef) {
  const same = (a: RoomDef, b: RoomDef) => a.id === b.id && a.name === b.name, seen = new Set<string>(); let floor = '', walls = '', text = '';
  for (const q of h.rooms) { const [x0, z0, x1, z1] = q.r; floor += `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" fill="${FILL[q.id.replace(/\d+$/, '')] ?? (q.out ? '#d5eabc' : '#f6e6cf')}"/>`; }
  for (const [x0, z0, x1, z1] of h.pools ?? []) floor += `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" rx=".35" fill="#63c9ea" stroke="#fff" stroke-width=".16"/>`;
  for (const q of h.rooms) {
    const [x0, z0, x1, z1] = q.r, out = q.out, w = out ? .07 : .17, c = out ? '#8fae76' : '#5b3b4c';
    for (const [hor, at, a, b] of [[1, z0, x0, x1], [1, z1, x0, x1], [0, x0, z0, z1], [0, x1, z0, z1]] as [number, number, number, number][]) {
      const holes: [number, number][] = h.doors.filter(([x, z]) => Math.abs((hor ? z : x) - at) < .2).map(([x, z, n]) => [hor ? x : z, n]);
      for (const o of h.rooms) if (o !== q && same(o, q)) { const r = o.r; if (hor && (Math.abs(r[1] - at) < .01 || Math.abs(r[3] - at) < .01)) holes.push([(r[0] + r[2]) / 2, r[2] - r[0]]); if (!hor && (Math.abs(r[0] - at) < .01 || Math.abs(r[2] - at) < .01)) holes.push([(r[1] + r[3]) / 2, r[3] - r[1]]); }
      for (const [s, e] of cuts(a, b, holes)) walls += `<path d="${hor ? `M${s} ${at}H${e}` : `M${at} ${s}V${e}`}" stroke="${c}" stroke-width="${w}"/>`;
    }
  }
  const size = Math.max(.42, h.W * .036); for (const q of h.rooms) { const key = q.id + q.name; if (seen.has(key)) continue; seen.add(key); const big = h.rooms.filter(o => same(o, q)).sort((a, b) => (b.r[2] - b.r[0]) * (b.r[3] - b.r[1]) - (a.r[2] - a.r[0]) * (a.r[3] - a.r[1]))[0].r, w = big[2] - big[0], d = big[3] - big[1], up = d > w * 1.5 && q.name.length * size * .55 > w, s = Math.min(size, (up ? d : w) * 1.65 / q.name.length), x = (big[0] + big[2]) / 2, z = (big[1] + big[3]) / 2; text += `<text x="${x}" y="${z}" font-size="${s.toFixed(2)}" text-anchor="middle" dominant-baseline="central" ${up ? `transform="rotate(-90 ${x} ${z})"` : ''}>${q.name}</text>`; }
  return `<svg viewBox="-.5 -.5 ${h.W + 1} ${h.D + 1.7}" role="img" aria-label="Planta: ${h.name}" font-family="Baloo 2,sans-serif" font-weight="700" fill="#5b3b4c">${floor}<g fill="none" stroke-linecap="square">${walls}</g>${text}<path d="M${h.door} ${h.D + .95}l-.42 .02.42-.6.42.6z" fill="#e8483f"/></svg>`;
}
