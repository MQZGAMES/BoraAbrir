import { describe, expect, it } from 'vitest';
import { LEVELS, Tuner } from '../src/gfx/tuner';

/** Runs a device whose frame time depends on the level; returns how many times the picture changed. */
const run = (t: Tuner, secs: number, ms: (dpr: number, level: number) => number) => { let n = 0; for (let T = 0; T < secs;) { const d = ms(t.at(t.level)[0], t.level) / 1000; T += d; if (t.frame(d)) n++; } return n; };
const phone = () => new Tuner(() => 3);

describe('sharpness', () => {
  it('a fast phone reaches its full resolution and stays there', () => { const t = phone(); expect(t.at(t.level)[0]).toBe(2.5); run(t, 20, () => 16.7); expect(t.at(t.level)[0]).toBe(3); expect(run(t, 300, () => 16.7)).toBe(0); });
  it('a hiccup does not blur the picture', () => { const t = phone(); run(t, 20, () => 16.7); run(t, 1.6, () => 60); run(t, 1.6, () => 16.7); run(t, 1.6, () => 60); expect(run(t, 5, () => 16.7)).toBe(0); expect(t.at(t.level)[0]).toBe(3); });
  it('a struggling phone finds the sharpest level it can hold, without going back and forth', () => { const t = phone(), cost = (d: number) => Math.max(16.7, d * d * 4.4); run(t, 60, cost); const n = run(t, 600, cost); expect(t.at(t.level)[0]).toBe(2); expect(n).toBeLessThan(14); });
  it('the sharp picture comes back when the heavy moment ends', () => { const t = phone(); run(t, 40, d => d * d * 9); expect(t.at(t.level)[0]).toBeLessThan(2); run(t, 400, () => 16.7); expect(t.at(t.level)[0]).toBe(3); });
  it('a phone saving battery runs at 30 frames with the sharp picture', () => { const t = phone(); run(t, 60, () => 33.3); expect(t.at(t.level)[0]).toBe(2.5); expect(run(t, 120, () => 33.3)).toBe(0); });
  it('only a device that could not be played goes to the last step', () => { const t = phone(); run(t, 60, d => 28 + d * 2); expect(t.level).toBeLessThan(LEVELS.length - 1); const u = phone(); run(u, 90, d => 30 + d * d * 25); expect(u.level).toBe(LEVELS.length - 1); });
  it('a common monitor lowers only the shadows', () => { const t = new Tuner(() => 1); expect(t.level).toBe(0); run(t, 60, (_, l) => l ? 16 : 30); expect(t.at(t.level)[0]).toBe(1); });
});
