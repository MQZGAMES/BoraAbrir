import { newSave, readSave, type Save } from './sim/game';

const KEY = 'boraabrir.save.v1';
/** Progress in the browser, with a backup copy of the last good state and a portable code. */
export const store = {
  load(now: number): Save { try { const raw = localStorage.getItem(KEY); if (raw) { try { JSON.parse(raw); return readSave(raw, now); } catch { return readSave(localStorage.getItem(KEY + '.bak'), now); } } return readSave(localStorage.getItem(KEY + '.bak'), now); } catch { return newSave(now); } },
  save(s: Save, backup = false): boolean { try { const raw = JSON.stringify(s); localStorage.setItem(KEY, raw); if (backup) localStorage.setItem(KEY + '.bak', raw); return true; } catch { return false; } },
  clear() { try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '.bak'); } catch { /* private mode */ } },
  encode: (s: Save) => 'BORA1.' + btoa(unescape(encodeURIComponent(JSON.stringify(s)))),
  decode(code: string, now: number): Save | null { try { const t = code.trim(); if (!t.startsWith('BORA1.')) return null; const raw = decodeURIComponent(escape(atob(t.slice(6)))), s = JSON.parse(raw); return s?.v === 1 && s.biz && typeof s.biz === 'object' ? readSave(raw, now) : null; } catch { return null; } },
  /** Another tab wrote the progress. */
  onForeign(f: () => void) { addEventListener('storage', e => { if (e.key === KEY || e.key === null) f(); }); },
};
