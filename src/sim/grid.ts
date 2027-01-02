/** Walkable grid with A* (8 directions, no corner cutting) and line-of-sight smoothing. */
export class Grid {
  readonly cs = .5; readonly nx: number; readonly nz: number; block: Uint8Array; cost: Uint8Array; version = 0;
  private g: Float32Array; private from: Int32Array; private mark: Uint32Array; private closed: Uint32Array; private goal: Uint32Array; private run = 0; private heap: number[] = []; private f: Float32Array;
  constructor(readonly ox: number, readonly oz: number, w: number, d: number) {
    this.nx = Math.ceil(w / this.cs); this.nz = Math.ceil(d / this.cs); const n = this.nx * this.nz;
    this.block = new Uint8Array(n); this.cost = new Uint8Array(n); this.g = new Float32Array(n); this.f = new Float32Array(n); this.from = new Int32Array(n); this.mark = new Uint32Array(n); this.closed = new Uint32Array(n); this.goal = new Uint32Array(n);
  }
  at(x: number, z: number) { const i = Math.floor((x - this.ox) / this.cs), j = Math.floor((z - this.oz) / this.cs); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  x(c: number) { return this.ox + (c % this.nx + .5) * this.cs; } z(c: number) { return this.oz + (Math.floor(c / this.nx) + .5) * this.cs; }
  free(x: number, z: number) { const c = this.at(x, z); return c >= 0 && !this.block[c]; }
  fill(x0: number, z0: number, x1: number, z1: number, v = 1, arr = this.block) { for (let j = 0; j < this.nz; j++) { const z = this.oz + (j + .5) * this.cs; if (z <= z0 || z >= z1) continue; for (let i = 0; i < this.nx; i++) { const x = this.ox + (i + .5) * this.cs; if (x > x0 && x < x1) arr[j * this.nx + i] = v; } } }
  /** Fills the cells under a turned rectangle, grown by `r`. */
  stamp(x: number, z: number, w: number, d: number, a: number, r: number, v = 1, arr = this.block) { const c = Math.cos(a), n = Math.sin(a), R = Math.hypot(w, d) / 2 + r, i0 = Math.max(0, Math.floor((x - R - this.ox) / this.cs)), i1 = Math.min(this.nx - 1, Math.floor((x + R - this.ox) / this.cs)), j0 = Math.max(0, Math.floor((z - R - this.oz) / this.cs)), j1 = Math.min(this.nz - 1, Math.floor((z + R - this.oz) / this.cs)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = this.ox + (i + .5) * this.cs - x, dz = this.oz + (j + .5) * this.cs - z; if (Math.abs(dx * c - dz * n) < w / 2 + r && Math.abs(dx * n + dz * c) < d / 2 + r) arr[j * this.nx + i] = v; } }
  /** Closes every cell that cannot be reached from a point, so nobody is ever sent into a pocket. Returns how many stay open. */
  seal(x: number, z: number) {
    const s = this.at(x, z), { nx, nz, block } = this; if (s < 0 || block[s]) return 0; const run = ++this.run, L = [s]; this.mark[s] = run;
    for (let q = 0; q < L.length; q++) { const c = L[q], i = c % nx, j = (c / nx) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b, k = jj * nx + ii; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz || block[k] || this.mark[k] === run) continue; this.mark[k] = run; L.push(k); } }
    for (let c = 0; c < block.length; c++) if (!block[c] && this.mark[c] !== run) block[c] = 2; return L.length;
  }
  nearest(x: number, z: number, max = 8) { const c = this.at(x, z); if (c >= 0 && !this.block[c]) return c; let best = -1, bd = 1e9; for (let r = 1; r <= max && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const k = this.at(x + a * this.cs, z + b * this.cs); if (k < 0 || this.block[k]) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = k; } } return best; }
  private up(c: number) { const h = this.heap, f = this.f; let i = h.length; h.push(c); while (i > 0) { const p = (i - 1) >> 1; if (f[h[p]] <= f[c]) break; h[i] = h[p]; i = p; } h[i] = c; }
  private pop() { const h = this.heap, f = this.f, top = h[0], last = h.pop()!; if (h.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= h.length) break; if (k + 1 < h.length && f[h[k + 1]] < f[h[k]]) k++; if (f[h[k]] >= f[last]) break; h[i] = h[k]; i = k; } h[i] = last; } return top; }
  /** Path to the cheapest of several goal cells as [x,z,x,z…]; null if unreachable. */
  path(sx: number, sz: number, goals: number[]): number[] | null {
    const s = this.nearest(sx, sz); if (s < 0 || !goals.length) return null; const run = ++this.run, { nx, nz } = this; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const c of goals) { this.goal[c] = run; const i = c % nx, j = (c / nx) | 0; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < z0) z0 = j; if (j > z1) z1 = j; }
    const H = (c: number) => { const i = c % nx, j = (c / nx) | 0, a = Math.max(x0 - i, 0, i - x1), b = Math.max(z0 - j, 0, j - z1); return Math.max(a, b) + .414 * Math.min(a, b); };
    this.heap.length = 0; this.g[s] = 0; this.f[s] = H(s); this.mark[s] = run; this.from[s] = -1; this.up(s);
    while (this.heap.length) {
      const c = this.pop(); if (this.closed[c] === run) continue; this.closed[c] = run;
      if (this.goal[c] === run) return this.smooth(c, s);
      const i = c % nx, j = (c / nx) | 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue; const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; const k = jj * nx + ii;
        if (this.block[k] || this.closed[k] === run) continue; if (a && b && (this.block[j * nx + ii] || this.block[jj * nx + i])) continue;
        const g = this.g[c] + (a && b ? 1.414 : 1) * (1 + this.cost[k] * .5); if (this.mark[k] === run && g >= this.g[k]) continue;
        this.mark[k] = run; this.g[k] = g; this.f[k] = g + H(k); this.from[k] = c; this.up(k);
      }
    }
    return null;
  }
  private smooth(end: number, s: number) {
    const cells: number[] = []; for (let c = end; c !== -1; c = this.from[c]) cells.push(c); cells.reverse(); const out: number[] = []; let a = s, i = 1;
    while (i < cells.length) { let j = i; while (j + 1 < cells.length && this.sight(a, cells[j + 1])) j++; out.push(this.x(cells[j]), this.z(cells[j])); a = cells[j]; i = j + 1; }
    if (!out.length) out.push(this.x(end), this.z(end)); return out;
  }
  private sight(a: number, b: number) { const ax = this.x(a), az = this.z(a), bx = this.x(b), bz = this.z(b), d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .2), base = this.cost[a]; const px = -(bz - az) / (d || 1) * .18, pz = (bx - ax) / (d || 1) * .18; for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, c = this.at(x, z); if (c < 0 || this.block[c] || this.cost[c] > base || !this.free(x + px, z + pz) || !this.free(x - px, z - pz)) return false; } return true; }
}
