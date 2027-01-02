import { BUSINESSES, bizById } from '../data/businesses';
import { ITEM, STYLES, type Item } from '../data/catalog';
import { HOMES, homeById } from '../data/homes';
import { ITEMS } from '../data/items';
import { CASH, type Cash, type Tx } from '../data/money';
import { EQUIP_MAX, OWNER, TEAM } from '../data/progress';
import { SHAPES } from '../data/shapes';
import type { BusinessDef, StationDef, UnlockDef } from '../data/types';
import { wearById } from '../data/wardrobe';
import { type Game, fmt } from '../sim/game';
/** Everything the phone works out or draws from numbers. No page here: the tests read it without a browser. */

/* ───── words ───── */
export const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const plural = (n: number, one: string, many: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`;
/** Money with its sign: "+1.200", "−45,2 mil". */
export const signed = (n: number) => (n < 0 ? '−' : '+') + fmt(Math.abs(n));
/** Money a minute: small values keep one decimal place. */
export const rate = (n: number) => n > 0 && n < 9.95 ? (Math.round(n * 10) / 10).toString().replace('.', ',') : fmt(n);
export const pct = (k: number) => `${Math.round(k * 100)}%`;
export const metres = (n: number) => n.toFixed(2).replace(/0$/, '').replace(/\.0?$/, '').replace('.', ',');
/** Length of time in minutes: "8 min", "1 h 20", "3 dias". */
export const span = (m: number) => { if (!Number.isFinite(m)) return 'muito tempo'; m = Math.ceil(m); if (m < 60) return `${Math.max(1, m)} min`; const h = Math.floor(m / 60); return h < 24 ? `${h} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : h < 24 * 60 ? plural(Math.round(h / 24), 'dia', 'dias') : 'muito tempo'; };
/** How long ago, in seconds of play. */
export const ago = (s: number) => s < 60 ? 'agora' : s < 3600 ? `há ${Math.floor(s / 60)} min` : s < 86400 ? `há ${Math.floor(s / 3600)} h` : `há ${plural(Math.floor(s / 86400), 'dia', 'dias')}`;
/** Text without accents or capitals, for searching. */
export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** What a line of the statement was about. */
export function refName(t: Tx): string {
  const r = t.r; if (!r) return ''; const b = BUSINESSES.find(x => x.id === r), h = HOMES.find(x => x.id === r);
  if (b && CASH[t.c].side === 'biz') return b.name; if (t.c === 'dono') return OWNER.find(o => o.id === r)?.name ?? ''; if (t.c === 'roupas') return wearById(r)?.name ?? ''; return ITEM.get(r)?.name ?? h?.name ?? b?.name ?? '';
}
export const styleNames = (i: Item) => i.style.map(s => STYLES[s]).join(', ');

/* ───── money now ───── */
/** Profit per minute of a business right now, counting whether the player is there. */
export const incomeNow = (g: Game, id: string, at = '') => { const b = g.s.biz[id]; return !b.open ? 0 : at === id ? b.rate * (1 + b.branches * .2) : g.passive(id); };
/** Cash resting in a business. What is on its counters can only be taken from afar when the player is not there. */
export const pending = (g: Game, id: string, at = '') => { const b = g.s.biz[id]; let n = b.till; if (at !== id) for (const k in b.cash) n += b.cash[k]; return n; };
/** The till of a business without a manager holds two hours of sales. */
export const tillMax = (g: Game, id: string) => g.hasManager(id) ? 0 : g.passive(id) * 120;
export const rents = (g: Game) => HOMES.reduce((a, h) => a + (g.s.homes[h.id]?.let ? g.rent(h.id) : 0), 0);
export const totalNow = (g: Game, at = '') => BUSINESSES.reduce((a, d) => a + incomeNow(g, d.id, at), 0) + rents(g) + g.yield;
export const openBiz = (g: Game) => BUSINESSES.filter(d => g.s.biz[d.id].open);
/** Profit per minute of each business with everything built and the player there, measured by scripts/balance.sh. */
export const POTENTIAL: Record<string, number> = { cart: 750, burger: 3900, bakery: 20000, beach: 25000, market: 140000, cafe: 200000, pizza: 3.5e6, restaurant: 18e6 };
/** Dearer things than this share of the balance ask for a confirmation. */
export const heavy = (g: Game, price: number) => price > g.s.money * .3;

/* ───── people ───── */
export const ROLE: Record<string, string> = { cashier: 'Atendente', runner: 'Ajudante', waiter: 'Garçom', cleaner: 'Limpeza', cook: 'Cozinheiro', manager: 'Gerente' };
export const roleName = (d: BusinessDef, r: string) => (d.roles as Record<string, string>)[r] ?? ROLE[r];
/** People at work: the original team plus whoever the player hired. */
export const staffOf = (g: Game, id: string) => { const d = bizById(id), b = g.s.biz[id]; return [...d.unlocks.filter(u => u.hire && b.done.includes(u.id)).map(u => ({ id: u.id, role: u.hire!.role as string })), ...(b.lay?.staff ?? []).map(s => ({ id: s.id, role: (b.lay!.jobs[s.id] ?? s.role) as string }))]; };

/* ───── production and demand ───── */
export interface Flow { item: string; model: string; /** units a minute */ make: number; want: number; have: number; cap: number; }
/** Stations standing in a shop, copies included. */
export const stationsOf = (g: Game, id: string): StationDef[] => { const d = bizById(id), b = g.s.biz[id], L = b.lay, base = [...d.start, ...d.unlocks.filter(u => u.add && b.done.includes(u.id)).map(u => u.add!)], out = base.filter(s => !L?.off.includes(s.id)); for (const e of L?.extra ?? []) { const s = base.find(x => x.id === e.of); if (s && !L!.off.includes(e.id)) out.push({ ...s, id: e.id }); } return out; };
/** What a shop can make of each product compared with what its customers ask for. An estimate from the same numbers the shop runs on. */
export function flows(g: Game, id: string): Flow[] {
  const d = bizById(id), b = g.s.biz[id], S = stationsOf(g, id), items = g.sellable(id), done = b.done.length, p = done / d.unlocks.length, lv = (s: StationDef) => g.eq(s.model, id), cooks = new Set(d.unlocks.filter(u => u.hire?.role === 'cook' && b.done.includes(u.id)).map(u => u.hire!.at));
  const people = 60 / d.spawn * (1 + done * .05) * (1 + g.team('market', id) * .09), kinds = d.mode === 'table' ? 1.2 : 1 + Math.max(0, Math.min(d.mode === 'shelf' ? 3.4 : 2.6, items.length) - 1) / 2, each = d.mode === 'counter' ? 1 + p * 1.1 : 1.1;
  return items.map(item => {
    const all = S.filter(s => s.make?.out === item); let make = 0, have = 0, cap = 0;
    for (const s of all) { const m = s.make!; make += m.truck ? (m.cap ?? 6) * 60 / (d.truck?.every ?? 60) : (m.n ?? 1) * 60 / m.time * (1 + (lv(s) - 1) * .16) * (cooks.has(s.id) ? 1.6 : 1); cap += (m.cap ?? 6) + (lv(s) - 1) * (m.truck ? 2 : 1); have += b.stock[s.id]?.[item] ?? 0; }
    for (const s of S) if (s.holds?.includes(item)) { cap += (s.cap ?? 8) + (lv(s) - 1) * 2; have += b.stock[s.id]?.[item] ?? 0; }
    return { item, model: all[0]?.model ?? '', make, want: people * kinds * each / items.length, have: Math.min(have, cap), cap };
  });
}
/** Share of the orders a shop can serve, 0…1. */
export const served = (f: Flow[]) => { const w = f.reduce((a, x) => a + x.want, 0); return w ? f.reduce((a, x) => a + Math.min(x.want, x.make), 0) / w : 1; };
/** How full the stock is, 0…1. */
export const stockOf = (f: Flow[]) => { const c = f.reduce((a, x) => a + x.cap, 0); return c ? f.reduce((a, x) => a + x.have, 0) / c : 0; };

/* ───── attention points ───── */
export interface Alert { biz: string; kind: 'till' | 'warn' | 'manager' | 'office' | 'make' | 'stock' | 'market'; /** 2 urgent, 1 worth doing, 0 an idea */ lv: 0 | 1 | 2; icon: string; title: string; text: string; /** tap that solves it */ act: string; fix: string; cost?: number; }
/** What deserves attention in a business, most urgent first, each with the tap that solves it. */
export function alerts(g: Game, id: string, at = ''): Alert[] {
  const d = bizById(id), b = g.s.biz[id], out: Alert[] = []; if (!b.open) return out; const here = at === id, free = g.available(id), add = (a: Omit<Alert, 'biz'>) => out.push({ biz: id, ...a });
  const cap = tillMax(g, id), full = cap > 0 ? b.till / cap : 0; if (full >= .8 && b.till >= 1) add({ kind: 'till', lv: 2, icon: 'till', title: full >= .99 ? 'Caixa cheio' : 'Caixa quase cheio', text: full >= .99 ? 'As vendas pararam de somar.' : 'Logo as vendas param de somar.', act: `bank.collect:${id}`, fix: 'Recolher' });
  for (const w of here ? [] : b.warn ?? []) add({ kind: 'warn', lv: 2, icon: 'alert', title: 'Algo fora do lugar', text: w.replace(/<[^>]+>/g, ''), act: `biz.go:${id}`, fix: 'Arrumar' });
  const boss = g.hasManager(id), mgr = g.managerCost(id); if (!boss && b.done.length > 3) add({ kind: 'manager', lv: 1, icon: 'case', title: 'Sem gerente', text: 'Longe de você, rende só 10%.', act: `biz.manager:${id}`, fix: 'Contratar', cost: mgr });
  const desk = boss && !g.hasOffice(id) ? free.find(u => u.id === 'desk') : undefined; if (desk) add({ kind: 'office', lv: 1, icon: 'pc', title: 'Falta o escritório', text: 'Com ele, rende 60% sem você.', act: here ? '' : `biz.order:${id}:desk`, fix: 'Montar', cost: g.owes(desk, id) });
  const F = flows(g, id), low = F.filter(f => f.make < f.want * .8).sort((a, c) => a.make / a.want - c.make / c.want)[0], lv = low ? g.eq(low.model, id) : 0; if (low && lv < EQUIP_MAX && b.done.length > 2) { const c = g.equipCost(low.model, id); add({ kind: 'make', lv: low.make < low.want * .5 ? 1 : 0, icon: 'machine', title: `Falta ${ITEMS[low.item].name.toLowerCase()}`, text: `A produção atende ${pct(low.make / low.want)} dos pedidos.`, act: `biz.equip:${id}:${low.model}`, fix: 'Melhorar', cost: c }); }
  const run = free.find(u => u.hire && u.hire.role !== 'manager'); if (run && !here && F.length && stockOf(F) >= .92) add({ kind: 'stock', lv: 1, icon: 'stock', title: 'Estoque cheio', text: 'Falta gente para servir tudo.', act: `biz.order:${id}:${run.id}`, fix: 'Contratar', cost: g.owes(run, id) });
  const mk = TEAM.find(u => u.id === 'market')!; if (!low && g.team('market', id) < mk.max && b.done.length > 5) add({ kind: 'market', lv: 0, icon: 'horn', title: 'Dá para atender mais', text: 'Sobra produção: chame clientes.', act: `biz.team:${id}:market`, fix: 'Divulgar', cost: g.ucost(mk, 'team', id) });
  return out.sort((a, c) => c.lv - a.lv);
}
/** Model of a station in the colours of its own business. */
export const stationModel = (d: BusinessDef, m: string) => m === 'counter3' || m === 'window3' ? `${m}@${d.theme.counter}` : m === 'table' || m === 'table4' ? `${m}@${d.theme.set}` : m;
/** Icon of a construction: what it adds, who it hires or the room it opens. */
export const unlockIcon = (u: UnlockDef) => u.hire ? u.hire.role === 'manager' ? 'case' : 'user' : u.grow ? 'area' : u.id === 'desk' ? 'pc' : 'hammer';
export const stationLabel = (m: string) => SHAPES[m.split('@')[0]]?.label ?? 'Equipamento';
/** The cheapest business that is not open yet. */
export const nextBiz = (g: Game) => BUSINESSES.filter(d => !g.s.biz[d.id].open).sort((a, b) => a.open - b.open)[0];
/** Everything standing in homes and shops: item, place and how many. */
export const inUse = (g: Game) => [...HOMES.filter(h => g.s.homes[h.id]).map(h => ({ kind: 'home' as const, id: h.id, name: h.name, items: g.s.homes[h.id].items })), ...openBiz(g).map(d => ({ kind: 'biz' as const, id: d.id, name: d.name, items: g.s.biz[d.id].lay?.items ?? [] }))].map(p => { const m = new Map<string, number>(); for (const i of p.items) { const k = i.i + ':' + i.c; m.set(k, (m.get(k) ?? 0) + 1); } return { ...p, items: [...m].map(([k, n]) => ({ i: k.split(':')[0], c: +k.split(':')[1], n })).sort((a, b) => ITEM.get(b.i)!.price - ITEM.get(a.i)!.price) }; });
export const stock = (g: Game) => Object.entries(g.s.inv).map(([k, n]) => ({ i: k.split(':')[0], c: +k.split(':')[1], n })).filter(x => ITEM.has(x.i)).sort((a, b) => ITEM.get(b.i)!.price - ITEM.get(a.i)!.price);
export const homeKind = (id: string) => homeById(id).up || /Flat|Apart|Cobertura/.test(homeById(id).kind) ? 'ap' : 'casa';

/* ───── charts ───── */
const f1 = (n: number) => Math.round(n * 10) / 10;
/** Smooth line through points that never overshoots them. */
export function smooth(P: [number, number][]) {
  if (P.length < 2) return P.length ? `M${f1(P[0][0])} ${f1(P[0][1])}` : ''; const n = P.length, d: number[] = [], m: number[] = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0] || 1));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  let s = `M${f1(P[0][0])} ${f1(P[0][1])}`; for (let i = 0; i < n - 1; i++) { const h = (P[i + 1][0] - P[i][0]) / 3; s += `C${f1(P[i][0] + h)} ${f1(P[i][1] + m[i] * h)} ${f1(P[i + 1][0] - h)} ${f1(P[i + 1][1] - m[i + 1] * h)} ${f1(P[i + 1][0])} ${f1(P[i + 1][1])}`; } return s;
}
/** Round values for a vertical scale. */
export function ticks(max: number, n = 3) { if (max <= 0) return [0]; const raw = max / n, e = Math.pow(10, Math.floor(Math.log10(raw))), k = raw / e, step = (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * e, out = []; for (let v = 0; v <= max * 1.001; v += step) out.push(v); return out; }
/** Points of a history on a drawing of w×h. */
export const plot = (v: number[], w: number, h: number, top = 8, lo = Math.min(...v), hi = Math.max(...v)): [number, number][] => { const r = hi - lo || 1; return v.map((n, i) => [v.length < 2 ? w / 2 : i / (v.length - 1) * w, hi === lo ? h * .55 : h - 4 - (n - lo) / r * (h - 4 - top)]); };
/** Area chart that fills its box. Finger or mouse over it reads each value (see Phone.scrub). `step` is the time between points in minutes. */
export function area(v: number[], c: string, o: { h?: number; step?: number; unit?: string; id?: string } = {}) {
  const h = o.h ?? 150, w = 320; if (v.length < 2) return `<div class="p-nochart" style="height:${h * .7}px"><span>O gráfico nasce em alguns minutos de jogo</span></div>`;
  const hi = Math.max(...v) * 1.02, lo = Math.min(...v) > hi * .55 ? Math.min(...v) * .96 : 0, P = plot(v, w, h, 12, lo, hi), line = smooth(P), id = 'g' + (o.id ?? '') + c.slice(1), T = ticks(hi - lo).map(t => t + lo).filter(t => t <= hi);
  return `<div class="p-chart" data-vals="${v.map(n => Math.round(n)).join(',')}" data-step="${o.step ?? 5}" data-unit="${o.unit ?? ''}" style="--c:${c};height:${h}px"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".38"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>${T.map(t => { const y = f1(h - 4 - (t - lo) / (hi - lo) * (h - 16)); return `<path class="p-gl" d="M0 ${y}H${w}"/>`; }).join('')}<path d="${line}L${w} ${h}L0 ${h}z" fill="url(#${id})"/><path d="${line}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><i class="p-end" style="top:${f1(P[P.length - 1][1] / h * 100)}%"></i><span class="p-ax">${T.length > 1 ? `<b style="top:${f1((h - 4 - (T[T.length - 1] - lo) / (hi - lo) * (h - 16)) / h * 100)}%">${fmt(T[T.length - 1])}</b>` : ''}</span><div class="p-tip" hidden><b></b><small></small></div></div><div class="p-xax"><span>há ${span((v.length - 1) * (o.step ?? 5))}</span><span>agora</span></div>`;
}
/** Tiny line without axes. */
export const spark = (v: number[], c: string, w = 84, h = 30) => { const p = plot(v.length > 1 ? v : [v[0] ?? 0, v[0] ?? 0], w - 6, h, 4).map(([x, y]) => [x + 3, y] as [number, number]), e = p[p.length - 1]; return `<svg class="p-spark" viewBox="0 0 ${w} ${h}" style="width:${w}px;height:${h}px" aria-hidden="true"><path d="${smooth(p)}" fill="none" stroke="${c}" stroke-width="2.500" stroke-linecap="round"/><circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="3.200" fill="${c}"/></svg>`; };
export interface Part { name: string; n: number; c: string; icon?: string; sub?: string; }
/** One bar split into coloured parts. */
export const split = (parts: Part[]) => { const t = parts.reduce((a, p) => a + p.n, 0) || 1; return `<div class="p-split" role="img" aria-label="${parts.map(p => `${p.name} ${pct(p.n / t)}`).join(', ')}">${parts.filter(p => p.n / t > .004).map(p => `<i style="flex:${Math.max(.012, p.n / t).toFixed(4)};background:${p.c}"></i>`).join('')}</div>`; };
/** Ring chart with its parts separated by a small gap. */
export function donut(parts: Part[], mid: string, size = 168) { const t = parts.reduce((a, p) => a + p.n, 0) || 1, r = 42, L = 2 * Math.PI * r; let at = 0; return `<div class="p-donut" style="width:${size}px;height:${size}px"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" fill="none" stroke="#f1e6d4" stroke-width="12"/>${parts.filter(p => p.n > 0).map(p => { const k = p.n / t, g = parts.filter(x => x.n > 0).length > 1 ? 1.6 : 0, s = `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${p.c}" stroke-width="12" stroke-dasharray="${f1(Math.max(.6, k * L - g))} ${f1(L)}" stroke-dashoffset="${f1(-at * L)}" transform="rotate(-90 50 50)"/>`; at += k; return s; }).join('')}</svg><span>${mid}</span></div>`; }
/** Groups of the net worth in their colours. */
export const worthParts = (g: Game): Part[] => { const w = g.worth(); return [{ name: 'Conta e caixas', n: w.cash, c: '#2bb673', icon: 'cash' }, { name: 'Poupança', n: w.fund, c: '#f3a81c', icon: 'pig' }, { name: 'Negócios', n: w.biz, c: '#5b6cf0', icon: 'store' }, { name: 'Imóveis', n: w.homes, c: '#1f9fce', icon: 'homes' }, { name: 'Móveis', n: w.stuff, c: '#e0699b', icon: 'sofa' }]; };
/** Totals by category of one side of the account, money in first, biggest first. */
export const flowBy = (g: Game, side: 'biz' | 'me' | 'all') => (Object.entries(g.s.flow) as [Cash, number][]).filter(([c, n]) => (side === 'all' || CASH[c].side === side) && c !== 'guarda' && c !== 'resgate' && Math.abs(n) >= 1).map(([c, n]) => ({ cat: c, name: CASH[c].name, c: CASH[c].c, icon: CASH[c].icon, n })).sort((a, b) => b.n - a.n || 0);
/** Pieces of a model in storage that can be sold. What came with the first flat was not bought and has no price. */
export const sellable = (g: Game, i: string) => { let n = 0; for (const k in g.s.inv) if (k.split(':')[0] === i) n += g.s.inv[k]; return Math.max(0, Math.min(n, g.count(i) - (g.s.heir[i] ?? 0))); };
