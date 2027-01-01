import { describe, expect, it } from 'vitest';
import { BEARDS, FACES, HAIRCUTS, WEAR, newLook, readLook, setSex, sorted, tryOn } from '../src/data/wardrobe';
import { PARTS, lookOf } from '../src/gfx/characters';
import { FACE, SHAPED } from '../src/gfx/faces';
import { Builder } from '../src/gfx/builder';

const OWNED = WEAR.map(w => w.id);
describe('faces, beards and clothes', () => {
  it('keeps the look of saves made before there were faces', () => {
    const old: Record<string, unknown> = { ...newLook(), hair: 'h_curly', beard: 2, skin: 4 }; delete old.face; const l = readLook(old, OWNED); expect(l).toMatchObject({ face: 'smile', hair: 'h_curly', beard: 2, skin: 4 });
    expect(BEARDS.slice(0, 3).map(b => b.part)).toEqual([undefined, 'b_short', 'moustache']);
  });
  it('accepts every face and beard and refuses damaged ones', () => {
    for (const f of FACES) expect(readLook({ ...newLook(), face: f.id }, OWNED).face).toBe(f.id); BEARDS.forEach((_b, i) => expect(readLook({ ...newLook(), beard: i }, OWNED).beard).toBe(i));
    for (const bad of ['<img>', 'constructor', 7, null]) expect(readLook({ ...newLook(), face: bad }, OWNED).face).toBe('smile'); expect(readLook({ ...newLook(), beard: 99 }, OWNED).beard).toBe(0);
  });
  it('has a 3D part for everything that can be chosen', () => {
    const used = new Set<string>(HAIRCUTS.map(h => h.id)); for (const w of WEAR) { for (const [p] of w.fx.parts ?? []) used.add(p); if (w.fx.shoe) used.add(w.fx.shoe); if (w.fx.hat) used.add(w.fx.hat); }
    for (const f of FACES) { const k = FACE[f.id]; for (const p of [k.head, k.eyes, k.brows, k.mouth]) used.add(p); for (const b of BEARDS) if (b.part) used.add(SHAPED.has(b.part) ? `${b.part}/${k.shape}` : b.part); }
    expect([...used].filter(p => !PARTS[p])).toEqual([]);
    for (const p of used) { if (p === 'h_bald') continue; const b = new Builder(); PARTS[p](b); const g = b.build(), a = g.getAttribute('position').array; expect(a.length, p).toBeGreaterThan(0); expect(a.every(Number.isFinite), p).toBe(true); }
  });
  it('shows first what suits the body and hides nothing', () => {
    for (const sex of ['m', 'f'] as const) { const L = sorted(WEAR, sex), last = L.findIndex(w => w.cut && w.cut !== sex); expect(L).toHaveLength(WEAR.length); expect(L[0].cut).toBe(sex); expect(L.slice(last).every(w => w.cut && w.cut !== sex)).toBe(true); }
    expect(WEAR.filter(w => w.cut === 'm').length).toBeGreaterThanOrEqual(25); expect(new Set(OWNED).size).toBe(OWNED.length);
  });
  it('dresses both bodies with any piece', () => { for (const sex of ['m', 'f'] as const) for (const w of WEAR) if (!w.only || w.only === sex) expect(tryOn(setSex(newLook(), sex), w.id, 0).wear[w.slot]?.[0]).toBe(w.id); expect(lookOf({ ...newLook(), face: 'tough', beard: 5 })).toMatchObject({ face: 'tough', beard: 'b_full', broad: true }); });
});
