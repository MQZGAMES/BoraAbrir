import { BUSINESSES, bizById } from '../data/businesses';
import { ITEMS } from '../data/items';
import type { BusinessDef, UnlockDef } from '../data/types';
import { ACHIEVEMENTS, EQUIP_MAX, OWNER, PERKS, Stat, TEAM, UpgradeDef, equipCost, levelNeed } from '../data/progress';
import { FREE, LEGACY, LookSave, WEAR, newLook, readLook, tryOn, wearById } from '../data/wardrobe';

export interface BizSave {
  open: boolean; done: string[]; paid: Record<string, number>; eq: Record<string, number>; team: Record<string, number>;
  stock: Record<string, Record<string, number>>; cash: Record<string, number>; rate: number; served: number; earned: number; branches: number; till: number; complete?: boolean;
}
export interface Mission { kind: 'serve' | 'sell' | 'earn' | 'build' | 'upgrade' | 'clean' | 'setup'; item?: string; need: number; got: number; stars: number; }
export interface Save {
  v: 1; /** name of the player */ name: string; money: number; stars: number; level: number; xp: number; owner: Record<string, number>; perks: Record<string, number>; look: LookSave; owned: string[]; /** the player is inside `cur` or walking outside */ where: 'shop' | 'city';
  biz: Record<string, BizSave>; cur: string; stats: Partial<Record<Stat, number>>; ach: Record<string, number>; missions: Mission[]; tut: number; seen: number; played: number;
  set: { music: number; sfx: number; haptic: boolean; quality: 'auto' | 'high' | 'low' }; ledger: { gross: number; cogs: number; wages: number; tips: number; invest: number; rent: number };
}
const blank = (): BizSave => ({ open: false, done: [], paid: {}, eq: {}, team: {}, stock: {}, cash: {}, rate: 0, served: 0, earned: 0, branches: 0, till: 0, complete: false });
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
export const NAME_MAX = 16, cleanName = (n: unknown) => typeof n === 'string' ? [...n.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim() : '';
export const newSave = (now = 0, name = ''): Save => ({
  v: 1, name, money: 0, stars: 0, level: 1, xp: 0, owner: {}, perks: {}, look: newLook(), owned: [...FREE], where: 'shop', biz: Object.fromEntries(BUSINESSES.map((b, i) => [b.id, { ...blank(), open: i === 0 }])), cur: BUSINESSES[0].id,
  stats: { opened: 1 }, ach: {}, missions: [], tut: 0, seen: now, played: 0, set: { music: .6, sfx: .8, haptic: true, quality: 'auto' }, ledger: { gross: 0, cogs: 0, wages: 0, tips: 0, invest: 0, rent: 0 },
});
const nums = (o: unknown): Record<string, number> => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^[\w:-]{1,40}$/.test(k) && Number.isFinite(v) && (v as number) >= 0)) as Record<string, number>;
const KINDS = ['serve', 'sell', 'earn', 'build', 'upgrade', 'clean', 'setup'];
/** Tolerates partial, old or damaged data: anything invalid falls back to the default. */
export function readSave(raw: string | null, now = 0): Save {
  const d = newSave(now); if (!raw) return d;
  try {
    const s = JSON.parse(raw) as Save & { skins?: unknown; skin?: string; daily?: unknown }; if (!s || s.v !== 1 || typeof s.biz !== 'object') return d;
    const old = s.where === undefined, out: Save = { ...d, ...s, set: { ...d.set, ...s.set }, ledger: { ...d.ledger, ...s.ledger }, biz: { ...d.biz } };
    for (const b of BUSINESSES) { const v = { ...blank(), ...(s.biz[b.id] ?? d.biz[b.id]) }; v.open = !!v.open; v.complete = !!v.complete; for (const k of ['paid', 'eq', 'team', 'cash'] as const) v[k] = nums(v[k]); v.stock = Object.fromEntries(Object.entries(v.stock && typeof v.stock === 'object' ? v.stock : {}).map(([k, o]) => [k, nums(o)])); v.done = [...new Set(Array.isArray(v.done) ? v.done : [])].filter(id => b.unlocks.some(u => u.id === id)); for (const k of ['rate', 'served', 'earned', 'branches', 'till'] as const) if (!Number.isFinite(v[k]) || v[k] < 0) v[k] = 0; /* version 1.0 sold manager and desk together */ if (old && v.done.includes('mgr') && !v.done.includes('desk') && b.unlocks.some(u => u.id === 'desk')) v.done.push('desk'); out.biz[b.id] = v; }
    for (const k of ['money', 'stars', 'xp', 'played', 'seen'] as const) if (!Number.isFinite(out[k]) || out[k] < 0) out[k] = d[k];
    out.name = cleanName(s.name); if (!Number.isFinite(out.level) || out.level < 1) out.level = 1;
    out.biz[BUSINESSES[0].id].open = true; if (!out.biz[out.cur]?.open) out.cur = BUSINESSES[0].id; out.where = out.where === 'city' ? 'city' : 'shop';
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
  get incomeMul() { return (1 + this.own('income') * .08) * (1 + this.perk('p_gold') * .05); }
  price(biz: BusinessDef, item: string) {
    const all = [...biz.start, ...biz.unlocks.flatMap(u => u.add ? [u.add] : [])], st = all.find(s => s.make?.out === item), lv = st ? this.eq(st.model, biz.id) : 1;
    return ITEMS[item].price * MARGIN * biz.scale * (1 + (lv - 1) * .1) * this.incomeMul * (1 + this.s.biz[biz.id].branches * .05);
  }

  /* ── cash ── */
  add(n: number) { this.s.money += n; this.dirty = true; }
  pay(n: number) { if (this.s.money + 1e-6 < n) return false; this.s.money -= n; this.s.ledger.invest += n; this.dirty = true; return true; }
  /** Revenue collected from a pile. */
  collect(n: number, id = this.s.cur) { this.add(n); this.s.stats.earned = (this.s.stats.earned ?? 0) + n; this.b(id).earned += n; this.checkAch('earned'); if (id === this.s.cur) this.progress('earn', n); }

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
  sellable(biz: string) { const d = bizById(biz), done = this.s.biz[biz].done, out = new Set<string>(); for (const s of [...d.start, ...d.unlocks.filter(u => done.includes(u.id) && u.add).map(u => u.add!)]) if (s.make?.out && !ITEMS[s.make.out].raw) out.add(s.make.out); return [...out]; }
  cost(u: UnlockDef, d = this.def) { return Math.round(u.cost * d.scale); }
  available(biz = this.s.cur) { const d = bizById(biz), done = this.s.biz[biz].done; return d.unlocks.filter(u => !done.includes(u.id) && (u.after ?? []).every(a => done.includes(a))).sort((a, b) => a.cost - b.cost); }
  width(biz = this.s.cur) { const d = bizById(biz); return Math.max(d.width, ...d.unlocks.filter(u => u.grow && this.s.biz[biz].done.includes(u.id)).map(u => u.grow!)); }
  /** Puts cash into a pad; true when the unlock is finished. */
  invest(u: UnlockDef, amount: number) {
    const b = this.b(), c = this.cost(u), left = c - (b.paid[u.id] ?? 0), n = Math.min(amount, left, this.s.money); if (n <= 0 && left > 0) return false;
    this.s.money -= n; this.s.ledger.invest += n; b.paid[u.id] = (b.paid[u.id] ?? 0) + n; this.dirty = true;
    if (b.paid[u.id] < c - 1e-3) return false;
    delete b.paid[u.id]; b.done.push(u.id); this.stat('built'); this.progress('build'); this.finished(u, this.def); return true;
  }
  private finished(u: UnlockDef, d: BusinessDef) {
    const b = this.b(d.id); if (u.hire) this.stat('hired'); if (u.hire?.role === 'manager') { this.stat('managers'); this.bank(d.id); } this.xp(6);
    if (d.unlocks.every(x => b.done.includes(x.id)) && !b.complete) { b.complete = true; this.s.stars += 10; this.stat('complete'); this.notices.push({ t: 'complete', biz: d }); }
  }
  /* ── managers ── */
  managerDef(id: string) { return bizById(id).unlocks.find(u => u.hire?.role === 'manager')!; }
  managerCost(id: string) { const u = this.managerDef(id); return Math.max(0, this.cost(u, bizById(id)) - (this.s.biz[id].paid[u.id] ?? 0)); }
  /** Hires from anywhere, no need to reach the pad. Returns the finished unlock so a running shop can show the newcomer. */
  hireManager(id: string) { const b = this.s.biz[id], u = this.managerDef(id); if (!b.open || b.done.includes(u.id) || !this.pay(this.managerCost(id))) return null; delete b.paid[u.id]; b.done.push(u.id); this.stat('built'); if (id === this.s.cur) this.progress('build'); this.finished(u, bizById(id)); return u; }
  hasOffice(id: string) { return this.s.biz[id].done.includes('desk'); }
  /** Everything resting in a shop goes to the account. */
  bank(id: string) { const b = this.s.biz[id]; let n = b.till; b.till = 0; if (id !== this.s.cur || this.s.where === 'city') for (const k in b.cash) { n += b.cash[k]; delete b.cash[k]; } if (n > 0) this.collect(n, id); return n; }

  /* ── shop ── */
  ucost(u: UpgradeDef, kind: 'owner' | 'team' | 'perk') { const lv = kind === 'owner' ? this.own(u.id) : kind === 'team' ? this.team(u.id) : this.perk(u.id); return Math.round(u.base * Math.pow(u.grow, lv) * (kind === 'team' ? this.def.scale : 1)); }
  buy(kind: 'owner' | 'team' | 'perk', id: string) {
    const u = (kind === 'owner' ? OWNER : kind === 'team' ? TEAM : PERKS).find(x => x.id === id)!, box = kind === 'owner' ? this.s.owner : kind === 'team' ? this.b().team : this.s.perks, lv = box[id] ?? 0, c = this.ucost(u, kind);
    if (lv >= u.max) return false; if (kind === 'perk') { if (this.s.stars < c) return false; this.s.stars -= c; } else if (!this.pay(c)) return false;
    box[id] = lv + 1; this.stat('upgrades'); this.progress('upgrade'); this.xp(2); this.dirty = true; return true;
  }
  /** Equipment groups present in the current shop. */
  equipment(biz = this.s.cur) { const d = bizById(biz), done = this.s.biz[biz].done, m = new Map<string, string | undefined>(); for (const s of [...d.start, ...d.unlocks.filter(u => done.includes(u.id) && u.add).map(u => u.add!)]) if (s.kind === 'producer' || s.kind === 'shelf' || (s.kind === 'counter' && !s.vehicle)) if (!m.has(s.model)) m.set(s.model, s.make?.out ?? (s.kind === 'shelf' ? s.holds![0] : undefined)); return [...m].map(([model, item]) => ({ model, item, lv: this.eq(model, biz) })); }
  equipCost(model: string) { return Math.round(equipCost(this.eq(model)) * this.def.scale); }
  buyEquip(model: string) { const lv = this.eq(model); if (lv >= EQUIP_MAX || !this.pay(this.equipCost(model))) return false; this.b().eq[model] = lv + 1; this.stat('upgrades'); this.progress('upgrade'); this.xp(2); return true; }
  /* ── clothes ── */
  wear(id: string, color: number) { const w = wearById(id); if (!w || (w.only && w.only !== this.s.look.sex)) return false; if (!this.s.owned.includes(id)) { if (!this.pay(w.price)) return false; this.s.owned.push(id); this.stat('clothes'); this.xp(2); } this.s.look = tryOn(this.s.look, id, color); this.dirty = true; return true; }

  /* ── empire ── */
  /** Any order: whatever you can pay for is yours. */
  canOpen(id: string) { return !this.s.biz[id].open; }
  open(id: string) { const d = bizById(id); if (!this.canOpen(id) || !this.pay(d.open)) return false; this.s.biz[id].open = true; this.stat('opened'); this.xp(15); return true; }
  branchCost(id: string) { const d = bizById(id); return Math.round(d.unlocks[d.unlocks.length - 1].cost * d.scale * 2.5 * Math.pow(1.55, this.s.biz[id].branches)); }
  branch(id: string) { const b = this.s.biz[id]; if (!b.complete || !this.pay(this.branchCost(id))) return false; b.branches++; this.stat('branches'); this.xp(20); return true; }
  /** Average profit per minute measured while you play there. */
  income(id: string) { return this.s.biz[id].rate; }
  hasManager(id: string) { const d = bizById(id); return d.unlocks.some(u => u.hire?.role === 'manager' && this.s.biz[id].done.includes(u.id)); }
  /** Profit per minute of a shop without you there. A manager keeps the team going and banks the cash; with an office the shop runs even better. */
  private idle(id: string) { const b = this.s.biz[id]; return b.rate * (this.hasManager(id) ? this.hasOffice(id) ? .6 : .45 : b.done.length > 3 ? .1 : 0) * this.dream; }
  private get dream() { return 1 + this.perk('p_sleep') * .08; }
  private branches(id: string) { const b = this.s.biz[id]; return b.rate * b.branches * .2 * this.dream; }
  passive(id: string) { return this.s.biz[id].open ? this.idle(id) + this.branches(id) : 0; }
  /** Every shop keeps earning while you are elsewhere. With a manager the money goes straight to the account; without one it waits in the till, which holds two hours of sales. `active` is the shop being played. */
  background(dt: number, active = '') { for (const d of BUSINESSES) { const p = d.id === active ? this.branches(d.id) : this.passive(d.id); if (p > 0) this.rest(d.id, p * dt / 60, p * 120); } }
  private rest(id: string, n: number, cap: number) { const b = this.s.biz[id]; if (this.hasManager(id)) { this.collect(n, id); return n; } b.till = Math.max(b.till, Math.min(cap, b.till + n)); return 0; }
  get perMinute() { return BUSINESSES.reduce((a, d) => a + (this.hasManager(d.id) ? this.passive(d.id) : 0), 0); }
  get tills() { return BUSINESSES.reduce((a, d) => a + this.s.biz[d.id].till, 0); }
  /** The player passes by a shop and empties its till. */
  collectTill(id: string) { const b = this.s.biz[id], n = Math.floor(b.till); b.till = 0; if (n > 0) this.collect(n, id); return n; }
  offlineHours() { return 2 + this.own('offline'); }
  /** Time away: managers bank their share, the other tills fill up. `cash` is already in the account. */
  offline(now: number) {
    const mins = Math.min(Math.max(0, now - this.s.seen) / 60000, this.offlineHours() * 60); this.s.seen = now; if (mins < 2) return null; let cash = 0, held = 0;
    for (const d of BUSINESSES) { const p = this.passive(d.id), b = this.s.biz[d.id], was = b.till; if (p <= 0) continue; cash += this.rest(d.id, Math.floor(p * mins), p * 120); held += b.till - was; } cash = Math.floor(cash); held = Math.floor(held); return cash + held > 0 ? { mins, cash, held } : null;
  }
}
