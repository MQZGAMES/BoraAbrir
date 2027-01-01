import { BUSINESSES, bizById } from '../data/businesses';
import { ITEMS } from '../data/items';
import type { BusinessDef, UnlockDef } from '../data/types';
import { ACHIEVEMENTS, DAILY, EQUIP_MAX, OWNER, PERKS, SKINS, Stat, TEAM, UpgradeDef, equipCost, levelNeed } from '../data/progress';

export interface BizSave {
  open: boolean; done: string[]; paid: Record<string, number>; eq: Record<string, number>; team: Record<string, number>;
  stock: Record<string, Record<string, number>>; cash: Record<string, number>; rate: number; served: number; earned: number; branches: number; till: number; complete?: boolean;
}
export interface Mission { kind: 'serve' | 'sell' | 'earn' | 'build' | 'upgrade' | 'clean' | 'gift'; item?: string; need: number; got: number; stars: number; cash: number; }
export interface Save {
  v: 1; money: number; stars: number; level: number; xp: number; owner: Record<string, number>; perks: Record<string, number>; skins: string[]; skin: string;
  biz: Record<string, BizSave>; cur: string; stats: Partial<Record<Stat, number>>; ach: Record<string, number>; missions: Mission[]; tut: number; seen: number; played: number;
  daily: { day: string; streak: number }; set: { music: number; sfx: number; haptic: boolean; quality: 'auto' | 'high' | 'low' }; ledger: { gross: number; cogs: number; wages: number; tips: number; invest: number };
}
const blank = (): BizSave => ({ open: false, done: [], paid: {}, eq: {}, team: {}, stock: {}, cash: {}, rate: 0, served: 0, earned: 0, branches: 0, till: 0, complete: false });
export const newSave = (now = 0): Save => ({
  v: 1, money: 0, stars: 0, level: 1, xp: 0, owner: {}, perks: {}, skins: ['start'], skin: 'start', biz: Object.fromEntries(BUSINESSES.map((b, i) => [b.id, { ...blank(), open: i === 0 }])), cur: BUSINESSES[0].id,
  stats: { opened: 1 }, ach: {}, missions: [], tut: 0, seen: now, played: 0, daily: { day: '', streak: 0 }, set: { music: .6, sfx: .8, haptic: true, quality: 'auto' }, ledger: { gross: 0, cogs: 0, wages: 0, tips: 0, invest: 0 },
});
const nums = (o: unknown): Record<string, number> => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^[\w:-]{1,40}$/.test(k) && Number.isFinite(v) && (v as number) >= 0)) as Record<string, number>;
const KINDS = ['serve', 'sell', 'earn', 'build', 'upgrade', 'clean', 'gift'];
/** Tolerates partial, old or damaged data: anything invalid falls back to the default. */
export function readSave(raw: string | null, now = 0): Save {
  const d = newSave(now); if (!raw) return d;
  try {
    const s = JSON.parse(raw) as Save; if (!s || s.v !== 1 || typeof s.biz !== 'object') return d;
    const out = { ...d, ...s, set: { ...d.set, ...s.set }, ledger: { ...d.ledger, ...s.ledger }, daily: { ...d.daily, ...s.daily }, biz: { ...d.biz } };
    for (const b of BUSINESSES) { const v = { ...blank(), ...(s.biz[b.id] ?? d.biz[b.id]) }; v.open = !!v.open; v.complete = !!v.complete; for (const k of ['paid', 'eq', 'team', 'cash'] as const) v[k] = nums(v[k]); v.stock = Object.fromEntries(Object.entries(v.stock && typeof v.stock === 'object' ? v.stock : {}).map(([k, o]) => [k, nums(o)])); v.done = [...new Set(Array.isArray(v.done) ? v.done : [])].filter(id => b.unlocks.some(u => u.id === id)); for (const k of ['rate', 'served', 'earned', 'branches', 'till'] as const) if (!Number.isFinite(v[k]) || v[k] < 0) v[k] = 0; out.biz[b.id] = v; }
    for (const k of ['money', 'stars', 'xp', 'played', 'seen'] as const) if (!Number.isFinite(out[k]) || out[k] < 0) out[k] = d[k];
    if (!Number.isFinite(out.level) || out.level < 1) out.level = 1;
    if (!out.biz[out.cur]?.open) out.cur = BUSINESSES[0].id; out.biz[BUSINESSES[0].id].open = true;
    if (!SKINS.some(k => k.id === out.skin)) out.skin = 'start'; out.missions = (Array.isArray(out.missions) ? out.missions : []).filter(m => m && KINDS.includes(m.kind) && (m.kind === 'sell' ? !!ITEMS[m.item!] : !m.item) && [m.need, m.got, m.stars, m.cash].every(n => Number.isFinite(n) && n >= 0) && m.need > 0).slice(0, 3);
    for (const k of ['owner', 'perks', 'stats', 'ach'] as const) out[k] = nums(out[k]) as never; const l = nums(out.ledger); for (const k of ['gross', 'cogs', 'wages', 'tips', 'invest'] as const) out.ledger[k] = l[k] ?? 0;
    out.skins = [...new Set(['start', ...(Array.isArray(out.skins) ? out.skins : [])])].filter(id => SKINS.some(k => k.id === id)); if (!out.skins.includes(out.skin)) out.skin = 'start'; out.tut = Number(out.tut) || 0;
    out.daily = { day: String(out.daily.day ?? '').slice(0, 10), streak: Math.max(0, Number(out.daily.streak) || 0) }; const q = out.set, v01 = (n: unknown, d: number) => typeof n === 'number' && n >= 0 && n <= 1 ? n : d; q.music = v01(q.music, .6); q.sfx = v01(q.sfx, .8); q.haptic = q.haptic !== false; if (!['auto', 'high', 'low'].includes(q.quality)) q.quality = 'auto';
    return out;
  } catch { return d; }
}
const SUF = ['', ' mil', ' mi', ' bi', ' tri', ' qua', ' qui', ' sex', ' sep'];
/** 1234 → "1.234", 45200 → "45,2 mil" */
export function fmt(n: number): string {
  n = Math.floor(n + 1e-6); if (n < 1e4) return n.toLocaleString('pt-BR'); let i = 0, v = n; while (v >= 1000 && i < SUF.length - 1) { v /= 1000; i++; }
  return (v >= 100 ? Math.floor(v).toString() : (Math.floor(v * 10) / 10).toString().replace('.', ',')) + SUF[i];
}
export type Notice = { t: 'level'; level: number; stars: number; cash: number } | { t: 'ach'; name: string; icon: string; stars: number } | { t: 'mission'; m: Mission } | { t: 'complete'; biz: BusinessDef };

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
    return ITEMS[item].price * biz.scale * (1 + (lv - 1) * .1) * this.incomeMul * (1 + this.s.biz[biz.id].branches * .05);
  }

  /* ── cash ── */
  add(n: number) { this.s.money += n; this.dirty = true; }
  pay(n: number) { if (this.s.money + 1e-6 < n) return false; this.s.money -= n; this.s.ledger.invest += n; this.dirty = true; return true; }
  /** Revenue collected from a pile. */
  collect(n: number) { this.add(n); this.s.stats.earned = (this.s.stats.earned ?? 0) + n; this.b().earned += n; this.checkAch('earned'); this.progress('earn', n); }

  /* ── xp, missions, achievements ── */
  xp(n: number) { this.s.xp += n; while (this.s.xp >= levelNeed(this.s.level)) { this.s.xp -= levelNeed(this.s.level); this.s.level++; const cash = Math.round(Math.max(40, this.income(this.s.cur) * .5)); this.s.stars++; this.add(cash); this.notices.push({ t: 'level', level: this.s.level, stars: 1, cash }); } }
  checkAch(k: Stat) { for (const a of ACHIEVEMENTS) if (a.stat === k) { const t = this.s.ach[a.id] ?? 0; if (t < a.tiers.length && (this.s.stats[k] ?? 0) >= a.tiers[t]) { this.s.ach[a.id] = t + 1; this.s.stars += t + 1; this.notices.push({ t: 'ach', name: a.name, icon: a.icon, stars: t + 1 }); this.dirty = true; } } }
  addMission() {
    const d = this.def, b = this.b(), have = new Set(this.s.missions.map(m => m.kind + (m.item ?? ''))), p = b.done.length, r = this.rnd;
    const items = this.sellable(d.id), opts: Mission[] = [], base = Math.max(25 * d.scale, this.income(d.id) * .8), m = (kind: Mission['kind'], need: number, stars = 1, mul = 1, item?: string) => opts.push({ kind, item, need: Math.round(need), got: 0, stars, cash: Math.round(base * mul) });
    m('serve', 8 + p * 2.5); for (const i of items) m('sell', 10 + p * 2.5, 1, 1, i); m('earn', Math.max(60 * d.scale, this.income(d.id) * 2.2), 1, .8);
    if (p < d.unlocks.length - 1) m('build', p < 4 ? 1 : 2, 1, .8); if (p > 2) m('upgrade', 2, 1, .8); if (p > 6) { m('gift', 1, 1, .7); if (d.dirty) m('clean', 6, 1, 1); }
    const free = opts.filter(o => !have.has(o.kind + (o.item ?? ''))); if (free.length) this.s.missions.push(free[Math.floor(r() * free.length)]);
  }
  /** Swaps goals that cannot be finished in the current shop. Finished ones stay to be claimed. */
  fitMissions() { const d = this.def, can = this.sellable(d.id), left = d.unlocks.length - this.b().done.length; this.s.missions = this.s.missions.filter(m => m.got >= m.need || !((m.item && !can.includes(m.item)) || (m.kind === 'clean' && !d.dirty) || (m.kind === 'build' && m.need - m.got > left))); for (let i = this.s.missions.length; i < 3; i++) this.addMission(); }
  progress(kind: Mission['kind'], n = 1, item?: string) { for (const m of this.s.missions) if (m.kind === kind && (!m.item || m.item === item) && m.got < m.need) { m.got = Math.min(m.need, m.got + n); if (m.got >= m.need) { this.notices.push({ t: 'mission', m }); } } }
  claim(i: number) { const m = this.s.missions[i]; if (!m || m.got < m.need) return null; this.s.missions.splice(i, 1); this.add(m.cash); this.s.stars += m.stars; this.stat('missions'); this.addMission(); this.dirty = true; return m; }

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
    delete b.paid[u.id]; b.done.push(u.id); this.stat('built'); this.progress('build'); if (u.hire) this.stat('hired'); this.xp(6);
    if (b.done.length === this.def.unlocks.length && !b.complete) { b.complete = true; this.s.stars += 10; this.stat('complete'); this.notices.push({ t: 'complete', biz: this.def }); }
    return true;
  }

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
  buySkin(id: string) { const k = SKINS.find(x => x.id === id)!; if (!this.s.skins.includes(id)) { if (this.s.stars < k.cost) return false; this.s.stars -= k.cost; this.s.skins.push(id); } this.s.skin = id; this.dirty = true; return true; }

  /* ── empire ── */
  canOpen(id: string) { const i = BUSINESSES.findIndex(b => b.id === id); return !this.s.biz[id].open && (i === 0 || this.s.biz[BUSINESSES[i - 1].id].open); }
  open(id: string) { const d = bizById(id); if (!this.canOpen(id) || !this.pay(d.open)) return false; this.s.biz[id].open = true; this.stat('opened'); this.xp(15); return true; }
  branchCost(id: string) { const d = bizById(id); return Math.round(d.unlocks[d.unlocks.length - 1].cost * d.scale * 2.5 * Math.pow(1.55, this.s.biz[id].branches)); }
  branch(id: string) { const b = this.s.biz[id]; if (!b.complete || !this.pay(this.branchCost(id))) return false; b.branches++; this.stat('branches'); this.xp(20); return true; }
  /** Average profit per minute measured while you play there. */
  income(id: string) { return this.s.biz[id].rate; }
  hasManager(id: string) { const d = bizById(id); return d.unlocks.some(u => u.hire?.role === 'manager' && this.s.biz[id].done.includes(u.id)); }
  /** Profit per minute without you: needs a manager to be meaningful. */
  passive(id: string) { const b = this.s.biz[id]; if (!b.open) return 0; return b.rate * ((this.hasManager(id) ? .5 : b.done.length > 3 ? .08 : 0) + b.branches * .2) * (1 + this.perk('p_sleep') * .08); }
  /** Other shops keep earning while you run one of them; cash waits in the till (up to 2 h). */
  background(dt: number) { for (const d of BUSINESSES) { const b = this.s.biz[d.id], p = this.passive(d.id) - (d.id === this.s.cur ? b.rate * (this.hasManager(d.id) ? .5 : b.done.length > 3 ? .08 : 0) * (1 + this.perk('p_sleep') * .08) : 0); if (p > 0) b.till = Math.min(p * 120, b.till + p * dt / 60); } }
  get tills() { return BUSINESSES.reduce((a, d) => a + this.s.biz[d.id].till, 0); }
  collectTill(id: string) { const b = this.s.biz[id], n = Math.floor(b.till); b.till = 0; if (n > 0) { this.add(n); this.s.stats.earned = (this.s.stats.earned ?? 0) + n; b.earned += n; this.checkAch('earned'); } return n; }
  offlineHours() { return 2 + this.own('offline'); }
  offline(now: number) { const mins = Math.min(Math.max(0, now - this.s.seen) / 60000, this.offlineHours() * 60); this.s.seen = now; if (mins < 2) return null; let n = 0; for (const d of BUSINESSES) n += this.passive(d.id) * mins; n = Math.floor(n); return n > 0 ? { mins, cash: n } : null; }
  dailyReady(day: string) { return this.s.daily.day !== day; }
  takeDaily(day: string, yesterday: string) { if (!this.dailyReady(day)) return null; this.s.daily.streak = this.s.daily.day === yesterday ? this.s.daily.streak + 1 : 1; this.s.daily.day = day; const i = (this.s.daily.streak - 1) % 7, stars = DAILY[i], cash = Math.round(Math.max(50, this.income(this.s.cur) * 2) * (1 + i * .25)); this.s.stars += stars; this.add(cash); this.stat('days'); return { stars, cash, day: i }; }
}
