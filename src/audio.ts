/** All sound is synthesised here: no audio files to download and nothing to license. */
type Theme = { tempo: number; key: number };
const PROG = [[0, 9, 2, 7], [0, 5, 4, 9], [2, 7, 0, 9], [5, 7, 4, 9]], Q: Record<number, number[]> = { 0: [0, 4, 7, 11], 2: [0, 3, 7, 10], 4: [0, 3, 7, 10], 5: [0, 4, 7, 11], 7: [0, 4, 7, 10], 9: [0, 3, 7, 10] }, SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
export class Sound {
  ctx: AudioContext | null = null; private mus!: GainNode; private fx!: GainNode; private wet!: GainNode; private noise!: AudioBuffer; private vm = .6; private vs = .8; private theme: Theme = { tempo: 100, key: 0 }; private next = 0; private step = 0; private motif: (number | null)[] = []; private timer = 0; private last: Record<string, number> = {}; private chain = 0; private prog = 0; private busy = 1;
  /** Must run inside a user gesture. */
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running') void this.ctx.resume(); return; } const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!C) return; const c = this.ctx = new C(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(c.destination);
    this.mus = c.createGain(); this.fx = c.createGain(); this.wet = c.createGain(); this.wet.gain.value = .5; const n = c.sampleRate; this.noise = c.createBuffer(1, n, n); const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, n * 1.5, n); for (let ch = 0; ch < 2; ch++) { const b = ir.getChannelData(ch); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 3.2) * .5; } const rv = c.createConvolver(); rv.buffer = ir; this.wet.connect(rv); rv.connect(comp); this.mus.connect(comp); this.mus.connect(this.wet); this.fx.connect(comp); this.volume(this.vm, this.vs); this.compose(); this.next = c.currentTime + .15; this.timer = window.setInterval(() => this.schedule(), 60);
  }
  volume(m: number, s: number) { this.vm = m; this.vs = s; if (!this.ctx) return; const t = this.ctx.currentTime; this.mus.gain.setTargetAtTime(m * m * 1.7, t, .05); this.fx.gain.setTargetAtTime(s * s * 1.7, t, .02); }
  play(theme: Theme) { this.theme = theme; this.step = 0; if (this.ctx) { this.compose(); this.next = this.ctx.currentTime + .4; } }
  /** 1 = calm, more = rush hour. */
  energy(k: number) { this.busy = k; }
  hush(on: boolean) { if (!this.ctx) return; void (on ? this.ctx.suspend() : this.ctx.resume()); }

  /* ── music: bossa comping, round bass, soft drums and a melody that repeats its own ideas ── */
  private compose() { this.prog = Math.floor(Math.random() * PROG.length); let n = 3; this.motif = Array.from({ length: 16 }, (_, i) => { if (i % 2 && Math.random() < .55 || Math.random() < .38) return null; n = Math.max(0, Math.min(7, n + Math.round((Math.random() - .5) * 4))); return n; }); }
  private schedule() {
    const c = this.ctx!; if (c.state !== 'running') return; if (this.next < c.currentTime - .5) this.next = c.currentTime + .05; while (this.next < c.currentTime + .22) {
      const s16 = 60 / (this.theme.tempo * (this.busy > 1 ? 1.12 : 1)) / 4, i = this.step % 16, bar = Math.floor(this.step / 16), t = this.next + (i % 2 ? s16 * .14 : 0), key = 48 + this.theme.key, root = PROG[this.prog][bar % 4], q = Q[root], sec = Math.floor(bar / 4) % 4; if (this.vm > .01) {
        if ([0, 3, 6, 10, 13].includes(i)) for (const [k, n] of q.entries()) this.keys(hz(key + 12 + (root + n) % 12 + (k === 0 ? 0 : 0)), t + k * .006, i === 0 ? .9 : .4, i === 0 ? .05 : .034);
        if (i === 0 || i === 6 || i === 8 || i === 14) this.bass(hz(key - 12 + root + (i === 6 || i === 14 ? 7 : 0) - (root > 7 ? 12 : 0)), t, s16 * (i % 8 ? 1.7 : 4.5));
        if (i % 2 === 0 || (this.busy > 1)) this.hat(t, i % 4 === 2 ? .035 : .017); if (i === 0 || i === 8 || (i === 11 && bar % 2)) this.kick(t); if (i === 4 || i === 12) this.snap(t); if (sec !== 0 || bar < 1) { const m = this.motif[(i + (bar % 2 ? 0 : 0)) % 16]; if (m !== null && (bar % 4 !== 3 || i < 8)) { const d = SCALE[Math.max(0, Math.min(7, m + (bar % 4 === 2 ? 1 : bar % 4 === 1 ? -1 : 0)))]; this.pluck(hz(key + 24 + d), t, .055); } }
      } this.next += s16; this.step++; if (this.step % 256 === 0) this.compose();
    }
  }
  private env(g: GainNode, t: number, a: number, v: number, d: number) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  private osc(type: OscillatorType, f: number, t: number, a: number, v: number, d: number, out: AudioNode, to?: number) { const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d); this.env(g, t, a, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + .05); }
  private hiss(t: number, v: number, d: number, f: number, q: number, out: AudioNode, type: BiquadFilterType = 'bandpass', to?: number) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; this.env(g, t, .004, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5, d + .1); }
  private keys(f: number, t: number, d: number, v: number) { this.osc('sine', f, t, .008, v, d, this.mus); this.osc('triangle', f * 2, t, .004, v * .22, d * .45, this.mus); }
  private bass(f: number, t: number, d: number) { this.osc('sine', f, t, .012, .22, d, this.mus); this.osc('triangle', f, t, .012, .07, d * .7, this.mus); }
  private pluck(f: number, t: number, v: number) { this.osc('triangle', f, t, .004, v, .42, this.mus); this.osc('sine', f * 3, t, .002, v * .18, .12, this.mus); }
  private hat(t: number, v: number) { this.hiss(t, v, .035, 9000, 1, this.mus, 'highpass'); } private kick(t: number) { this.osc('sine', 110, t, .003, .24, .13, this.mus, 42); } private snap(t: number) { this.hiss(t, .05, .07, 2100, 1.6, this.mus); }

  /* ── effects ── */
  private bell(f: number, t: number, v: number, d = .5) { this.osc('sine', f, t, .003, v, d, this.fx); this.osc('sine', f * 2.76, t, .002, v * .25, d * .4, this.fx); }
  sfx(id: string, k = 0) {
    const c = this.ctx; if (!c || c.state !== 'running' || this.vs < .01) return; const t = c.currentTime + .002, gap: Record<string, number> = { made: .12, beep: .09, pay: .05, pick: .03, drop: .03, cash: .05, pop: .04, step: .1 }; if (t - (this.last[id] ?? -9) < (gap[id] ?? .06)) return; const since = t - (this.last[id] ?? -9); this.last[id] = t; if (id === 'pick' || id === 'drop' || id === 'pay') this.chain = since < .45 ? Math.min(14, this.chain + 1) : 0; const n = this.chain;
    switch (id) {
      case 'pick': { const f = 430 * Math.pow(1.06, n); this.osc('sine', f, t, .003, .24, .09, this.fx, f * 1.75); break; }
      case 'drop': { const f = 610 * Math.pow(1.05, n); this.osc('triangle', f, t, .003, .2, .08, this.fx, f * .62); this.hiss(t, .05, .03, 1700, 1, this.fx); break; }
      case 'pay': this.osc('triangle', 520 * Math.pow(1.045, n), t, .002, .11, .05, this.fx); break;
      case 'cash': { const s = Math.min(6, k); for (let i = 0; i < 3 + s / 2; i++) this.bell(1250 * Math.pow(1.122, [0, 4, 7, 9, 12, 16][i % 6] / 2), t + i * .048, .11, .3); this.hiss(t, .05, .09, 5200, 2, this.fx); break; }
      case 'made': this.bell(1480, t, .03, .22); break; case 'beep': this.osc('square', 1560, t, .002, .028, .07, this.fx); break;
      case 'trash': this.hiss(t, .18, .16, 620, .8, this.fx); this.osc('sine', 170, t, .003, .2, .12, this.fx, 70); break;
      case 'click': this.osc('sine', 680, t, .002, .16, .05, this.fx, 920); break; case 'open': this.hiss(t, .1, .2, 700, .9, this.fx, 'bandpass', 3000); this.osc('sine', 420, t, .01, .09, .15, this.fx, 760); break; case 'close': this.hiss(t, .07, .15, 2400, .9, this.fx, 'bandpass', 600); break;
      case 'buy': { const f = 523 * Math.pow(1.03, Math.min(12, k)); [0, 4, 7].forEach((s, i) => this.bell(f * Math.pow(2, s / 12), t + i * .05, .15, .3)); break; }
      case 'no': this.osc('triangle', 230, t, .004, .18, .1, this.fx, 170); this.osc('triangle', 190, t + .1, .004, .16, .13, this.fx, 140); break; case 'full': this.osc('sine', 300, t, .004, .16, .11, this.fx, 200); break;
      case 'built': this.osc('sine', 160, t, .003, .5, .2, this.fx, 50); this.hiss(t, .22, .16, 900, .7, this.fx); [0, 4, 7, 12].forEach((s, i) => this.bell(659 * Math.pow(2, s / 12), t + .09 + i * .07, .17, .5)); break;
      case 'grow': for (let i = 0; i < 5; i++) { this.hiss(t + i * .13, .2, .1, 700 + i * 200, .8, this.fx); this.osc('sine', 130 + i * 18, t + i * .13, .003, .36, .12, this.fx, 55); } [0, 4, 7, 12, 16, 19].forEach((s, i) => this.bell(523 * Math.pow(2, s / 12), t + .6 + i * .08, .18, .7)); break;
      case 'win': [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => { this.bell(587 * Math.pow(2, s / 12), t + i * .1, .2, .7); this.osc('triangle', 293 * Math.pow(2, s / 12), t + i * .1, .01, .1, .3, this.fx); }); break;
      case 'star': [0, 5, 9].forEach((s, i) => this.bell(988 * Math.pow(2, s / 12), t + i * .07, .14, .5)); break; case 'wear': [0, 7, 12, 19].forEach((s, i) => this.bell(784 * Math.pow(2, s / 12), t + i * .06, .14, .4)); break;
      case 'rush': for (let i = 0; i < 6; i++) this.bell(i % 2 ? 1318 : 1568, t + i * .1, .14, .25); break; case 'vip': [0, 4, 7, 11, 14].forEach((s, i) => this.bell(698 * Math.pow(2, s / 12), t + i * .055, .12, .7)); break;
      case 'soft': this.hiss(t, .09, .16, 480, .7, this.fx); this.osc('sine', 150, t, .01, .1, .1, this.fx, 90); break; case 'cloth': for (let i = 0; i < 3; i++) this.hiss(t + i * .07, .07, .1, 1500 + i * 500, .8, this.fx, 'bandpass', 2600 + i * 700); break; case 'water': for (let i = 0; i < 6; i++) { this.hiss(t + i * .11, .05, .13, 1300 + (i % 3) * 500, 1.5, this.fx, 'bandpass', 900); this.osc('sine', 420 + (i * 173) % 300, t + i * .11, .004, .05, .07, this.fx, 760); } break;
      case 'splash': this.hiss(t, .3, .5, 1100, .6, this.fx, 'bandpass', 500); this.hiss(t + .09, .14, .6, 2600, .8, this.fx); this.osc('sine', 220, t, .004, .22, .16, this.fx, 70); for (let i = 0; i < 4; i++) this.osc('sine', 560 + i * 110, t + .2 + i * .08, .004, .05, .08, this.fx, 900 + i * 90); break; case 'sizzle': this.hiss(t, .1, .9, 4200, .6, this.fx); for (let i = 0; i < 7; i++) this.hiss(t + .05 + i * .1, .07, .03, 3000 + (i * 911) % 2200, 2, this.fx); break;
      case 'piano': [0, 4, 7, 11, 12, 7, 4, 0].forEach((s, i) => { const f = 262 * Math.pow(2, s / 12); this.osc('triangle', f, t + i * .17, .004, .16, .5, this.fx); this.osc('sine', f * 2, t + i * .17, .004, .06, .3, this.fx); }); break; case 'place': this.osc('sine', 190, t, .003, .36, .13, this.fx, 80); this.hiss(t, .1, .07, 1200, .9, this.fx); this.bell(1174, t + .05, .08, .25); break; case 'lift': this.osc('sine', 300, t, .004, .18, .1, this.fx, 620); this.hiss(t, .05, .06, 1800, .9, this.fx); break; case 'zoom': this.hiss(t, .14, .5, 500, .8, this.fx, 'bandpass', 3400); [0, 7, 12].forEach((s, i) => this.bell(659 * Math.pow(2, s / 12), t + .28 + i * .06, .1, .4)); break;
      case 'truck': for (const d of [0, .2]) { this.osc('sawtooth', 370, t + d, .01, .05, .11, this.fx); this.osc('sawtooth', 466, t + d, .01, .05, .11, this.fx); } break; case 'batch': [0, 3, 7].forEach((s, i) => this.bell(1174 * Math.pow(2, s / 12), t + i * .09, .09, .5)); break; case 'pop': this.osc('sine', 500, t, .003, .14, .07, this.fx, 900); break;
    }
  }
}
