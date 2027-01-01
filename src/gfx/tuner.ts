/** A step of the automatic quality: pixel ratio, shadow map size, frames between shadow updates. */
export type Level = [dpr: number, shadow: number, every: number];
/** Shadows give way before pixels do: a soft shadow goes unnoticed, a blurred screen does not. The last step is only for devices that would not be playable otherwise. */
export const LEVELS: Level[] = [[3, 2048, 1], [2.5, 2048, 1], [2, 2048, 1], [2, 1024, 2], [1.6, 1024, 2], [1.3, 1024, 3], [1, 1024, 3]];
const SPAN = 1.5, SLOW = 21, EASY = 18.5, CRAWL = 42;

/** Chooses the sharpest picture a device can keep fluid. One hiccup never blurs the game, and what was lowered comes back. */
export class Tuner {
  level: number; /** typical frame of the last stretch, in milliseconds */ ms = 16; private acc = 0; private seen: number[] = []; private warm = 2.5; private slow = 0; private easy = 0; private wait = 5; private tried = false; private from = -1; private first = 0; private locked = 0;
  constructor(private ratio: () => number, private start = 1) { this.level = this.settle(start, 1); }
  /** What a level means on this screen: a monitor with ratio 1 has nothing to gain from ratio 3. */
  at(i: number): Level { const [d, s, e] = LEVELS[i]; return [Math.min(this.ratio() || 1, d), s, e]; }
  private same(a: number, b: number) { const x = this.at(a), y = this.at(b); return x.every((v, i) => v === y[i]); }
  /** Skips the levels that change nothing here. */
  private settle(i: number, dir: 1 | -1) { while (dir > 0 ? i > 0 && this.same(i, i - 1) : i > 0 && this.same(i, i - 1)) i--; return i; }
  private next(dir: 1 | -1) { let i = this.level; do i += dir; while (LEVELS[i] && this.same(i, this.level)); return LEVELS[i] ? this.settle(i, dir) : -1; }
  /** Loading, a new place or coming back to the game: those frames say nothing about the device. */
  rest(secs = 2) { this.warm = Math.max(this.warm, secs); this.acc = this.slow = this.easy = 0; this.seen = []; }
  reset(level = this.start) { this.level = this.settle(level, 1); this.from = -1; this.locked = 0; this.wait = 5; this.tried = false; this.rest(); }
  private move(to: number) { this.level = to; this.rest(.6); return true; }
  /** Takes the time of a frame; true when the level changed. */
  frame(dt: number) {
    if (this.warm > 0) { this.warm -= dt; return false; } if (dt > .25) return false; this.acc += dt; this.seen.push(dt); if (this.acc < SPAN) return false;
    // Two thirds of the way up the sorted frames: steady slowness counts, a few long frames do not.
    const ms = this.ms = this.seen.sort((a, b) => a - b)[Math.floor(this.seen.length * .66)] * 1000; this.acc = 0; this.seen = [];
    if (ms > SLOW) {
      this.easy = 0; if (this.locked && ms < this.locked * 1.3) return false; if (++this.slow < (this.from < 0 ? 3 : 2)) return false; this.slow = 0;
      if (this.tried) { this.tried = false; this.wait = Math.min(80, this.wait * 2); } if (this.from < 0) { this.from = this.level; this.first = ms; } this.locked = 0;
      const to = this.next(1); if (to > 0 && (to < LEVELS.length - 1 || ms > CRAWL)) return this.move(to);
      // Fewer pixels did not help: the limit is elsewhere (a phone saving battery runs at 30 frames), so the sharp picture returns.
      if (ms > this.first * .88 && this.from !== this.level) { const back = this.from; this.from = -1; this.locked = ms; return this.move(back); } this.from = -1; this.locked = ms; return false;
    }
    this.slow = 0; this.from = -1; if (ms > EASY) { this.easy = 0; return false; } this.locked = 0; if (++this.easy < this.wait) { return false; } this.easy = 0; this.tried = true; const to = this.next(-1); return to >= 0 && this.move(to);
  }
}
