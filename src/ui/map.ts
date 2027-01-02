import { bizById } from '../data/businesses';
import { AVES, BLOCKS, BOUTIQUE, BOUTIQUE_NAME, COURT, D, FOUNTAIN, FRONTS, HOUSES, LOTS, PARK, PLOTS, PROPS, ROAD, SAND, SEA, SPOTS, SQUARE, W, plotOf, type Plot, type Rect } from '../data/city';
import { homeById } from '../data/homes';
import { glyph } from './glyphs';

/** Name of a lot, a home, a building of homes or a spot of the town. */
export const placeName = (id: string): string => { const [k, a] = id.split(':'); if (k === 'lot') return placeName(a); if (k === 'spot') return SPOTS.find(s => s.id === a)?.name ?? 'Cidade'; if (k === 'home') return homeById(a)?.name ?? PLOTS.find(p => p.id === id)?.name ?? 'Casa'; return id === BOUTIQUE ? BOUTIQUE_NAME : bizById(id).name; };
/** Same navy blue as the front of the shop. */
const SHOP_COLOR = '#34506e';
export const placeColor = (id: string): string => { const [k, a] = id.split(':'); if (k === 'lot') return placeColor(a); if (k === 'spot') return SPOTS.find(s => s.id === a)?.color ?? '#3f9fd8'; if (k === 'home') return '#7a63c9'; return id === BOUTIQUE ? SHOP_COLOR : bizById(id).theme.accent; };
export { plotOf };
const r = ({ x0, z0, x1, z1 }: Rect, c: string, rx = 0, more = '') => `<rect x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}" rx="${rx}" fill="${c}" ${more}/>`;
/** The town from above, drawn from the same numbers as the 3D scene. */
export function townSvg(open: (id: string) => boolean, mine: (b: string) => boolean = () => false) {
  const road = '#8b93a6', walk = '#efe3d2', line = `stroke="#ffffffaa" stroke-width=".22" stroke-dasharray="1.400 1.400"`; let s = r({ x0: -30, z0: -30, x1: W + 30, z1: D + 30 }, '#a9dd8a') + r({ x0: -30, z0: SAND - 1.700, x1: W + 30, z1: D + 30 }, '#fbe3a6') + r({ x0: -30, z0: SEA - .4, x1: W + 30, z1: D + 30 }, '#6fd0ee');
  for (const a of AVES) s += r({ x0: a - ROAD.walk, z0: -30, x1: a + ROAD.walk, z1: FRONTS[2] + ROAD.to + 2 }, walk); for (const f of FRONTS) s += r({ x0: -30, z0: f, x1: W + 30, z1: f + ROAD.to + 2 }, walk); for (const a of AVES) s += r({ x0: a - ROAD.half, z0: -30, x1: a + ROAD.half, z1: FRONTS[2] + ROAD.to }, road); for (const f of FRONTS) s += r({ x0: -30, z0: f + ROAD.from, x1: W + 30, z1: f + ROAD.to }, road);
  for (const a of AVES) s += `<path d="M${a} -30V${FRONTS[2] + ROAD.from}" ${line}/>`; for (const f of FRONTS) s += `<path d="M-30 ${f + (ROAD.from + ROAD.to) / 2}H${W + 30}" ${line}/>`;
  s += r(SQUARE, '#f4d7b0', 1) + `<circle cx="${FOUNTAIN.x}" cy="${FOUNTAIN.z}" r="2.100" fill="#7fd4f0" stroke="#fff" stroke-width=".5"/>` + r(PARK, '#8fd07a', 1) + r(COURT, '#e98a5b', .4, 'stroke="#fff" stroke-width=".35"') + `<path d="M${(COURT.x0 + COURT.x1) / 2} ${COURT.z0}V${COURT.z1}" stroke="#fff" stroke-width=".3"/>`; for (const h of HOUSES) s += r(h, '#d9b9a2', .5) + r({ ...h, z1: (h.z0 + h.z1) / 2 }, '#c99d86', .5);
  for (const p of PROPS) { if (/^(tree|ipe|treeround|palm)$/.test(p.m)) s += `<circle cx="${p.x}" cy="${p.z}" r="1" fill="#5fb35c"/>`; if (p.m === 'parasol') s += `<circle cx="${p.x}" cy="${p.z}" r=".9" fill="#ff7d6b"/>`; }
  for (const l of PLOTS) { const o = mine(l.id); s += r(l, o ? '#8f78dc' : '#efe8ff', .8, `stroke="${o ? '#fff' : '#8f78dc'}" stroke-width=".5"`); }
  for (const l of LOTS) { const o = open(l.id), c = placeColor(l.id); s += r(l, o ? c : '#fff8ea', .8, o ? 'stroke="#fff" stroke-width=".5"' : `stroke="${c}" stroke-width=".5" stroke-dasharray="1 .7"`); } return s;
}
/** Whole map with a pin for every place: businesses, homes and spots to enjoy. Wider than a phone, so it slides sideways. */
export interface MapInfo { open(id: string): boolean; can(id: string): boolean; pic(id: string): string; /** homes of the player by building */ mine(building: string): string[]; main: string; me: { x: number; z: number }; }
export function mapView(o: MapInfo) {
  const y0 = -7, h = D + 3 - y0, at = (x: number, z: number) => `left:${(x / W * 100).toFixed(2)}%;top:${((z - y0) / h * 100).toFixed(2)}%`, lot = (l: Plot | typeof LOTS[number]) => at(l.door, l.plaza ? l.front : l.front - 1.5);
  return `<div class="map"><div class="mapin" style="aspect-ratio:${W}/${h}"><svg viewBox="0 ${y0} ${W} ${h}" aria-hidden="true">${townSvg(o.open, b => !!o.mine(b).length)}</svg>${SPOTS.map(p => `<button class="pin sp" style="${at(p.x, p.z)};--a:${p.color}" data-a="travel:spot:${p.id}" aria-label="Ir até ${p.name}">${glyph(p.icon)}</button>`).join('')}${PLOTS.map(l => { const m = o.mine(l.id), destination = m.includes(o.main) ? o.main : m.length === 1 ? m[0] : ''; return `<button class="pin ho ${m.length ? m.includes(o.main) ? 'main' : 'own' : ''}" style="${lot(l)}" data-a="travel:${destination ? 'home:' + destination : l.id}" aria-label="Ir até ${destination ? placeName('home:' + destination) : l.name}">${glyph('home')}</button>`; }).join('')}${LOTS.map(l => `<button class="pin ${o.open(l.id) ? '' : o.can(l.id) ? 'can' : 'sale'}" style="${lot(l)};--a:${placeColor(l.id)}" data-a="travel:lot:${l.id}" aria-label="Ir até ${placeName(l.id)}"><img alt="" src="${o.pic(l.id)}"></button>`).join('')}<span class="you" style="${at(o.me.x, o.me.z)}"></span></div></div>`;
}
/** Shows the player in the middle of a map that was just added to the page. */
export const centerMap = (box: HTMLElement) => { const m = box.querySelector<HTMLElement>('.map'), y = box.querySelector<HTMLElement>('.you'); if (m && y) m.scrollLeft = y.offsetLeft - m.clientWidth / 2; };
/** Round map in the corner. It turns like the camera, so up on the map is up on the screen. */
export class MiniMap {
  el = document.createElement('button'); private svg: SVGSVGElement; private key = '';
  constructor() { this.el.className = 'mini'; this.el.dataset.a = 'phone:mapa'; this.el.setAttribute('aria-label', 'Mapa da cidade'); this.el.innerHTML = `<svg viewBox="0 0 ${W} ${D}"></svg><i></i>`; this.svg = this.el.querySelector('svg')!; }
  update(x: number, z: number, yaw: number, open: (id: string) => boolean, mine: (b: string) => boolean) { const key = LOTS.map(l => +open(l.id)).join('') + PLOTS.map(l => +mine(l.id)).join(''); if (key !== this.key) { this.key = key; this.svg.innerHTML = `<g>${townSvg(open, mine)}</g>`; } this.svg.setAttribute('viewBox', '-19 -19 38 38'); this.svg.firstElementChild!.setAttribute('transform', `rotate(45) translate(${-x} ${-z})`); (this.el.lastElementChild as HTMLElement).style.transform = `rotate(${(Math.PI - yaw) * 180 / Math.PI + 45}deg)`; }
}
