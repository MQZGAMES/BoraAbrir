import { describe, expect, it } from 'vitest';
import { Cloud, compare, fingerprint } from '../src/cloud/sync';
import { connectAccount, fromBase64, toBase64 } from '../src/cloud/github';
import { cleanName, newSave, readSave, type Save } from '../src/sim/game';

/** A GitHub with one account, with the same rules the real one applies to files. */
class FakeHub {
  files = new Map<string, { text: string; sha: string }>(); log: string[] = []; commits: string[] = []; repos: Record<string, { private: boolean; push: boolean }> = { 'ana/boraabrir-saves': { private: true, push: true } }; down = false; token = 'github_pat_ok'; canCreate = false; canWrite = true; n = 0; slow: (() => void) | null = null;
  fetch = (async (url: string, o: RequestInit) => {
    const say = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status }), path = url.replace('https://api.github.com', ''), m = o.method!, h = o.headers as Record<string, string>; this.log.push(`${m} ${path}`);
    if (this.slow && m === 'GET' && path.includes('/contents/')) { const f = this.slow; this.slow = null; f(); } if (this.down) throw new TypeError('Failed to fetch'); if (h.Authorization !== `Bearer ${this.token}`) return say(401); if (path === '/user') return say(200, { login: 'ana', avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4' });
    if (path === '/user/repos') { if (!this.canCreate) return say(403); const { name, private: p } = JSON.parse(o.body as string); this.repos['ana/' + name] = { private: p, push: true }; return say(201, { full_name: 'ana/' + name, private: p }); }
    const [, full, file] = /^\/repos\/([^/]+\/[^/]+)(?:\/contents\/(.+))?$/.exec(path)!, r = this.repos[full]; if (!r) return say(404); if (!file) return say(200, { full_name: full, private: r.private, permissions: { push: r.push } });
    if (m === 'GET' && !file.endsWith('.json')) { const l = [...this.files].filter(([k]) => k.startsWith(`${full}:${file}/`)).map(([k, v]) => ({ name: k.split('/').pop(), sha: v.sha, type: 'file' })); return l.length ? say(200, l) : say(404); }
    const k = full + ':' + file, cur = this.files.get(k); if (m === 'GET') return cur ? say(200, { type: 'file', content: toBase64(cur.text).replace(/(.{60})/g, '$1\n'), sha: cur.sha }) : say(404);
    if (!this.canWrite) return say(403); const b = JSON.parse(o.body as string); if (cur && !b.sha) return say(422); if ((cur?.sha ?? undefined) !== b.sha) return say(409); const sha = 's' + ++this.n; this.files.set(k, { text: fromBase64(b.content), sha }); this.commits.push(b.message); return say(200, { content: { sha } });
  }) as unknown as typeof fetch;
  file(id: string) { const f = this.files.get(`ana/boraabrir-saves:boraabrir/${id}.json`); return f ? JSON.parse(f.text) : null; }
  money(id: string) { return this.file(id)?.save?.money; } get puts() { return this.log.filter(l => l.startsWith('PUT')).length; }
}
let clock = 1_000_000;
/** One browser: its own storage, same rules as main.ts. */
class Device {
  disk = new Map<string, string>(); notes = new Map<string, string>(); cloud!: Cloud; taken = 0; gone = 0;
  constructor(private hub: FakeHub, private gap = 1e9) { this.boot(); }
  /** The page starts again, with a player already picked or not. */
  boot(id = '') {
    this.cloud?.stop(); this.cloud = new Cloud({ ids: () => [...this.disk.keys()], read: k => this.disk.get(k) ?? null, write: (k, r) => { this.disk.set(k, r); }, remove: k => { this.disk.delete(k); }, get: k => this.notes.get(k) ?? null, set: (k, r) => { if (r === null) this.notes.delete(k); else this.notes.set(k, r); }, phone: false, now: () => ++clock, fetch: this.hub.fetch, gap: this.gap });
    this.cloud.open(id); this.cloud.onTake = () => { this.taken++; }; this.cloud.onGone = () => { this.gone++; }; return this;
  }
  make(id: string, money = 0) { const s = newSave(++clock, id); s.money = money; this.disk.set(id, JSON.stringify(s)); return this; }
  get(id: string) { return readSave(this.disk.get(id)!, 0); } money(id: string) { return this.disk.has(id) ? this.get(id).money : undefined; }
  play(f: (s: Save) => void) { const id = this.cloud.active, s = this.get(id); f(s); s.seen = ++clock; this.disk.set(id, JSON.stringify(s)); this.cloud.note(s); return this; }
  earn(n: number) { return this.play(s => { s.money += n; }); }
  link() { return this.cloud.connect('github_pat_ok', ''); }
}
const BOB = 'bobbob', EVA = 'evaeva', wait = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Two devices, both with the player "bobbob" in the game. */
const pair = async (money = 10) => { const hub = new FakeHub(), a = new Device(hub).make(BOB, money); a.cloud.open(BOB); await a.link(); const b = new Device(hub); await b.link(); b.boot(BOB); return { hub, a, b }; };

describe('rules', () => {
  it('knows which copy contains the other', () => { expect(compare({ a: 2 }, { a: 2 })).toBe('same'); expect(compare({ a: 3, b: 1 }, { a: 2 })).toBe('ahead'); expect(compare({ a: 2 }, { a: 2, b: 5 })).toBe('behind'); expect(compare({ a: 3 }, { a: 2, b: 5 })).toBe('split'); });
  it('clocks and settings are not progress', () => { const a = newSave(1), b = newSave(99); b.played = 50; b.set.music = 0; expect(fingerprint(a)).toBe(fingerprint(b)); b.money = 1; expect(fingerprint(a)).not.toBe(fingerprint(b)); });
  it('keeps accents through base64', () => { expect(fromBase64(toBase64('ação 🍔 pão'))).toBe('ação 🍔 pão'); });
  it('cleans names', () => { expect(cleanName('  Zé   da <b>Padaria</b> muito longa')).toBe('Zé da bPadaria/b'); expect(cleanName(5)).toBe(''); expect(readSave(JSON.stringify({ ...newSave(), name: 'João' })).name).toBe('João'); });
});
describe('players on GitHub', () => {
  it('does nothing without an account', async () => { const hub = new FakeHub(), d = new Device(hub).make(BOB).boot(BOB).earn(5); await d.cloud.flush(); expect(await d.cloud.sync()).toBe('off'); expect(hub.log).toEqual([]); });
  it('one token carries every player to another device', async () => {
    const hub = new FakeHub(), pc = new Device(hub).make(BOB, 500).make(EVA, 70); expect(await pc.link()).toBe('keep'); expect([hub.money(BOB), hub.money(EVA)]).toEqual([500, 70]); expect(JSON.stringify([...hub.files])).not.toContain('github_pat'); expect(hub.commits[0]).toBe('bobbob: nível 1, 1 negócio');
    const phone = new Device(hub).make('newnew', 3); await phone.link(); expect([...phone.disk.keys()].sort()).toEqual([BOB, EVA, 'newnew']); expect(phone.get(EVA)).toMatchObject({ name: EVA, money: 70 }); await pc.cloud.sync(); expect(pc.money('newnew')).toBe(3);
    phone.boot(EVA).earn(30); await phone.cloud.flush(); expect(hub.money(EVA)).toBe(100); expect(hub.money(BOB)).toBe(500); pc.boot(EVA); expect(await pc.cloud.sync()).toBe('take'); expect(pc.taken).toBe(1); expect(pc.money(EVA)).toBe(100);
  });
  it('reads only what changed', async () => { const { hub, a } = await pair(); await a.cloud.sync(); hub.log = []; await a.cloud.sync(); expect(hub.log).toEqual(['GET /repos/ana/boraabrir-saves/contents/boraabrir']); });
  for (const pick of ['here', 'there', 'both'] as const) it(`asks when both devices moved on and respects "${pick}"`, async () => {
    const { hub, a, b } = await pair(); hub.down = true; a.earn(1000); await a.cloud.flush(); hub.down = false; b.earn(5); await b.cloud.flush(); expect(hub.money(BOB)).toBe(15);
    await a.cloud.flush(); expect(a.cloud.state).toBe('split'); expect(a.cloud.splits.get(BOB)).toMatchObject({ here: { money: 1010 }, there: { money: 15 } }); a.earn(1); await a.cloud.flush(); expect(hub.money(BOB)).toBe(15);
    a.boot(BOB); expect(await a.cloud.sync()).toBe('split'); expect(hub.money(BOB)).toBe(15); expect(await a.cloud.choose(BOB, pick)).toBe(pick === 'here' ? 'keep' : 'take'); const want = pick === 'here' ? 1011 : 15; expect(a.money(BOB)).toBe(want); expect(hub.money(BOB)).toBe(want); expect(a.cloud.state).toBe('ok');
    expect(a.disk.size).toBe(pick === 'both' ? 2 : 1); a.boot(); await a.cloud.sync(); await b.cloud.sync(); expect(b.money(BOB)).toBe(want); if (pick === 'both') expect([...b.disk.keys()].map(k => b.get(k)).map(s => [s.name, s.money])).toContainEqual(['bobbob 2', 1011]);
  });
  it('a closed page whose last answer never arrived is not a conflict', async () => { const { a, b } = await pair(); a.earn(5); const old = a.notes.get('p.' + BOB)!; await a.cloud.flush(); a.notes.set('p.' + BOB, old); await b.cloud.sync(); b.boot(BOB).earn(3); await b.cloud.flush(); a.boot(BOB); expect(await a.cloud.sync()).toBe('take'); expect(a.money(BOB)).toBe(18); });
  it('does not lose what was played while GitHub was answering', async () => { const { hub, a, b } = await pair(); b.earn(10); await b.cloud.flush(); hub.slow = () => { a.earn(5); }; expect(await a.cloud.sync()).toBe('split'); expect(a.money(BOB)).toBe(15); });
  it('a new start replaces the progress everywhere', async () => { const { hub, a, b } = await pair(); const s = newSave(++clock, BOB); b.disk.set(BOB, JSON.stringify(s)); b.cloud.note(s, true); b.boot(BOB); expect(await b.cloud.sync()).toBe('keep'); expect(hub.money(BOB)).toBe(0); expect(await a.cloud.sync()).toBe('take'); expect(a.money(BOB)).toBe(0); });
  it('a deleted player leaves every device, and never comes back by itself', async () => { const { hub, a, b } = await pair(); b.boot(); hub.down = true; await b.cloud.remove(BOB); expect(b.disk.size).toBe(0); hub.down = false; b.boot(); await b.cloud.sync(); expect(b.disk.size).toBe(0); expect(hub.file(BOB)).toMatchObject({ gone: true }); expect(hub.file(BOB).save).toBeUndefined(); expect(await a.cloud.sync()).toBe('gone'); expect(a.gone).toBe(1); expect(a.disk.size).toBe(0); const n = hub.puts; for (const d of [a, b, a]) { d.boot(); await d.cloud.sync(); expect(d.disk.size).toBe(0); } const c = new Device(hub); await c.link(); expect(c.disk.size).toBe(0); expect(hub.puts).toBe(n); });
  it('progress nobody had seen survives a deletion', async () => { const { hub, a, b } = await pair(); hub.down = true; a.earn(900); await a.cloud.flush(); hub.down = false; b.boot(); await b.cloud.remove(BOB); await a.cloud.sync(); expect(a.money(BOB)).toBe(910); expect(hub.money(BOB)).toBe(910); await b.cloud.sync(); expect(b.money(BOB)).toBe(910); });
  it('a repository that lost its files never deletes anything here', async () => { const { hub, a } = await pair(); hub.files.clear(); expect(await a.cloud.sync()).toBe('keep'); expect(a.money(BOB)).toBe(10); expect(hub.money(BOB)).toBe(10); hub.repos['ana/other'] = { private: true, push: true }; await a.cloud.connect('github_pat_ok', 'other'); expect(a.money(BOB)).toBe(10); expect([...hub.files.keys()]).toContain('ana/other:boraabrir/bobbob.json'); });
  it('sends at most one version per interval and none when nothing changed', async () => { const { hub, a } = await pair(), n = hub.puts; for (let i = 0; i < 20; i++) a.earn(1); await wait(30); expect(hub.puts).toBe(n); await a.cloud.flush(); await a.cloud.flush(); a.play(s => { s.played += 9; }); await a.cloud.flush(); expect(hub.puts).toBe(n + 1); });
  it('without internet it goes on and sends later by itself', async () => { const hub = new FakeHub(), a = new Device(hub, 5).make(BOB, 1).boot(BOB); await a.link(); hub.down = true; a.earn(50); await wait(40); expect(a.cloud.state).toBe('error'); hub.down = false; for (let i = 0; i < 60 && hub.money(BOB) !== 51; i++) { clock += 10; await wait(5); } expect(hub.money(BOB)).toBe(51); expect(a.cloud.state).toBe('ok'); a.cloud.stop(); });
  it('an expired token stops the sending, and a new one resumes without asking', async () => { const hub = new FakeHub(), a = new Device(hub, 0).make(BOB, 1).boot(BOB); await a.link(); hub.token = 'github_pat_2'; a.earn(5); await wait(40); expect(a.cloud.message).toContain('token venceu'); expect(a.cloud.expired).toBe(true); const n = hub.log.length; a.earn(5); await wait(40); expect(hub.log.length).toBe(n); a.cloud.disconnect(); expect(JSON.stringify([...a.notes])).not.toContain('github_pat'); expect(await a.cloud.connect('github_pat_2', '')).toBe('keep'); expect(hub.money(BOB)).toBe(11); a.cloud.stop(); });
  it('survives damaged files and hostile content', async () => { const { hub, a } = await pair(), k = 'ana/boraabrir-saves:boraabrir/'; hub.files.set(k + BOB + '.json', { text: '{oops', sha: 'x' }); hub.files.set(k + 'README.json', { text: '1', sha: 'z' }); hub.files.set(k + 'hosthost.json', { text: JSON.stringify({ v: 1, game: 'boraabrir', vec: { '<b>': 1, zz: 5 }, save: { v: 1, name: '<img src=x>', biz: {}, money: '<img>', cur: '<x>' } }), sha: 'y' }); await a.cloud.sync(); expect(a.disk.get('hosthost')).not.toMatch(/[<>]/); a.earn(1); await a.cloud.flush(); expect(hub.money(BOB)).toBe(11); });
});
describe('connecting', () => {
  const go = (hub: FakeHub, token = 'github_pat_ok', repo = '') => connectAccount(token, repo, hub.fetch);
  it('explains what is wrong', async () => { const hub = new FakeHub(); await expect(go(hub, ' ')).rejects.toThrow('Cole o token'); await expect(go(hub, 'bad')).rejects.toThrow('inválido'); await expect(go(hub, 'tokén')).rejects.toThrow('não parece'); await expect(go(hub, undefined, 'a/../b')).rejects.toThrow('inválido'); await expect(go(hub, undefined, 'missing')).rejects.toThrow('não enxerga'); hub.repos['ana/open'] = { private: false, push: true }; await expect(go(hub, undefined, 'open')).rejects.toThrow('público'); hub.repos['ana/ro'] = { private: true, push: false }; await expect(go(hub, undefined, 'ro')).rejects.toThrow('leitura'); hub.down = true; await expect(go(hub)).rejects.toThrow('internet'); });
  it('accepts a name, owner/name or the address, and creates a private repository when the token can', async () => { const hub = new FakeHub(); for (const r of ['', 'boraabrir-saves', 'ana/boraabrir-saves', 'https://github.com/ana/boraabrir-saves/', 'https://github.com/ana/boraabrir-saves.git']) expect((await go(hub, ' github_pat_ok\n', r)).repo).toBe('ana/boraabrir-saves'); hub.canCreate = true; expect((await go(hub, undefined, 'new-one')).repo).toBe('ana/new-one'); expect(hub.repos['ana/new-one'].private).toBe(true); });
  it('says so when the token cannot write', async () => { const hub = new FakeHub(), a = new Device(hub).make(BOB, 1); hub.canWrite = false; expect(await a.link()).toBe('error'); expect(a.cloud.message).toContain('escrita'); });
});
