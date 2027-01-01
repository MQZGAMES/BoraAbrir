/** One thumb anywhere on the screen, plus keyboard, pinch and wheel. Output is a vector in world axes. */
export class Input {
  x = 0; z = 0; used = false; visible = false; private keys = new Set<string>(); private id = -1; private bx = 0; private by = 0; private sx = 0; private sy = 0; private pts = new Map<number, [number, number]>(); private pinch = 0; private base: HTMLElement; private knob: HTMLElement;
  constructor(private el: HTMLElement, private zoom: (k: number) => void, private first: () => void) {
    this.base = document.createElement('div'); this.base.className = 'stick'; this.knob = document.createElement('i'); this.base.append(this.knob); document.body.append(this.base);
    const end = (e: PointerEvent) => { this.pts.delete(e.pointerId); if (this.pts.size < 2) this.pinch = 0; if (e.pointerId === this.id) { this.id = -1; this.sx = this.sy = 0; this.base.classList.remove('on'); } };
    el.addEventListener('pointerdown', e => { this.first(); if (e.button > 0) return; try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events have no active pointer */ } this.pts.set(e.pointerId, [e.clientX, e.clientY]); if (this.pts.size === 1) { this.id = e.pointerId; this.bx = e.clientX; this.by = e.clientY; this.draw(); if (this.visible) this.base.classList.add('on'); } else { this.sx = this.sy = 0; this.id = -1; this.base.classList.remove('on'); } });
    el.addEventListener('pointermove', e => {
      if (!this.pts.has(e.pointerId)) return; this.pts.set(e.pointerId, [e.clientX, e.clientY]); if (this.pts.size >= 2) { const [a, b] = [...this.pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (this.pinch) this.zoom(this.pinch / d); this.pinch = d; return; }
      if (e.pointerId !== this.id) return; const R = 58; let dx = e.clientX - this.bx, dy = e.clientY - this.by, d = Math.hypot(dx, dy); if (d > R) { this.bx += dx * (1 - R / d); this.by += dy * (1 - R / d); dx *= R / d; dy *= R / d; d = R; } const k = d < 7 ? 0 : Math.min(1, (d - 7) / 30 + .35); this.sx = d ? dx / d * k : 0; this.sy = d ? dy / d * k : 0; if (k) this.used = true; this.draw(dx, dy);
    });
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end); el.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.07 : 1 / 1.07); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => { if ((e.target as HTMLElement).matches?.('textarea,input:not([type=range])')) return; const k = e.key.toLowerCase(); if (k.startsWith('arrow') || 'wasd'.includes(k)) { this.first(); this.keys.add(k); this.used = true; if (k.startsWith('arrow')) e.preventDefault(); } }); addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => this.reset()); document.addEventListener('visibilitychange', () => this.reset());
    for (const g of ['gesturestart', 'gesturechange']) document.addEventListener(g, e => e.preventDefault()); let tap = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - tap < 320 && !(e.target as HTMLElement).closest('button,input,textarea,select,a,summary')) e.preventDefault(); tap = n; }, { passive: false });
  }
  reset() { this.keys.clear(); this.pts.clear(); this.id = -1; this.sx = this.sy = this.pinch = 0; this.base.classList.remove('on'); }
  private draw(dx = 0, dy = 0) { this.base.style.transform = `translate(${this.bx}px,${this.by}px)`; this.knob.style.transform = `translate(${dx}px,${dy}px)`; }
  /** Screen directions become floor directions of the 45° camera. */
  update() { const has = (...k: string[]) => k.some(c => this.keys.has(c)) ? 1 : 0; let x = has('d', 'arrowright') - has('a', 'arrowleft'), y = has('s', 'arrowdown') - has('w', 'arrowup'); if (!x && !y) { x = this.sx; y = this.sy; } else { const d = Math.hypot(x, y); x /= d; y /= d; } this.x = (x + y) * Math.SQRT1_2; this.z = (y - x) * Math.SQRT1_2; }
}
