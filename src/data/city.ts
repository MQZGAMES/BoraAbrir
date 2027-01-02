import { HOMES } from './homes';
/** The town: one street grid, four blocks wide and three rows deep, with the beach at the end. Everything is described here; the simulation, the 3D scene and the map read the same numbers. */
export interface Rect { x0: number; z0: number; x1: number; z1: number; }
/** A place the player can walk up to. Every front faces the street at +z. */
export interface Lot extends Rect { id: string; /** x of the door */ door: number; /** z of the façade */ front: number; /** open-air stall, away from the rows of buildings */ plaza?: boolean; /** stands on the beach */ sand?: boolean; }
export interface Prop { m: string; x: number; z: number; ry?: number; s?: number; y?: number; /** radius of the obstacle; omit for scenery you can walk over */ r?: number; }
export interface House extends Rect { floors: number; wall: string; roof: string; door: string; style: number; }

export const W = 136, D = 75, EDGE = { x0: 1.1, x1: 134.9, z0: 7, z1: 73.2 };
/** z of the façades of each row. From there: pavement 3, road 5, pavement 2, gardens 3. */
export const FRONTS = [13, 33, 53], AVES = [32, 64, 96];
/** The last block is residential: the homes for sale are there. */
export const BLOCKS: [number, number][] = [[4, 28], [36, 60], [68, 92], [100, 132]];
export const ROAD = { from: 3, to: 8, /** half width of an avenue road */ half: 2.5, /** …and of its pavement */ walk: 4 };
export const BOUTIQUE = 'boutique', BOUTIQUE_NAME = 'Loja Bem Vestir';
const lot = (id: string, x0: number, x1: number, row: number, deep = 7): Lot => ({ id, x0, x1, z0: FRONTS[row] - deep, z1: FRONTS[row], door: (x0 + x1) / 2, front: FRONTS[row] });
export const LOTS: Lot[] = [
  { id: 'cart', x0: 50.4, x1: 56.2, z0: 28.6, z1: 30.2, door: 52, front: 30.2, plaza: true },
  lot('burger', 15.6, 27.6, 1), lot('bakery', 36.4, 47.4, 2), lot('market', 5, 19, 0), lot('cafe', 69, 80, 2), lot('pizza', 47.4, 59.4, 0), lot('restaurant', 72, 87, 0), lot(BOUTIQUE, 68.6, 80.6, 1),
  { id: 'beach', x0: 44, x1: 53, z0: 65.6, z1: 68.6, door: 48.5, front: 68.6, plaza: true, sand: true },
];
export const lotById = (id: string) => LOTS.find(l => l.id === id)!;
/** Buildings with homes of the player or for sale. One building may hold several of them. */
export interface Plot extends Lot { at: string; homes: string[]; name: string; }
const plot = (at: string, name: string, x0: number, x1: number, front: number, deep = 7, door = 0): Plot => ({ id: 'home:' + at, at, name, homes: HOMES.filter(h => h.at === at).map(h => h.id), x0, x1, z0: front - deep, z1: front, door: (x0 + x1) / 2 + door, front });
export const PLOTS: Plot[] = [
  plot('ipe', 'Edifício Ipê', 47.8, 59.6, FRONTS[2], 6.6), plot('torre', 'Torre Mirante', 100.5, 113, FRONTS[0], 8), plot('mansao', 'Mansão Imperial', 113.8, 131.8, FRONTS[0], 11), plot('luxo', 'Villa Horizonte', 100.3, 115.8, FRONTS[1]), plot('jardim', 'Casa das Flores', 116.9, 131.4, FRONTS[1]),
  plot('pequena', 'Casa da Ladeira', 100.4, 110.4, FRONTS[2]), plot('piscina', 'Casa Azul', 111.3, 123.8, FRONTS[2]), { ...plot('praia', 'Refúgio do Mar', 108, 120, 70.4, 5), plaza: true, sand: true },
];
export const plotOf = (home: string) => PLOTS.find(p => p.homes.includes(home))!;
/** Places to spend time at, also on the map and in the phone. */
export const SPOTS: { id: string; name: string; text: string; icon: string; color: string; x: number; z: number }[] = [
  { id: 'praca', name: 'Praça do Chafariz', text: 'Sente à sombra e faça um pedido', icon: 'star', color: '#e08a3c', x: 43, z: 31.1 }, { id: 'praia', name: 'Praia', text: 'Guarda-sóis, espreguiçadeiras e mar', icon: 'sun', color: '#12a5b8', x: 36.6, z: 71.4 },
  { id: 'quadra', name: 'Quadra do bairro', text: 'Bancos ao lado do jogo da turma', icon: 'target', color: '#3fae5f', x: 11, z: 54.6 }, { id: 'parque', name: 'Parque dos Balanços', text: 'Balanços, bancos e sombra', icon: 'heart', color: '#d2608f', x: 128.2, z: 54.4 },
];
/** Where the player appears when leaving a place or arriving from the map: a business, `home:<home or building>` or `spot:<id>`. */
export const outside = (id: string) => { const [k, v] = id.split(':'), s = k === 'spot' && SPOTS.find(s => s.id === v); if (s) return { x: s.x, z: s.z }; const l = k === 'home' ? plotOf(v) ?? PLOTS.find(p => p.at === v)! : lotById(k === 'lot' ? v : id) ?? LOTS[0]; return { x: l.door, z: l.front + 2.1 }; };
/** Every building with a door, in one list. */
export const PLACES: Lot[] = [...LOTS, ...PLOTS];
export const SQUARE: Rect = { x0: 36, z0: 23.4, x1: 60, z1: 33 }, FOUNTAIN = { x: 43, z: 28.6, r: 2.1 }, COURT: Rect = { x0: 5.4, z0: 45.4, x1: 16.6, z1: 52.6 }, SAND = 65, SEA = 73.6, PARK: Rect = { x0: 124.6, z0: 45.6, x1: 131.8, z1: 52.8 };

const WALLS = ['#ffd58a', '#ff9f8a', '#9fd8e8', '#b8e0a0', '#f7b8cf', '#d2c0f0', '#fff0d2', '#ffbf6b', '#8fd0c0'], ROOFS = ['#c9694b', '#a85a48', '#7a6a8a', '#4f7f8f', '#b87a4a'], DOORS = ['#3f8fe0', '#e8483f', '#37874a', '#8a63d2', '#8a5a37'];
/** Neighbours fill whatever the businesses leave free. */
export const HOUSES: House[] = [];
{
  let n = 3; const pick = <T,>(a: T[]) => a[(n = n * 7 + 5) % 97 % a.length];
  BLOCKS.forEach(([a, b], c) => FRONTS.forEach((f, r) => {
    if (c === 3 || c === 1 && r === 1) return; const used: [number, number][] = PLACES.filter(l => !l.plaza && l.front === f && l.x0 >= a && l.x1 <= b).map(l => [l.x0, l.x1]); if (c === 0 && r === 2) used.push([COURT.x0 - .6, COURT.x1 + .6]);
    const free: [number, number][] = []; let x = a; for (const [p, q] of used.sort((m, k) => m[0] - k[0])) { if (p - x > 3.4) free.push([x, p]); x = q; } if (b - x > 3.4) free.push([x, b]);
    for (const [p, q] of free) { const k = Math.max(1, Math.round((q - p) / 5.6)), w = (q - p) / k; for (let i = 0; i < k; i++) { const floors = 1 + (n % 3 > 0 ? 1 : 0), deep = 5.4 + (n % 3) * .6; HOUSES.push({ x0: p + i * w + .16, x1: p + (i + 1) * w - .16, z0: f - deep, z1: f - (n % 2) * .5, floors, wall: pick(WALLS), roof: pick(ROOFS), door: pick(DOORS), style: n % 3 }); } }
  }));
}
/** Trees, lamps and furniture. */
export const PROPS: Prop[] = [];
{
  const clear = (x: number, f: number) => { const l = PLACES.find(l => !l.plaza && l.front === f && Math.abs(l.door - x) < 3); return l ? l.door + (x < l.door ? -3 : 3) : x; };
  const p = (m: string, x: number, z: number, r?: number, ry?: number, s?: number) => PROPS.push({ m, x, z, r, ry, s }), T = ['tree', 'ipe', 'treeround'];
  BLOCKS.forEach(([a, b], c) => FRONTS.forEach((f, r) => {
    for (let x = a + 3.4, i = 0; x < b; x += 8.6, i++) p('streetlamp', clear(x, f), f + 2.72, .14, -Math.PI / 2, .95);
    if (r === 2) return; if (c === 1 && r === 0) return; // the square has its own layout; the last row faces the beach
    for (let x = a + 1.8, i = c + r; x < b - 1; x += 4.1, i++) p(T[i % 3], x, f + 11.9 + (i % 2) * .35, .32, i, .86); for (let x = a + 5.9; x < b - 2; x += 8.2) { p('bench', x, f + 10.5, .62, 0, .92); if (c || r) p('planter', x + 4.1, f + 10.5, .6, 0, .85); }
  }));
  // square
  for (const [x, z, i] of [[37.6, 24.9, 1], [41.6, 24.4, 0], [46.6, 24.6, 2], [56, 24.5, 1], [58.8, 26.8, 0], [37.4, 31.6, 2]] as const) p(T[i], x, z, .34, x, .92); for (const [x, z, ry] of [[40, 27.2, Math.PI / 2], [43, 32, Math.PI], [46.2, 29.4, -Math.PI / 2]] as const) p('bench', x, z, .6, ry, .95); for (const [x, z] of [[38.6, 28.4], [47.6, 31.9], [57.6, 31.9], [49.6, 25]] as const) p('planter', x, z, .6, 0, .9); p('streetlamp', 48.6, 27.4, .14, 0, .95); p('streetlamp', 57.7, 29, .14, 0, .95); p('parasol', 58.2, 29.9, .1, 0, .9);
  // neighbourhood court
  p('goal', COURT.x0 + .5, 49, undefined, Math.PI / 2); p('goal', COURT.x1 - .5, 49, undefined, -Math.PI / 2);
  // seaside
  for (let x = 3.4, i = 0; x < W; x += 7.1, i++) p('palm', x, SAND - .55, .24, i * 1.7, .9 + (i % 3) * .08); for (const x of [13.8, 42, 84.5, 103.4, 127.6]) p('bench', x, 64.1, .6, 0); p('kiosk', 24.5, 67.2, 1.5); p('kiosk', 74.5, 67.2, 1.5);
  for (const [x, z, i] of [[7, 69, 0], [13.5, 70.6, 1], [34, 69.4, 2], [39.5, 71, 0], [56.6, 70.9, 2], [61, 69.1, 0], [84, 69.6, 1], [89.5, 70.9, 2], [97.5, 69.2, 0], [103.4, 70.8, 1], [125.6, 69.4, 2], [131, 70.9, 0]] as const) { p('parasol', x, z, .12, i, 1); p('towel' + i, x + 1.35, z + .3, undefined, .2 * (i - 1)); p('beachchair', x - 1.25, z + .25, .45, .15); } p('surfboards', 29.3, 68.4, .6); p('surfboards', 79.6, 68.2, .6, .3); p('volley', 18.8, 70.2); p('sandcastle', 44.4, 71.8); p('boat', 66.6, 71.2, 1.2, .5);
  // playground of the residential block
  p('i_swing', 126.6, 47.6, 1, 0, 1.1); p('i_swing@#5fa873', 129.9, 47.6, 1, 0, 1.1); p('bench', 126.2, 51.4, .6, Math.PI, .95); p('bench', 130.2, 51.4, .6, Math.PI, .95); p('planter', 128.2, 46.3, .6, 0, .85); p('ipe', 125.2, 46.1, .34, 1, .95); p('treeround', 131.5, 46.2, .34, 2, .9); p('streetlamp', 124.9, 52.2, .14, -Math.PI / 2, .95);
  for (const a of AVES) for (const f of FRONTS) { p('trafficlight', a - 3, f + ROAD.to + .6, .12, Math.PI / 2); p('trafficlight', a + 3, f + ROAD.from - .6, .12, 0); } p('busstop', 21.9, 23.15, undefined, Math.PI); p('c:firehydrant', 46.4, 15.6, .2, 0, 2.4); p('c:firehydrant', 88, 35.6, .2, 0, 2.4); p('c:firehydrant', 24, 55.6, .2, 0, 2.4); p('mailbox', 61, 24.2, .25); p('mailbox', 28.8, 44.3, .25); p('mailbox', 100.4, 44.2, .25); p('c:firehydrant', 131.2, 15.6, .2, 0, 2.4);
}
export const SOLIDS: Rect[] = [
  ...PLACES.map(({ x0, z0, x1, z1 }) => ({ x0, z0, x1, z1 })), ...HOUSES.map(({ x0, z0, x1, z1 }) => ({ x0, z0: Math.min(z0, FRONTS.find(f => f >= z1)! - 7), x1, z1 })), { x0: 20.3, z0: 22.9, x1: 23.5, z1: 23.4 },
  // no way behind the first row
  ...BLOCKS.map(([a, b]) => ({ x0: a, z0: 0, x1: b, z1: 6.2 })), { x0: 0, z0: 0, x1: 3.2, z1: 12.4 }, { x0: W - 3.2, z0: 0, x1: W, z1: 12.4 },
];
export const POSTS: [x: number, z: number, r: number][] = [...PROPS.filter(p => p.r).map(p => [p.x, p.z, p.r!] as [number, number, number]), [FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r]];
/** Pavement lines used by the people of the town. */
export const WALK = { x: [2.4, ...AVES.flatMap(a => [a - 3.3, a + 3.3]), W - 2.4], z: [...FRONTS.flatMap(f => [f + 1.75, f + 9]), 63] };
/** Paths of the cars: they come from outside the town and leave again. */
const E = W + 26, LAST = FRONTS[2];
export const ROUTES: [number, number][][] = [
  ...FRONTS.flatMap(f => [[[E, f + 4.25], [-26, f + 4.25]], [[-26, f + 6.75], [E, f + 6.75]]] as [number, number][][]),
  [[AVES[0] - 1.25, -24], [AVES[0] - 1.25, FRONTS[2] + 4.25], [-26, FRONTS[2] + 4.25]], [[-26, FRONTS[2] + 6.75], [AVES[0] + 1.25, FRONTS[2] + 6.75], [AVES[0] + 1.25, -24]],
  [[AVES[1] - 1.25, -24], [AVES[1] - 1.25, FRONTS[2] + 4.25], [-26, FRONTS[2] + 4.25]], [[E, LAST + 4.25], [AVES[1] + 1.25, LAST + 4.25], [AVES[1] + 1.25, -24]],
  [[AVES[2] - 1.25, -24], [AVES[2] - 1.25, LAST + 4.25], [-26, LAST + 4.25]], [[E, LAST + 4.25], [AVES[2] + 1.25, LAST + 4.25], [AVES[2] + 1.25, -24]],
];
/** Seats, parasols and other things the player can use outside. `k` is stable; `x`, `z`, `yaw`, `y` is where the body goes. */
export interface Fun { k: string; use: 'sit' | 'lounge' | 'parasol' | 'look' | 'swing'; /** position of the thing */ px: number; pz: number; h: number; seats: [x: number, z: number, yaw: number, y: number][]; c?: number; label?: string; say?: string; }
/** Beach chairs already taken by somebody. */
export const taken = (i: number) => i % 2 === 0;
const at = (p: Prop, x: number, z: number): [number, number] => { const a = p.ry ?? 0, s = p.s ?? 1; return [p.x + (x * Math.cos(a) + z * Math.sin(a)) * s, p.z + (z * Math.cos(a) - x * Math.sin(a)) * s]; };
export const FUN: Fun[] = (() => {
  const L: Fun[] = []; let chair = 0, n = 0; for (const p of PROPS) {
    const ry = p.ry ?? 0, k = p.m.split('@')[0]; n++; if (k === 'bench') L.push({ k: 'bench' + n, use: 'sit', px: p.x, pz: p.z, h: .9, seats: [-.42, .42].map(x => [...at(p, x, .08), ry, .04]) });
    if (k === 'beachchair' && !taken(chair++)) L.push({ k: 'chair' + n, use: 'lounge', px: p.x, pz: p.z, h: .8, seats: [[...at(p, 0, .12), ry, .16]] }); if (k === 'i_swing') L.push({ k: 'swing' + n, use: 'swing', px: p.x, pz: p.z, h: 2, label: 'Balançar', say: 'Lá no alto!', seats: [-.34, .34].map(x => [...at(p, x, 0), ry, .06]) });
    if (p.m === 'parasol') L.push({ k: 'parasol' + n, use: 'parasol', px: p.x, pz: p.z, h: 2.3, c: n % 5, seats: [] });
  } L.push({ k: 'fountain', use: 'look', px: FOUNTAIN.x, pz: FOUNTAIN.z, h: 1.7, label: 'Fazer um pedido', say: 'Pedido feito!', seats: [] }); return L;
})();
