import { BUSINESSES } from '../data/businesses';
import { newId, readSave, type Save } from '../sim/game';
import { ConnectError, FOLDER, GitHub, GitHubError, connectAccount, explain, type Account, type RemoteFile } from './github';

/** For each device, the moment of its last progress contained in a copy. */
export type Vec = Record<string, number>;
export const compare = (a: Vec, b: Vec): 'same' | 'ahead' | 'behind' | 'split' => { let more = false, less = false; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = (a[k] ?? 0) - (b[k] ?? 0); if (d > 0) more = true; if (d < 0) less = true; } return more && less ? 'split' : more ? 'ahead' : less ? 'behind' : 'same'; };
const merge = (a: Vec, b: Vec): Vec => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] ?? 0, b[k]); return o; };
const vecOf = (o: unknown): Vec => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^[a-z0-9]{1,24}$/.test(k) && Number.isFinite(v) && (v as number) >= 0).slice(0, 200)) as Vec;
const obj = (raw: string | null): Record<string, any> => { try { const o = JSON.parse(raw ?? ''); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };

/** One file per player. `gone`: the player was deleted; the file stays so that every device finds out. */
interface Remote { v: 1; game: 'boraabrir'; at: number; phone: boolean; vec: Vec; save?: Save; gone?: boolean; }
/** What this browser knows about one player. `sent`: newest `rev` already on GitHub. `sha`: version seen there ('' = no file, missing = never looked). */
interface Slot { rev: number; print: string; vec: Vec; sent: number; sha?: string; repo: string; gone?: boolean; }
/** keep: this device is up to date or ahead · take: another device went further, its progress was written here · split: both moved on, the player decides · gone: deleted on another device */
export type Verdict = 'off' | 'keep' | 'take' | 'split' | 'gone' | 'error';
export interface Card { name: string; level: number; money: number; stars: number; shops: number; at: number; phone: boolean; }
export const cardOf = (s: Save, phone = false): Card => ({ name: s.name || 'Jogador', level: s.level, money: s.money, stars: s.stars, shops: BUSINESSES.filter(b => s.biz[b.id].open).length, at: s.seen, phone });
export interface CloudIO { /** players of this browser */ ids(): string[]; read(id: string): string | null; write(id: string, raw: string): void; remove(id: string): void; /** small notes of the sync */ get(key: string): string | null; set(key: string, raw: string | null): void; phone: boolean; now?(): number; fetch?: typeof fetch; gap?: number; }

/** Clocks and settings do not count as progress. */
export const fingerprint = (s: Save) => { const { seen, played, set, ...rest } = s, t = JSON.stringify(rest); let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36) + t.length.toString(36); };

/**
 * Keeps the players of this browser and one private repository in step, one file per player.
 * The browser always saves first; the player in the game goes to GitHub at most once a minute, plus once when the game is hidden.
 */
export class Cloud {
  state: 'off' | 'ok' | 'busy' | 'error' | 'split' = 'off'; message = ''; /** players that moved on in two places */ splits = new Map<string, { here: Card; there: Card; remote: Remote; sha: string }>();
  onChange: () => void = () => 0; /** further progress of the player in the game was written in this browser: the game must start again */ onTake: () => void = () => 0; /** the player in the game was deleted on another device */ onGone: () => void = () => 0;
  /** player in the game */ active = ''; private device: string; private who: Account | null = null; private hub: GitHub | null = null; private tried = 0; private timer = 0 as unknown as ReturnType<typeof setTimeout>; private line: Promise<unknown> = Promise.resolve(); private dead = false; /** the token is no longer valid */ private halt = false; private gap: number;
  constructor(private io: CloudIO) {
    this.gap = io.gap ?? 60_000; const d = io.get('device') ?? ''; this.device = /^[a-z0-9]{8,24}$/.test(d) ? d : newId(); if (d !== this.device) io.set('device', this.device);
    const a = obj(io.get('account')) as Partial<Account>; if (typeof a.token === 'string' && a.token && /^[\w-]+\/[\w.-]+$/.test(a.repo ?? '') && /^[\w-]+$/.test(a.login ?? '')) this.who = { token: a.token, login: a.login!, repo: a.repo!, avatar: String(a.avatar ?? '') }; this.plug();
  }
  get account(): Omit<Account, 'token'> | null { return this.who; } get on() { return !!this.who; } get last() { return Number(this.io.get('last')) || 0; } /** the token no longer works */ get expired() { return this.halt; }
  private now() { return this.io.now?.() ?? Date.now(); }
  private plug() { this.hub = this.who && new GitHub(this.who.token, this.io.fetch); this.tried = 0; this.splits.clear(); this.halt = false; clearTimeout(this.timer); this.timer = 0 as never; this.tell(this.who ? 'ok' : 'off'); }
  private tell(s: Cloud['state'], m = '') { this.state = s === 'ok' && this.splits.has(this.active) ? 'split' : s; this.message = this.state === 'split' ? 'Este jogador tem dois progressos diferentes. Escolha com qual ficar.' : m; this.onChange(); }
  /** Read from the browser each time: another tab may be playing with another player. */
  private slot(id: string): Slot { const o = obj(this.io.get('p.' + id)), repo = this.who?.repo ?? String(o.repo ?? ''), same = o.repo === repo; return { rev: Number(o.rev) || 0, print: String(o.print ?? ''), vec: vecOf(o.vec), repo, sent: same ? Number(o.sent ?? -1) : -1, sha: same && typeof o.sha === 'string' ? o.sha : undefined, gone: same && !!o.gone }; }
  private put(id: string, s: Slot) { this.io.set('p.' + id, JSON.stringify(s)); }
  private mine(s: Slot): Vec { return { ...s.vec, [this.device]: s.rev }; }
  /** One request at a time, in order. */
  private queue<T>(f: () => Promise<T>): Promise<T> { const p = this.line.then(f, f); this.line = p.catch(() => 0); return p; }

  /** The game is now playing with this player. */
  open(id: string) { this.active = id; if (this.state === 'ok') this.tell('ok'); }
  /** Ends when everything asked so far has been answered. */
  idle(): Promise<unknown> { return this.line; }
  /** Told about every save of the player in the game. `force` marks progress that replaces everything before it (restored code, new start). */
  note(save: Save, force = false) { const s = this.slot(this.active), p = fingerprint(save); if (p !== s.print || force) { s.print = p; s.rev = Math.max(this.now(), s.rev + 1); this.put(this.active, s); } this.plan(); }
  private get due() { if (!this.on || this.dead || !this.active || this.splits.has(this.active)) return false; const s = this.slot(this.active); return s.sent !== s.rev; }
  private plan() { if (this.halt || this.timer || !this.due) return; this.timer = setTimeout(() => { this.timer = 0 as never; void this.push(this.active); }, Math.max(0, this.tried + this.gap - this.now())); }
  /** The game is going to the background: what is missing leaves now. */
  async flush(): Promise<void> { clearTimeout(this.timer); this.timer = 0 as never; if (this.due) await this.push(this.active, true); }
  /** The internet is back. */
  wake() { if (this.state !== 'error' || this.halt) return; clearTimeout(this.timer); this.timer = 0 as never; this.tried = 0; if (this.active) this.plan(); else void this.sync(); }
  /** Stops for good: this page is about to be replaced. */
  stop() { this.dead = true; clearTimeout(this.timer); }

  /** All players, both ways. The answer is about the player in the game. */
  sync(): Promise<Verdict> { return this.queue(() => this.guard(() => this.all())); }
  private push(id: string, keepalive = false): Promise<Verdict> { return this.queue(() => this.guard(() => this.send(id, keepalive))); }
  private async guard(f: () => Promise<Verdict>): Promise<Verdict> {
    if (!this.hub || this.dead) return 'off'; this.tried = this.now(); const hub = this.hub; this.tell('busy');
    try { const v = await f(); if (hub !== this.hub || this.dead) return 'off'; this.io.set('last', '' + this.now()); this.tell('ok'); this.plan(); return v; }
    catch (e) { if (hub !== this.hub || this.dead) return 'off'; this.halt = e instanceof GitHubError && e.status === 401; this.tell('error', explain(e)); this.plan(); return 'error'; }
  }
  private path(id: string) { return `${FOLDER}/${id}.json`; }
  private async all(): Promise<Verdict> {
    const repo = this.who!.repo, there = new Map<string, string>(); for (const f of await this.hub!.list(repo, FOLDER)) { const m = /^([a-z0-9]{6,24})\.json$/.exec(f.name); if (m) there.set(m[1], f.sha); }
    const here = new Set(this.io.ids()), look = [...there].filter(([id, sha]) => { const s = this.slot(id); return s.sha !== sha || (!here.has(id) && !s.gone); }).map(([id]) => id); let out: Verdict = 'keep';
    for (let i = 0; i < look.length && !this.dead; i += 6) { const ids = look.slice(i, i + 6), files = await Promise.all(ids.map(id => this.hub!.read(repo, this.path(id)))); ids.forEach((id, k) => { const v = this.settle(id, files[k]); if (id === this.active) out = v; }); }
    for (const id of new Set([...this.io.ids(), ...this.leaving])) { if (this.dead) break; if (this.splits.has(id)) continue; if (!there.has(id)) { const s = this.slot(id); s.sha = ''; s.sent = -1; this.put(id, s); } const v = await this.send(id); if (id === this.active && v !== 'keep') out = v; }
    return this.splits.has(this.active) ? 'split' : out;
  }
  /** Compares the copy of GitHub with the one of this browser. */
  private settle(id: string, f: RemoteFile | null): Verdict {
    const s = this.slot(id), raw = this.io.read(id), mine = this.mine(s), keep = (sent: number, vec = s.vec): Verdict => { s.sha = f?.sha ?? ''; s.sent = sent; s.vec = vec; this.put(id, s); return 'keep'; }; this.splits.delete(id); if (!f) return keep(-1);
    // A file somebody broke by hand is replaced by the next version; the history of the repository keeps it.
    const r = obj(f.text) as Partial<Remote>; if (Number(r.v) > 1) throw new ConnectError('Este progresso é de uma versão mais nova do jogo. Recarregue a página.'); if (r.game !== 'boraabrir' || (!r.gone && typeof r.save?.biz !== 'object')) return keep(-1);
    const vec = vecOf(r.vec), c = compare(mine, vec), seen = vec[this.device] ?? 0;
    if (r.gone) { if (raw && (c === 'ahead' || c === 'split')) return keep(-1, merge(mine, vec)); if (raw) this.io.remove(id); this.leave(id, false); s.gone = true; s.rev = seen; keep(seen, vec); if (id === this.active) this.onGone(); return 'gone'; }
    const there: Remote = { v: 1, game: 'boraabrir', at: Number(r.at) || 0, phone: !!r.phone, vec, save: readSave(JSON.stringify(r.save)) };
    if (s.gone && (c === 'ahead' || c === 'same')) return keep(seen === s.rev ? -1 : seen);
    if (!raw || c === 'behind') { this.take(id, there, f.sha); return 'take'; }
    if (c === 'split') { this.splits.set(id, { here: cardOf(readSave(raw), this.io.phone), there: cardOf(there.save!, there.phone), remote: there, sha: f.sha }); return 'split'; }
    return keep(seen);
  }
  private take(id: string, r: Remote, sha: string) { const rev = r.vec[this.device] ?? 0; this.leave(id, false); this.io.write(id, JSON.stringify(r.save)); this.put(id, { rev, print: fingerprint(r.save!), vec: r.vec, sent: rev, sha, repo: this.who!.repo }); if (id === this.active) this.onTake(); }
  private async send(id: string, keepalive = false, again = true): Promise<Verdict> {
    const repo = this.who!.repo; let s = this.slot(id); if (s.sha === undefined) { const v = this.settle(id, await this.hub!.read(repo, this.path(id))); if (v !== 'keep') return v; s = this.slot(id); }
    const raw = this.io.read(id); if ((!raw && !s.gone) || s.sent === s.rev) return 'keep'; if (!s.rev) { s.rev = this.now(); this.put(id, s); }
    const rev = s.rev, vec = this.mine(s), base = { v: 1 as const, game: 'boraabrir' as const, at: this.now(), phone: this.io.phone, vec }, save = s.gone ? undefined : readSave(raw), c = save && cardOf(save); let sha: string;
    try { sha = await this.hub!.write(repo, this.path(id), JSON.stringify((save ? { ...base, save } : { ...base, gone: true }) satisfies Remote), s.sha || null, c ? `${c.name}: nível ${c.level}, ${c.shops} ${c.shops > 1 ? 'negócios' : 'negócio'}` : 'Jogador apagado', keepalive); }
    catch (e) { const n = (e as GitHubError).status; if (again && (n === 409 || n === 422)) { s = this.slot(id); delete s.sha; this.put(id, s); return this.send(id, keepalive, false); } throw e; }
    s = this.slot(id); s.sha = sha; s.sent = rev; s.vec = vec; this.put(id, s); if (!save) this.leave(id, false); return 'keep';
  }

  /** Deleted here, still to be told to GitHub. */
  private get leaving(): string[] { try { const l = JSON.parse(this.io.get('leaving') ?? '[]'); return Array.isArray(l) ? l.filter(id => typeof id === 'string' && this.slot(id).gone) : []; } catch { return []; } }
  private leave(id: string, add: boolean) { const l = this.leaving.filter(x => x !== id); if (add) l.push(id); this.io.set('leaving', l.length ? JSON.stringify(l) : null); }
  /** Deletes a player here and, if connected, on GitHub. */
  async remove(id: string): Promise<Verdict> { this.io.remove(id); this.splits.delete(id); if (!this.on) { this.io.set('p.' + id, null); return 'off'; } const s = this.slot(id); s.gone = true; s.rev = Math.max(this.now(), s.rev + 1); this.put(id, s); this.leave(id, true); return this.sync(); }
  /** The player picked one of two different progresses, or keeps both: the one of this device becomes another player. */
  async choose(id: string, side: 'here' | 'there' | 'both'): Promise<Verdict> {
    const two = this.splits.get(id), raw = this.io.read(id); if (!two || !raw) return 'off'; this.splits.delete(id);
    if (side === 'here') { const s = this.slot(id); s.vec = merge(this.mine(s), two.remote.vec); s.rev = Math.max(this.now(), s.rev + 1); s.sha = two.sha; s.sent = -1; this.put(id, s); return this.push(id); }
    if (side === 'both') { const save = readSave(raw); save.name = `${(save.name || 'Jogador').slice(0, 14)} 2`; this.io.write(newId(), JSON.stringify(save)); }
    this.take(id, two.remote, two.sha); this.tell('ok'); if (side === 'both') await this.sync(); return 'take';
  }
  async connect(token: string, repo: string): Promise<Verdict> { this.who = await connectAccount(token, repo, this.io.fetch); this.io.set('account', JSON.stringify(this.who)); this.io.set('last', null); this.plug(); return this.sync(); }
  /** Forgets the token. The players stay here and on GitHub. */
  disconnect() { this.who = null; this.io.set('account', null); this.io.set('last', null); this.plug(); }
}
