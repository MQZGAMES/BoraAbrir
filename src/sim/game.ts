import { startsOn } from './act';
import { BUSINESSES, bizById, stationModels } from '../data/businesses';
import { ITEMS } from '../data/items';
import { isDuty, type BusinessDef, type Role, type UnlockDef } from '../data/types';
import { ITEM } from '../data/catalog';
import { HOMES, homeById } from '../data/homes';
import { CASH, Cash, Tx } from '../data/money';
import { Placed, ShopLay, newLay } from './place';
import { ACHIEVEMENTS, EQUIP_MAX, OWNER, PERKS, Stat, TEAM, UpgradeDef, equipCost, levelNeed } from '../data/progress';
import { FREE, LEGACY, LookSave, WEAR, newLook, readLook, tryOn, wearById } from '../data/wardrobe';

const newBizTotals = () => ({ gross: 0, cogs: 0, wages: 0, tips: 0, rent: 0, away: 0 });
type BizTotals = ReturnType<typeof newBizTotals>;

export interface BizSave {
  open: boolean; done: string[]; paid: Record<string, number>; eq: Record<string, number>; team: Record<string, number>;
  stock: Record<string, Record<string, number>>; cash: Record<string, number>; rate: number; served: number; earned: number; branches: number; till: number; complete?: boolean; /** what the player changed in the shop */ lay?: ShopLay; /** profit per minute at the end of each game day, oldest first */ hist?: number[]; /** what needs attention, measured when the player was last there */ warn?: string[]; totals?: BizTotals;
}
const LOG = 60;
export interface Mission { kind: 'serve' | 'sell' | 'earn' | 'build' | 'upgrade' | 'clean' | 'setup'; item?: string; need: number; got: number; stars: number; }
/** A home of the player. */
export interface HomeSave { items: Placed[]; /** floors and walls by room: `sala` and `sala.w` */ style: Record<string, string>; n: number; paid: number; /** rented to somebody else */ let?: 1; }
export interface Save {
  v: 1; /** name of the player */ name: string; money: number; stars: number; level: number; xp: number; owner: Record<string, number>; perks: Record<string, number>; look: LookSave; owned: string[]; /** the player is inside `cur`, walking outside or at home (`in`) */ where: 'shop' | 'city' | 'home'; in: string; /** main home */ home: string; homes: Record<string, HomeSave>; /** furniture in storage: `item:colour` */ inv: Record<string, number>; /** furniture that was in the first flat: it has no resale value, by model */ heir: Record<string, number>; /** savings */ fund: number; /** last movements of the account, newest last */ log: Tx[]; /** totals by category since the start */ flow: Partial<Record<Cash, number>>; /** net worth every few minutes, oldest first */ hist: number[]; /** seconds left of the energy of a good night's sleep and how much it gives */ rest: number; zest: number; /** explanations already seen */ tips: string[];
  biz: Record<string, BizSave>; cur: string; stats: Partial<Record<Stat, number>>; ach: Record<string, number>; missions: Mission[]; tut: number; seen: number; played: number;
  set: { music: number; sfx: number; haptic: boolean; quality: 'auto' | 'high' | 'low' }; ledger: { gross: number; cogs: number; wages: number; tips: number; invest: number; rent: number };
}
export const newHome = (id: string): HomeSave => { const h = homeById(id); return { items: h.start.map(([i, x, z, r = 0, c = 0], k) => ({ u: k + 1, i, x, z, r, c, ...(startsOn(ITEM.get(i)?.use) ? { on: 1 as const } : {}) })), style: {}, n: h.start.length, paid: h.price }; };
const blank = (): BizSave => ({ open: false, done: [], paid: {}, eq: {}, team: {}, stock: {}, cash: {}, rate: 0, served: 0, earned: 0, branches: 0, till: 0, complete: false });
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
export const NAME_MAX = 16, cleanName = (n: unknown) => typeof n === 'string' ? [...n.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim() : '';
const heirs = () => { const o: Record<string, number> = {}; for (const [i] of HOMES[0].start) o[i] = (o[i] ?? 0) + 1; return o; };
export const newSave = (now = 0, name = ''): Save => ({
  v: 1, name, money: 0, stars: 0, level: 1, xp: 0, owner: {}, perks: {}, look: newLook(), owned: [...FREE], where: 'home', biz: Object.fromEntries(BUSINESSES.map((b, i) => [b.id, { ...blank(), open: i === 0 }])), cur: BUSINESSES[0].id, in: HOMES[0].id, home: HOMES[0].id, homes: { [HOMES[0].id]: newHome(HOMES[0].id) }, inv: {}, heir: heirs(), fund: 0, log: [], flow: {}, hist: [], rest: 0, zest: 0, tips: [],
  stats: { opened: 1 }, ach: {}, missions: [], tut: 0, seen: now, played: 0, set: { music: .6, sfx: .8, haptic: true, quality: 'auto' }, ledger: { gross: 0, cogs: 0, wages: 0, tips: 0, invest: 0, rent: 0 },
});
const nums = (o: unknown): Record<string, number> => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^[\w:-]{1,40}$/.test(k) && Number.isFinite(v) && (v as number) >= 0)) as Record<string, number>;
const list = (o: unknown): unknown[] => Array.isArray(o) ? o : [], fin = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n), key = (s: unknown): s is string => typeof s === 'string' && /^[\w:+.#-]{1,40}$/.test(s), words = (o: unknown): Record<string, string> => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => key(k) && key(v))) as Record<string, string>;
const readItems = (o: unknown): Placed[] => { const seen = new Set<number>(); return (list(o) as Placed[]).filter(p => p && ITEM.has(p.i) && [p.u, p.x, p.z, p.r].every(fin) && Math.abs(p.x) < 99 && Math.abs(p.z) < 99 && !seen.has(p.u) && !!seen.add(p.u)).slice(0, 400).map(p => ({ u: p.u, i: p.i, x: p.x, z: p.z, r: ((Math.round(p.r) % 8) + 8) % 8, c: fin(p.c) && p.c >= 0 && p.c < Math.max(1, ITEM.get(p.i)!.tints?.length ?? 1) ? Math.floor(p.c) : 0, ...(p.on ? { on: 1 as const } : {}) })); };
/** Changes of a shop: whatever does not make sense any more is dropped, the rest stays. */
function readLay(o: unknown, b: BusinessDef, done: string[]): ShopLay | undefined {
  if (!o || typeof o !== 'object') return undefined;
  const v = o as ShopLay, d = newLay(), ids = new Set(b.start.map(s => s.id));
  for (const u of b.unlocks) if (u.add && done.includes(u.id)) ids.add(u.add.id);
  const models = new Set(stationModels(b).filter(s => !s.vehicle).map(s => s.id));
  for (const e of list(v.extra) as ShopLay['extra']) {
    if (!e || !key(e.id) || !models.has(e.of) || ids.has(e.id)) continue;
    ids.add(e.id); d.extra.push({ id: e.id, of: e.of });
  }
  const mine = (k: unknown): k is string => key(k) && (ids.has(k) || /^d:\d+$/.test(k) && +k.slice(2) < b.decor.length);
  for (const [k, p] of Object.entries(v.pos && typeof v.pos === 'object' ? v.pos : {})) if (mine(k) && Array.isArray(p) && p.length === 3 && p.every(fin) && Math.abs(p[0]) < 60 && Math.abs(p[1]) < 60) d.pos[k] = [p[0], p[1], p[2]]; d.off = [...new Set(list(v.off).filter(mine))]; d.items = readItems(v.items);
  d.shut = [...new Set(list(v.shut).filter((id): id is string => key(id) && ids.has(id)))];
  const team = new Map(b.unlocks.filter(u => u.hire).map(u => [u.id, u.hire!.role]));
  d.n = d.items.reduce((n, p) => Math.max(n, p.u), Number.isSafeInteger(v.n) && v.n > 0 ? v.n : 0);
  for (const e of d.extra) if (/^x\d+$/.test(e.id) && Number.isSafeInteger(+e.id.slice(1))) d.n = Math.max(d.n, +e.id.slice(1));
  for (const s of list(v.staff) as ShopLay['staff']) {
    if (!s || !key(s.id) || team.has(s.id) || !Object.hasOwn(b.roles, s.role)) continue;
    team.set(s.id, s.role);
    d.staff.push({ id: s.id, role: s.role });
    if (/^h\d+$/.test(s.id) && Number.isSafeInteger(+s.id.slice(1))) d.n = Math.max(d.n, +s.id.slice(1));
  }
  for (const [k, r] of Object.entries(words(v.jobs))) {
    const role = team.get(k);
    if (role && isDuty(role) && Object.hasOwn(b.roles, r) && isDuty(r as Role)) d.jobs[k] = r as Role;
  }
  d.style = words(v.style);
  return d;
}
const KINDS = ['serve', 'sell', 'earn', 'build', 'upgrade', 'clean', 'setup'];
/** Tolerates partial, old or damaged data: anything invalid falls back to the default. */
export function readSave(raw: string | null, now = 0): Save {
  const d = newSave(now); if (!raw) return d;
  try {
    const s = JSON.parse(raw) as Save & { skins?: unknown; skin?: string; daily?: unknown }; if (!s || s.v !== 1 || typeof s.biz !== 'object') return d;
    const old = s.where === undefined, out: Save = { ...d, ...s, set: { ...d.set, ...s.set }, ledger: { ...d.ledger, ...s.ledger }, biz: { ...d.biz } };
    for (const b of BUSINESSES) { const v = { ...blank(), ...(s.biz[b.id] ?? d.biz[b.id]) }; v.open = !!v.open; v.complete = !!v.complete; for (const k of ['paid', 'eq', 'team', 'cash'] as const) v[k] = nums(v[k]); v.stock = Object.fromEntries(Object.entries(v.stock && typeof v.stock === 'object' ? v.stock : {}).map(([k, o]) => [k, nums(o)])); v.done = [...new Set(Array.isArray(v.done) ? v.done : [])].filter(id => b.unlocks.some(u => u.id === id)); for (const k of ['rate', 'served', 'earned', 'branches', 'till'] as const) if (!Number.isFinite(v[k]) || v[k] < 0) v[k] = 0; /* version 1.0 sold manager and desk together */ if (old && v.done.includes('mgr') && !v.done.includes('desk') && b.unlocks.some(u => u.id === 'desk')) v.done.push('desk'); v.lay = readLay(v.lay, b, v.done); if (!v.lay) delete v.lay; if (v.hist) v.hist = list(v.hist).filter(fin).slice(-48); if (Array.isArray(v.warn)) v.warn = list(v.warn).filter((w): w is string => typeof w === 'string' && w.length <= 200).slice(0, 3); else delete v.warn; if (v.totals && typeof v.totals === 'object') { const stored = nums(v.totals); v.totals = newBizTotals(); for (const k of Object.keys(v.totals) as (keyof BizTotals)[]) v.totals[k] = stored[k] ?? 0; } else delete v.totals; out.biz[b.id] = v; }
    out.homes = {}; for (const h of HOMES) { const v = s.homes?.[h.id]; if (v && typeof v === 'object') { const items = readItems(v.items); out.homes[h.id] = { items, style: words(v.style), n: Math.max(0, ...items.map(p => p.u), fin(v.n) ? v.n : 0), paid: fin(v.paid) && v.paid >= 0 ? v.paid : h.price, ...(v.let ? { let: 1 as const } : {}) }; } } /* everybody has the first flat: saves from before the homes get it too */ if (!out.homes[HOMES[0].id]) out.homes[HOMES[0].id] = newHome(HOMES[0].id);
    if (!out.homes[out.home]) out.home = HOMES[0].id; if (!out.homes[out.in]) out.in = out.home; delete out.homes[out.home].let; out.inv = Object.fromEntries(Object.entries(nums(s.inv)).filter(([k, v]) => ITEM.has(k.split(':')[0]) && v >= 1).map(([k, v]) => [k, Math.floor(v)])); out.tips = [...new Set(list(s.tips).filter(key))]; if (s.homes) out.heir = Object.fromEntries(Object.entries(nums(s.heir ?? d.heir)).filter(([k]) => ITEM.has(k)));
    out.log = (list(s.log) as Tx[]).filter(t => t && fin(t.t) && fin(t.n) && t.c in CASH).slice(-LOG).map(t => ({ t: t.t, c: t.c, n: t.n, ...(key(t.r) ? { r: t.r } : {}), ...(fin(t.k) ? { k: t.k } : {}) })); out.flow = Object.fromEntries(Object.entries(s.flow && typeof s.flow === 'object' ? s.flow : {}).filter(([k, v]) => k in CASH && fin(v))); out.hist = list(s.hist).filter(fin).slice(-48); for (const k of ['fund', 'rest', 'zest'] as const) if (!fin(out[k]) || out[k] < 0) out[k] = 0; out.zest = Math.min(.3, out.zest);
    for (const k of ['money', 'stars', 'xp', 'played', 'seen'] as const) if (!Number.isFinite(out[k]) || out[k] < 0) out[k] = d[k];
    out.name = cleanName(s.name); if (!Number.isFinite(out.level) || out.level < 1) out.level = 1;
    out.biz[BUSINESSES[0].id].open = true; if (!out.biz[out.cur]?.open) out.cur = BUSINESSES[0].id; out.where = old ? 'shop' : out.where === 'city' || out.where === 'home' ? out.where : 'shop';
    out.missions = (Array.isArray(out.missions) ? out.missions : []).filter(m => m && KINDS.includes(m.kind) && (m.kind === 'sell' ? !!ITEMS[m.item!] : !m.item) && [m.need, m.got, m.stars].every(n => Number.isFinite(n) && n >= 0) && m.need > 0).slice(0, 3).map(({ kind, item, need, got, stars }) => ({ kind, item, need, got, stars }));
    for (const k of ['owner', 'perks', 'stats', 'ach'] as const) out[k] = nums(out[k]) as never; const l = nums(out.ledger); for (const k of ['gross', 'cogs', 'wages', 'tips', 'invest', 'rent'] as const) out.ledger[k] = l[k] ?? 0;
    const own = new Set([...FREE, ...(Array.isArray(s.owned) ? s.owned : [])]); let look: unknown = s.look;
    for (const k of Array.isArray(s.skins) ? s.skins : []) for (const [, id] of LEGACY[k] ?? []) own.add(id); out.owned = [...own].filter(id => WEAR.some(w => w.id === id));
    if (old && s.skin && LEGACY[s.skin]) { const l = newLook(); look = LEGACY[s.skin].reduce((a, [, id, c]) => tryOn(a, id, c), l); } out.look = readLook(look, out.owned); out.stats.opened = Math.max(out.stats.opened ?? 0, BUSINESSES.filter(b => out.biz[b.id].open).length); if (old) { const n = BUSINESSES.filter(b => out.biz[b.id].done.includes('mgr')).length; if (n) out.stats.managers = n; }
    for (const k of ['skins', 'skin', 'daily']) delete (out as unknown as Record<string, unknown>)[k]; out.tut = Number(out.tut) || 0;
    const q = out.set, v01 = (n: unknown, d: number) => typeof n === 'number' && n >= 0 && n <= 1 ? n : d; q.music = v01(q.music, .6); q.sfx = v01(q.sfx, .8); q.haptic = q.haptic !== false; if (!['auto', 'high', 'low'].includes(q.quality)) q.quality = 'auto';
    return out;
  } catch { return d; }
}
/** The shops are the only source of cash, so this one number sets the pace of the whole game. */
const MARGIN = 1.6;
const SUF = ['', ' mil', ' mi', ' bi', ' tri', ' qua', ' qui', ' sex', ' sep'];
/** 1234 → "1.234", 45200 → "45,2 mil" */
export function fmt(n: number): string {
  n = Math.floor(n + 1e-6); if (n < 1e4) return n.toLocaleString('pt-BR'); let i = 0, v = n; while (v >= 1000 && i < SUF.length - 1) { v /= 1000; i++; }
  return (v >= 100 ? Math.floor(v).toString() : (Math.floor(v * 10) / 10).toString().replace('.', ',')) + SUF[i];
}
export type Notice = { t: 'level'; level: number; stars: number } | { t: 'ach'; name: string; icon: string; stars: number } | { t: 'mission'; m: Mission } | { t: 'complete'; biz: BusinessDef };

/** Share of the price a home keeps when it is sold. */
export const HOME_BACK = .85;
/** Persistent progress and every economic rule. No rendering, no DOM: the tests run it headless. */
export class Game {
  notices: Notice[] = []; dirty = true;
  constructor(public s: Save, private rnd: () => number = Math.random) { for (let i = s.missions.length; i < 3; i++) this.addMission(); }
  b(id = this.s.cur) { return this.s.biz[id]; }
  get def() { return bizById(this.s.cur); }
  own(id: string) { return this.s.owner[id] ?? 0; } perk(id: string) { return this.s.perks[id] ?? 0; } team(id: string, biz = this.s.cur) { return this.s.biz[biz].team[id] ?? 0; }
  eq(model: string, biz = this.s.cur) { return this.s.biz[biz].eq[model] ?? 1; }
  stat(k: Stat, n = 1) { this.s.stats[k] = (this.s.stats[k] ?? 0) + n; this.checkAch(k); }

  /* ── derived values ── */
  get speed() { return 4.3 * (1 + this.own('speed') * .06); } get carry() { return 4 + this.own('carry'); } get magnet() { return 1.35 + this.own('magnet') * .45; }
  teamSpeed(biz = this.s.cur) { return 2.7 * (1 + this.team('tspeed', biz) * .1 + this.perk('p_team') * .04); } teamCarry(biz = this.s.cur) { return 3 + this.team('tcarry', biz); }
  get incomeMul() { return (1 + this.own('income') * .08) * (1 + this.perk('p_gold') * .05) * (this.s.rest > 0 ? 1 + this.s.zest : 1); }
  price(biz: BusinessDef, item: string) {
    const all = [...biz.start, ...biz.unlocks.flatMap(u => u.add ? [u.add] : [])], st = all.find(s => s.make?.out === item), lv = st ? this.eq(st.model, biz.id) : 1;
    return ITEMS[item].price * MARGIN * biz.scale * (1 + (lv - 1) * .1) * this.incomeMul * (1 + this.s.biz[biz.id].branches * .05);
  }

  /* ── cash ── */
  add(n: number) { this.s.money += n; this.dirty = true; }
  pay(n: number, c: Cash = 'obras', r?: string) { if (this.s.money + 1e-6 < n) return false; this.s.money = Math.max(0, this.s.money - n); if (CASH[c].side === 'biz') this.s.ledger.invest += n; this.note(c, -n, r); this.dirty = true; return true; }
  /** Money that does not come from a shop: a sale, a rent, savings. */
  earn(n: number, c: Cash, r?: string) { this.add(n); this.note(c, n, r); }
  /** Line of the statement. Movements of the same kind within a few minutes become one. */
  note(c: Cash, n: number, r?: string) { const s = this.s, L = s.log; s.flow[c] = (s.flow[c] ?? 0) + n; for (let i = L.length - 1; i >= 0; i--) { const t = L[i]; if (s.played - t.t > 240) break; if (t.c === c && t.r === r) { t.n += n; t.k = (t.k ?? 1) + 1; return; } } L.push({ t: Math.round(s.played), c, n, ...(r ? { r } : {}) }); if (L.length > LOG) L.shift(); }
  /** A shop's recorded figures. Existing global totals include transactions from older saves. */
  businessTotals(id: string) { return this.b(id).totals ?? newBizTotals(); }
  book(id: string, kind: keyof BizTotals, amount: number) {
    if (amount <= 0) return;
    const totals = this.b(id).totals ??= newBizTotals();
    totals[kind] += amount;
    if (kind !== 'away') this.s.ledger[kind] += amount;
    this.dirty = true;
  }
  /** Revenue collected from a pile. */
  collect(n: number, id = this.s.cur) { this.add(n); this.note('vendas', n, id); this.s.stats.earned = (this.s.stats.earned ?? 0) + n; this.b(id).earned += n; this.checkAch('earned'); if (id === this.s.cur) this.progress('earn', n); }

  /* ── xp, missions, achievements ── */
  xp(n: number) { this.s.xp += n; while (this.s.xp >= levelNeed(this.s.level)) { this.s.xp -= levelNeed(this.s.level); this.s.level++; this.s.stars++; this.notices.push({ t: 'level', level: this.s.level, stars: 1 }); } }
  checkAch(k: Stat) { for (const a of ACHIEVEMENTS) if (a.stat === k) { const t = this.s.ach[a.id] ?? 0; if (t < a.tiers.length && (this.s.stats[k] ?? 0) >= a.tiers[t]) { this.s.ach[a.id] = t + 1; this.s.stars += t + 1; this.notices.push({ t: 'ach', name: a.name, icon: a.icon, stars: t + 1 }); this.dirty = true; } } }
  addMission() {
    const d = this.def, b = this.b(), have = new Set(this.s.missions.map(m => m.kind + (m.item ?? ''))), p = b.done.length, r = this.rnd;
    const items = this.sellable(d.id), opts: Mission[] = [], m = (kind: Mission['kind'], need: number, stars = 1, item?: string) => opts.push({ kind, item, need: Math.round(need), got: 0, stars });
    m('serve', 8 + p * 2.5); for (const i of items) m('sell', 10 + p * 2.5, 1, i); m('earn', Math.max(60 * d.scale, this.income(d.id) * 2.2), 2);
    if (p < d.unlocks.length - 1) m('build', p < 4 ? 1 : 2, p < 4 ? 1 : 2); if (p > 2) m('upgrade', 2); if (p > 6 && d.dirty) m('clean', 6, 2); if (d.start.some(s => s.setup)) m('setup', p < 6 ? 3 : 6, p < 6 ? 1 : 2);
    const free = opts.filter(o => !have.has(o.kind + (o.item ?? ''))); if (free.length) this.s.missions.push(free[Math.floor(r() * free.length)]);
  }
  /** Swaps goals that cannot be finished in the current shop. Finished ones stay to be claimed. */
  fitMissions() { const d = this.def, can = this.sellable(d.id), left = d.unlocks.length - this.b().done.length; this.s.missions = this.s.missions.filter(m => m.got >= m.need || !((m.item && !can.includes(m.item)) || (m.kind === 'clean' && !d.dirty) || (m.kind === 'setup' && !d.start.some(s => s.setup)) || (m.kind === 'build' && m.need - m.got > left))); for (let i = this.s.missions.length; i < 3; i++) this.addMission(); }
  progress(kind: Mission['kind'], n = 1, item?: string) { for (const m of this.s.missions) if (m.kind === kind && (!m.item || m.item === item) && m.got < m.need) { m.got = Math.min(m.need, m.got + n); if (m.got >= m.need) { this.notices.push({ t: 'mission', m }); } } }
  claim(i: number) { const m = this.s.missions[i]; if (!m || m.got < m.need) return null; this.s.missions.splice(i, 1); this.s.stars += m.stars; this.stat('missions'); this.addMission(); this.dirty = true; return m; }

  /* ── building ── */
  stations(biz: string, stored = false) {
    const d = bizById(biz), b = this.b(biz);
    const built = [...d.start, ...d.unlocks.flatMap(u => u.add && b.done.includes(u.id) ? [u.add] : [])];
    const models = new Map(stationModels(d).map(s => [s.id, s]));
    const copies = (b.lay?.extra ?? []).flatMap(e => {
      const s = models.get(e.of);
      return s ? [{ ...s, id: e.id }] : [];
    });
    const off = new Set(stored ? [] : b.lay?.off ?? []);
    return [...built, ...copies].filter(s => !off.has(s.id));
  }
  sellable(biz: string) {
    return [...new Set(this.stations(biz, true).flatMap(s => s.make?.out && !ITEMS[s.make.out].raw ? [s.make.out] : []))];
  }
  cost(u: UnlockDef, d = this.def) { return Math.round(u.cost * d.scale); }
  available(biz = this.s.cur) { const d = bizById(biz), done = this.s.biz[biz].done; return d.unlocks.filter(u => !done.includes(u.id) && (u.after ?? []).every(a => done.includes(a))).sort((a, b) => a.cost - b.cost); }
  width(biz = this.s.cur) { const d = bizById(biz); return Math.max(d.width, ...d.unlocks.filter(u => u.grow && this.s.biz[biz].done.includes(u.id)).map(u => u.grow!)); }
  /** Puts cash into a pad; true when the unlock is finished. */
  invest(u: UnlockDef, amount: number, biz = this.s.cur) {
    const def = bizById(biz), b = this.b(biz), c = this.cost(u, def), left = c - (b.paid[u.id] ?? 0), n = Math.min(amount, left, this.s.money); if (n <= 0 && left > 0) return false;
    this.s.money -= n; this.s.ledger.invest += n; this.note(u.hire ? 'equipe' : 'obras', -n, biz); b.paid[u.id] = (b.paid[u.id] ?? 0) + n; this.dirty = true;
    if (b.paid[u.id] < c - 1e-3) return false;
    delete b.paid[u.id]; b.done.push(u.id); this.stat('built'); if (biz === this.s.cur) this.progress('build'); this.finished(u, def); return true;
  }
  /** What is still missing to pay for a construction. */
  owes(u: UnlockDef, biz = this.s.cur) { return Math.max(0, this.cost(u, bizById(biz)) - (this.s.biz[biz].paid[u.id] ?? 0)); }
  /** Orders a construction by phone. The shop counts on it at once, a running shop shows it. */
  order(u: UnlockDef, biz: string) { const b = this.s.biz[biz]; if (!b.open || b.done.includes(u.id) || !this.available(biz).includes(u) || this.s.money + 1e-6 < this.owes(u, biz)) return false; const ok = this.invest(u, this.owes(u, biz), biz) || b.done.includes(u.id); if (ok && (biz !== this.s.cur || this.s.where !== 'shop')) b.rate *= 1.05; return ok; }
  private finished(u: UnlockDef, d: BusinessDef) {
    const b = this.b(d.id); if (u.hire) this.stat('hired'); if (u.hire?.role === 'manager') { this.stat('managers'); this.bank(d.id); } this.xp(6);
    if (d.unlocks.every(x => b.done.includes(x.id)) && !b.complete) { b.complete = true; this.s.stars += 10; this.stat('complete'); this.notices.push({ t: 'complete', biz: d }); }
  }
  /* ── managers ── */
  managerDef(id: string) { return bizById(id).unlocks.find(u => u.hire?.role === 'manager')!; }
  managerCost(id: string) { const u = this.managerDef(id); return Math.max(0, this.cost(u, bizById(id)) - (this.s.biz[id].paid[u.id] ?? 0)); }
  /** Hires from anywhere, no need to reach the pad. Returns the finished unlock so a running shop can show the newcomer. */
  hireManager(id: string) { const b = this.s.biz[id], u = this.managerDef(id); if (!b.open || b.done.includes(u.id) || !this.pay(this.managerCost(id), 'equipe', id)) return null; delete b.paid[u.id]; b.done.push(u.id); this.stat('built'); if (id === this.s.cur) this.progress('build'); this.finished(u, bizById(id)); return u; }
  /** The first manager retains the original unlock, including any money already paid into it. */
  recruitCost(id: string, role: Role) {
    if (role === 'manager' && !this.hasManager(id)) return this.managerCost(id);
    const d = bizById(id), first = d.unlocks.find(u => u.hire?.role === role);
    const count = this.b(id).lay?.staff.filter(s => s.role === role).length ?? 0;
    return Math.round(Math.max(220, first?.cost ?? 0) * d.scale * (1 + count * .65));
  }
  recruit(id: string, role: Role) {
    const b = this.s.biz[id];
    if (!b?.open || !Object.hasOwn(bizById(id).roles, role)) return null;
    if (role === 'manager' && !this.hasManager(id)) return this.hireManager(id);
    if (!this.pay(this.recruitCost(id, role), 'equipe', id)) return null;
    const lay = b.lay ??= newLay(), contract = { id: 'h' + ++lay.n, role };
    lay.staff.push(contract);
    this.stat('hired');
    return contract;
  }
  teamRoster(id: string) {
    const d = bizById(id), b = this.b(id), jobs = b.lay?.jobs;
    const original = d.unlocks.flatMap(u => u.hire && b.done.includes(u.id) ? [{ id: u.id, role: u.hire.role }] : []);
    return [...original, ...(b.lay?.staff ?? [])].map(s => ({ id: s.id, role: jobs?.[s.id] ?? s.role }));
  }
  hasOffice(id: string) {
    const b = this.b(id);
    return b.done.includes('desk') || (b.lay?.extra.some(e => e.of === 'desk' && !b.lay!.off.includes(e.id)) ?? false);
  }
  /** Everything resting in a shop goes to the account. */
  bank(id: string) { const b = this.s.biz[id]; let n = b.till; b.till = 0; if (id !== this.s.cur || this.s.where !== 'shop') for (const k in b.cash) { n += b.cash[k]; delete b.cash[k]; } if (n > 0) this.collect(n, id); return n; }

  /* ── shop ── */
  ucost(u: UpgradeDef, kind: 'owner' | 'team' | 'perk', biz = this.s.cur) { const lv = kind === 'owner' ? this.own(u.id) : kind === 'team' ? this.team(u.id, biz) : this.perk(u.id); return Math.round(u.base * Math.pow(u.grow, lv) * (kind === 'team' ? bizById(biz).scale : 1)); }
  buy(kind: 'owner' | 'team' | 'perk', id: string, biz = this.s.cur) {
    const u = (kind === 'owner' ? OWNER : kind === 'team' ? TEAM : PERKS).find(x => x.id === id)!, box = kind === 'owner' ? this.s.owner : kind === 'team' ? this.b(biz).team : this.s.perks, lv = box[id] ?? 0, c = this.ucost(u, kind, biz);
    if (lv >= u.max) return false; if (kind === 'perk') { if (this.s.stars < c) return false; this.s.stars -= c; } else if (!this.pay(c, kind === 'team' ? 'equipe' : 'dono', kind === 'team' ? biz : id)) return false;
    box[id] = lv + 1; if (kind === 'team' && (biz !== this.s.cur || this.s.where !== 'shop')) this.b(biz).rate *= 1.04; this.stat('upgrades'); this.progress('upgrade'); this.xp(2); this.dirty = true; return true;
  }
  /** Equipment groups present in the current shop. */
  equipment(biz = this.s.cur) { const m = new Map<string, string | undefined>(); for (const s of this.stations(biz, true)) if (s.kind === 'producer' || s.kind === 'shelf' || (s.kind === 'counter' && !s.vehicle)) if (!m.has(s.model)) m.set(s.model, s.make?.out ?? (s.kind === 'shelf' ? s.holds![0] : undefined)); return [...m].map(([model, item]) => ({ model, item, lv: this.eq(model, biz) })); }
  equipCost(model: string, biz = this.s.cur) { return Math.round(equipCost(this.eq(model, biz)) * bizById(biz).scale); }
  buyEquip(model: string, biz = this.s.cur) { const lv = this.eq(model, biz); if (lv >= EQUIP_MAX || !this.pay(this.equipCost(model, biz), 'equip', biz)) return false; this.b(biz).eq[model] = lv + 1; if (biz !== this.s.cur || this.s.where !== 'shop') this.b(biz).rate *= 1.04; this.stat('upgrades'); this.progress('upgrade'); this.xp(2); return true; }
  /* ── clothes ── */
  wear(id: string, color: number) { const w = wearById(id); if (!w || (w.only && w.only !== this.s.look.sex)) return false; if (!this.s.owned.includes(id)) { if (!this.pay(w.price, 'roupas', w.id)) return false; this.s.owned.push(id); this.stat('clothes'); this.xp(2); } this.s.look = tryOn(this.s.look, id, color); this.dirty = true; return true; }

  /* ── empire ── */
  /** Any order: whatever you can pay for is yours. */
  canOpen(id: string) { return !this.s.biz[id].open; }
  open(id: string) { const d = bizById(id); if (!this.canOpen(id) || !this.pay(d.open, 'negocio', id)) return false; this.s.biz[id].open = true; this.stat('opened'); this.xp(15); return true; }
  branchCost(id: string) { const d = bizById(id); return Math.round(d.unlocks[d.unlocks.length - 1].cost * d.scale * 2.5 * Math.pow(1.55, this.s.biz[id].branches)); }
  branch(id: string) { const b = this.s.biz[id]; if (!b.complete || !this.pay(this.branchCost(id), 'filial', id)) return false; b.branches++; this.stat('branches'); this.xp(20); return true; }
  /** Average profit per minute measured while you play there. */
  income(id: string) { return this.s.biz[id].rate; }
  hasManager(id: string) { const d = bizById(id); return d.unlocks.some(u => u.hire?.role === 'manager' && this.s.biz[id].done.includes(u.id)); }
  /** Profit per minute of a shop without you there. A manager keeps the team going and banks the cash; with an office the shop runs even better. */
  private idle(id: string) { const b = this.s.biz[id]; return b.rate * (this.hasManager(id) ? this.hasOffice(id) ? .6 : .45 : b.done.length > 3 ? .1 : 0) * this.dream; }
  private get dream() { return 1 + this.perk('p_sleep') * .08; }
  private branches(id: string) { const b = this.s.biz[id]; return b.rate * b.branches * .2 * this.dream; }
  passive(id: string) { return this.s.biz[id].open ? this.idle(id) + this.branches(id) : 0; }
  /** Every shop keeps earning while you are elsewhere. With a manager the money goes straight to the account; without one it waits in the till, which holds two hours of sales. `active` is the shop being played. */
  background(dt: number, active = '') { for (const d of BUSINESSES) { const p = d.id === active ? this.branches(d.id) : this.passive(d.id); if (p > 0) this.hold(d.id, p * dt / 60, p * 120); } this.life(dt); }
  /** What happens with the clock: savings, rents, rest and the history of the net worth. */
  private life(dt: number) {
    const s = this.s; s.rest = Math.max(0, s.rest - dt); if ((this.lifeT += dt) >= 15) { const n = this.yield * this.lifeT / 60; if (n > 0) { s.fund += n; s.flow.rende = (s.flow.rende ?? 0) + n; } for (const h of HOMES) if (s.homes[h.id]?.let) this.earn(this.rent(h.id) * this.lifeT / 60, 'aluguel', h.id); this.lifeT = 0; }
    if ((this.histT += dt) >= 300 || !s.hist.length) { this.histT = 0; const w = this.worth(); s.hist.push(Math.round(w.total)); if (s.hist.length > 48) s.hist.shift(); this.best('worth', w.total); for (const d of BUSINESSES) { const b = s.biz[d.id]; if (b.open) { (b.hist ??= []).push(Math.round(b.rate)); if (b.hist.length > 48) b.hist.shift(); } } }
  }
  private lifeT = 0; private histT = 0;
  /** A statistic that only keeps its best value. */
  best(k: Stat, n: number) { if (n > (this.s.stats[k] ?? 0)) { this.s.stats[k] = n; this.checkAch(k); } }

  /* ── savings, homes and furniture ── */
  /** Savings grow 0,2% a minute, up to a share of what the businesses make: capital helps, work still decides. */
  get yield() { return Math.min(this.s.fund * .002, 3 + this.totalRate * .1); }
  get totalRate() { return BUSINESSES.reduce((a, d) => a + (this.s.biz[d.id].open ? this.s.biz[d.id].rate * (1 + this.s.biz[d.id].branches * .2) : 0), 0); }
  save(n: number) { n = Math.min(Math.floor(n), Math.floor(this.s.money)); if (!(n > 0)) return 0; this.s.money -= n; this.s.fund += n; this.note('guarda', -n); this.dirty = true; return n; }
  redeem(n: number) { n = Math.min(Math.floor(n), Math.floor(this.s.fund)); if (!(n > 0)) return 0; this.s.fund -= n; this.earn(n, 'resgate'); return n; }
  /** Everything the player has, in parts. Businesses count what was put into them. */
  worth() {
    const s = this.s; let biz = 0, homes = 0, stuff = 0; for (const d of BUSINESSES) { const b = s.biz[d.id]; if (!b.open) continue; biz += d.open + d.unlocks.reduce((a, u) => a + (b.done.includes(u.id) ? this.cost(u, d) : b.paid[u.id] ?? 0), 0) * .7 + b.branches * d.unlocks[d.unlocks.length - 1].cost * d.scale * 2; for (const p of b.lay?.items ?? []) stuff += ITEM.get(p.i)!.price; }
    for (const h of HOMES) { const v = s.homes[h.id]; if (!v) continue; homes += h.price * HOME_BACK; for (const p of v.items) stuff += ITEM.get(p.i)!.price; } for (const k in s.inv) stuff += ITEM.get(k.split(':')[0])!.price * s.inv[k]; for (const k in s.heir) stuff -= ITEM.get(k)!.price * Math.min(s.heir[k], this.count(k)); stuff = Math.max(0, stuff * .5); const cash = s.money + this.tills; return { cash, fund: s.fund, biz, homes, stuff, total: cash + s.fund + biz + homes + stuff };
  }
  /** Comfort of a home, 0…1: what is in it compared with its size. */
  comfort(id: string) { const h = homeById(id), v = this.s.homes[id]; if (!v) return 0; let n = 0; const seen = new Map<string, number>(); for (const p of v.items) { const t = ITEM.get(p.i)!, k = seen.get(p.i) ?? 0; seen.set(p.i, k + 1); n += t.nice / (1 + k * .5); } const need = 40 + h.W * h.D * .55; return Math.min(1, n / need); }
  hasHome(id: string) { return !!this.s.homes[id]; }
  buyHome(id: string) { const h = homeById(id); if (this.hasHome(id) || !this.pay(h.price, 'imovel', id)) return false; this.s.homes[id] = newHome(id); this.stat('homes'); this.xp(20); return true; }
  /** What a home is worth today: most of its price, less the furniture that came with it and is no longer there. */
  homeValue(id: string) { const h = homeById(id), v = this.s.homes[id], left = new Map<string, number>(); for (const p of v?.items ?? []) left.set(p.i, (left.get(p.i) ?? 0) + 1); let miss = 0; for (const [i] of h.start) { const n = left.get(i) ?? 0; if (n) left.set(i, n - 1); else miss += ITEM.get(i)!.price * .5; } return Math.max(0, Math.round(h.price * HOME_BACK - miss)); }
  /** Sells a home. The furniture bought by the player goes to storage. */
  sellHome(id: string) { const h = homeById(id), v = this.s.homes[id]; if (!v || !h.price || this.s.home === id) return 0; const n = this.homeValue(id), base = new Map<string, number>(); for (const [i] of h.start) base.set(i, (base.get(i) ?? 0) + 1); for (const p of v.items) { const k = base.get(p.i) ?? 0; if (k) base.set(p.i, k - 1); else this.store(p.i, p.c); } delete this.s.homes[id]; if (this.s.in === id) this.s.in = this.s.home; this.earn(n, 'vimovel', id); return n; }
  setMain(id: string) { if (!this.hasHome(id)) return false; delete this.s.homes[id].let; this.s.home = id; this.dirty = true; return true; }
  rent(id: string) { return homeById(id).price * .0011 * (.6 + this.comfort(id) * .8); }
  /** Rents a home out, or takes it back. */
  setLet(id: string, on: boolean) { const v = this.s.homes[id]; if (!v || !homeById(id).price || (on && this.s.home === id)) return false; if (on) v.let = 1; else delete v.let; this.dirty = true; return true; }
  /** A night's sleep at the main home: better sales for a while, more so in a comfortable home. */
  sleep(id: string) { const main = this.s.home === id, k = (main ? .05 : .03) + this.comfort(id) * (main ? .1 : .05); if (this.s.rest < 540) this.stat('slept'); this.s.rest = 600; this.s.zest = Math.round(k * 100) / 100; this.dirty = true; return this.s.zest; }
  /** A pleasant moment keeps the good mood for longer. */
  relax() { const s = this.s; if (s.rest >= 900) return 0; s.zest = Math.max(s.zest, .03); s.rest = Math.min(900, s.rest + 45); this.stat('relaxed'); this.dirty = true; return 45; }
  store(i: string, c = 0, n = 1) { const k = i + ':' + c; this.s.inv[k] = (this.s.inv[k] ?? 0) + n; if (this.s.inv[k] <= 0) delete this.s.inv[k]; this.dirty = true; }
  stored(i: string, c = 0) { return this.s.inv[i + ':' + c] ?? 0; }
  /** Buys furniture straight to storage. */
  shopFor(i: string, c = 0, at: 'movel' | 'loja' = 'movel') { const t = ITEM.get(i)!; if (!this.pay(t.price, at, i)) return false; this.store(i, c); this.stat('furniture'); this.xp(1); return true; }
  /** How many of a model the player has, in every home and shop and in storage. */
  count(i: string) { const s = this.s, n = (l?: Placed[]) => l?.reduce((a, p) => a + (p.i === i ? 1 : 0), 0) ?? 0; let t = 0; for (const k in s.homes) t += n(s.homes[k].items); for (const k in s.biz) t += n(s.biz[k].lay?.items); for (const k in s.inv) if (k.split(':')[0] === i) t += s.inv[k]; return t; }
  /** What selling one gives. The furniture that was already in the first flat was not bought, so it gives nothing. */
  resale(i: string) { return this.count(i) <= (this.s.heir[i] ?? 0) ? 0 : Math.floor(ITEM.get(i)!.price * .5); }
  sellItem(i: string, c = 0) { const n = this.stored(i, c) ? this.resale(i) : 0; if (!n) return 0; this.store(i, c, -1); this.earn(n, 'vmovel', i); return n; }
  seen(tip: string) { if (this.s.tips.includes(tip)) return true; this.s.tips.push(tip); return false; }
  private hold(id: string, n: number, cap: number) {
    const b = this.b(id);
    if (this.hasManager(id)) {
      this.book(id, 'away', n);
      this.collect(n, id);
      return n;
    }
    const held = Math.max(0, Math.min(n, cap - b.till));
    this.book(id, 'away', held);
    b.till += held;
    return 0;
  }
  get perMinute() { return BUSINESSES.reduce((a, d) => a + (this.hasManager(d.id) ? this.passive(d.id) : 0), 0); }
  get tills() { return BUSINESSES.reduce((a, d) => a + this.s.biz[d.id].till, 0); }
  /** The player passes by a shop and empties its till. */
  collectTill(id: string) { const b = this.s.biz[id], n = Math.floor(b.till); b.till = 0; if (n > 0) this.collect(n, id); return n; }
  offlineHours() { return 2 + this.own('offline'); }
  /** Time away: managers bank their share, the other tills fill up. `cash` is already in the account. */
  offline(now: number) {
    const mins = Math.min(Math.max(0, now - this.s.seen) / 60000, this.offlineHours() * 60); this.s.seen = now; if (mins < 2) return null; let cash = 0, held = 0;
    for (const d of BUSINESSES) { const p = this.passive(d.id), b = this.s.biz[d.id], was = b.till; if (p <= 0) continue; cash += this.hold(d.id, Math.floor(p * mins), p * 120); held += b.till - was; } for (const h of HOMES) if (this.s.homes[h.id]?.let) { const n = Math.floor(this.rent(h.id) * mins); this.earn(n, 'aluguel', h.id); cash += n; } { const n = Math.min(this.s.fund * .002, 3 + this.totalRate * .1) * mins; this.s.fund += n; this.s.flow.rende = (this.s.flow.rende ?? 0) + n; } cash = Math.floor(cash); held = Math.floor(held); return cash + held > 0 ? { mins, cash, held } : null;
  }
}
