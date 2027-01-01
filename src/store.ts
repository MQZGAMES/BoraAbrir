import { BUSINESSES } from './data/businesses';
import { newId, readSave, type Save } from './sim/game';

/** Version 2.2 and older had a single player, kept here. */
const OLD = 'boraabrir.save.v1', P = 'boraabrir.p.', CLOUD = 'boraabrir.cloud.', NOW = 'boraabrir.now', NEWS = 'boraabrir.news';
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k: string, v: string) => { try { localStorage.setItem(k, v); return true; } catch { return false; /* full or private mode */ } }, drop = (k: string) => { try { localStorage.removeItem(k); } catch { /* private mode */ } };
const tab = { get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null) => { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* private mode */ } } };
const sound = (raw: string | null) => { try { return !!raw && !!JSON.parse(raw); } catch { return false; } };

/** Players in the browser, each with a backup copy of the last good state and a portable code. */
export const store = {
  ids(): string[] { try { return Object.keys(localStorage).filter(k => k.startsWith(P) && /^[a-z0-9]{6,24}$/.test(k.slice(P.length))).map(k => k.slice(P.length)); } catch { return []; } },
  load(id: string, now: number): Save { const raw = get(P + id); return readSave(sound(raw) ? raw : get(P + id + '.bak'), now); },
  save(id: string, s: Save, backup = false): boolean { const raw = JSON.stringify(s), ok = put(P + id, raw); if (ok && backup) put(P + id + '.bak', raw); return ok; },
  remove(id: string) { drop(P + id); drop(P + id + '.bak'); },
  raw: (id: string) => { const raw = get(P + id); return raw === null || sound(raw) ? raw : get(P + id + '.bak') ?? raw; }, putRaw: (id: string, raw: string) => { put(P + id, raw); },
  note: (k: string) => get(CLOUD + k), putNote: (k: string, raw: string | null) => { if (raw === null) drop(CLOUD + k); else put(CLOUD + k, raw); },
  /** The only player of an older version becomes the first of the list. The old copy goes away only after the new one is safely written. */
  migrate(now: number) {
    const raw = [get(OLD), get(OLD + '.bak')].find(sound); if (!raw) return; const s = readSave(raw, now), id = newId(); s.name ||= 'Jogador 1';
    if (s.money < 1 && s.level < 2 && BUSINESSES.every(b => !s.biz[b.id].served && !s.biz[b.id].done.length) || (this.save(id, s, true) && get(P + id) === JSON.stringify(s))) { drop(OLD); drop(OLD + '.bak'); }
  },
  /** Player of this tab: reloading the page goes straight back to the game. */
  get now() { const id = tab.get(NOW) ?? ''; return this.ids().includes(id) ? id : ''; }, set now(id: string) { tab.set(NOW, id || null); },
  /** A message for after the page starts again. */
  tell(what: 'take' | 'gone') { tab.set(NEWS, what); }, told() { const t = tab.get(NEWS); tab.set(NEWS, null); return t; },
  encode: (s: Save) => 'BORA1.' + btoa(unescape(encodeURIComponent(JSON.stringify(s)))),
  decode(code: string, now: number): Save | null { try { const t = code.trim(); if (!t.startsWith('BORA1.')) return null; const raw = decodeURIComponent(escape(atob(t.slice(6)))), s = JSON.parse(raw); return s?.v === 1 && s.biz && typeof s.biz === 'object' ? readSave(raw, now) : null; } catch { return null; } },
  /** Another tab wrote this player. */
  onForeign(id: string, f: () => void) { addEventListener('storage', e => { if (e.key === P + id || e.key === null) f(); }); },
};
