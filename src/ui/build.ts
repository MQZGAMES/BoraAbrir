import './build.css';
import type { Sound } from '../audio';
import { CATS, ITEM, ITEMS3D, STYLES, modelOf, type Cat, type Item } from '../data/catalog';
import { FLOORS, PAINTS } from '../data/finish';
import { swatch } from '../gfx/finishes';
import type { Icons } from '../gfx/icons';
import type { Stage } from '../gfx/stage';
import type { Tool } from '../input';
import { Build, type Ghost } from '../sim/build';
import { fmt, type Game } from '../sim/game';
import { body, gap, pieceOf, type Piece, type Site, type Surface } from '../sim/place';
import { ShopSite, stationVariant } from '../sim/shopsite';
import { coin, glyph } from './glyphs';

/** Scene that can be furnished. */
export interface BuildView { build: Build | null; mark: string; sync(): void; repaint(key: string): void; drop(x: number, z: number): void; }
export interface BuildHost { game: Game; icons: Icons; sound: Sound; stage: Stage; root: HTMLElement; buzz(ms: number): void; toast(icon: string, title: string, text: string, cls?: string): void; done(): void; }
type Tab = 'own' | 'copy' | Cat | 'paint';
const ICON: Record<Tab, string> = { own: 'box', copy: 'machine', moveis: 'sofa', decor: 'star', luz: 'lamp', eletro: 'bolt', eletronico: 'tv', escritorio: 'pc', jardim: 'sun', lazer: 'parasol', comercial: 'bag', industrial: 'gear', construcao: 'wall', luxo: 'gem', paint: 'brush' };
const el = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; }, EDGE = 42;

/** Build mode: one finger moves what is selected or the floor under the camera; everything else is two big buttons. */
export class Workshop implements Tool {
  readonly build: Build; el: HTMLElement; private tab: Tab = 'moveis'; private style = ''; private surf = 0; private grab: [number, number, number] | null = null; private at: [number, number] = [0, 0]; private queue: [HTMLImageElement, string][] = []; private held = ''; private key = ''; private tint = false; private look: { s: Surface; was?: string; id: string } | null = null; private money = -1; private cover = 0; private seen: ResizeObserver;
  constructor(private h: BuildHost, readonly site: Site, private view: BuildView, first?: { item: string; c: number }) {
    this.build = view.build = new Build(site); const st = h.stage; st.pan = { x: st.focus.x, z: st.focus.z }; this.tab = Object.keys(h.game.s.inv).length || this.stations.length ? 'own' : this.shop ? 'copy' : 'moveis';
    this.el = el(`<div class="bld"><div class="btop"><div class="pill mo">${coin}<b></b></div><i class="sp"></i><button class="rnd" data-b="undo" aria-label="Desfazer">${glyph('undo')}</button><button class="rnd" data-b="snap" aria-label="Encaixar na grade">${glyph('grid')}</button><button class="btn" data-b="done">${glyph('check')}Pronto</button></div><p class="say" hidden></p><section class="tray"></section></div>`);
    h.root.append(this.el); h.root.dataset.build = '1'; this.el.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-b]'); if (b) this.act(b.dataset.b!); }); this.el.addEventListener('change', e => { this.style = (e.target as HTMLSelectElement).value; this.shelf(); }); this.onKey = this.onKey.bind(this); addEventListener('keydown', this.onKey);
    this.seen = new ResizeObserver(() => this.layout()); this.seen.observe(this.tray); view.sync(); this.shelf(); this.status(); if (first) this.take(first.item, first.c);
    if (!h.game.seen('build')) this.say('Toque em qualquer móvel para mudar de lugar. Arraste o chão para olhar em volta.', 9);
  }
  private get shop() { return this.site instanceof ShopSite ? this.site : null; } private get tray() { return this.el.querySelector<HTMLElement>('.tray')!; } private get stations() { return this.shop?.storage() ?? []; }
  /** A finish is only being tried out: the progress must not be written now. */
  get trying() { return !!this.look; }
  private sfx(k: string, n = 0) { this.h.sound.sfx(k, n); }
  private layout() { const r = this.tray.getBoundingClientRect(), side = r.height > innerHeight * .8; this.h.stage.cover = side ? { right: r.width, bottom: 0 } : { right: 0, bottom: r.height }; this.cover = side ? 0 : r.height; }

  /* ── finger ── */
  private lift(p: Piece) { return p.item ? this.site.rest({ u: p.k[0] === 'i' ? +p.k.slice(2) || -1 : -1, i: p.item.id, x: p.x, z: p.z, r: p.r, c: p.c ?? 0 }) : 0; }
  /** Everything under a point of the screen, the closest to the camera first. */
  private hits(px: number, py: number) {
    const all = [...this.site.others(''), ...this.site.items.map(pieceOf).filter(p => p.spot !== 'floor')].map(p => ({ p, y: this.lift(p), b: body(p), pad: p.spot === 'wall' ? .12 : p.w * p.d < .2 ? .1 : 0 })), L: Piece[] = []; const held = this.build.ghost; if (held?.from === 'move') { const o = all.find(a => a.p.k === held.p.k); if (o) { o.p = held.p; o.b = body(held.p); } }
    for (let y = 2.6; y > -.06; y -= .07) { const [x, z] = this.h.stage.under(px, py, y); for (const o of all) if (y <= o.y + o.p.h + .04 && y >= o.y - .07 && !L.includes(o.p) && gap(o.b, x, z) <= o.pad) L.push(o.p); }
    if (!L.length) { const [x, z] = this.h.stage.under(px, py, .3), n = all.map(o => ({ p: o.p, d: gap(o.b, x, z) })).filter(o => o.d < .4).sort((a, b) => a.d - b.d)[0]; if (n) L.push(n.p); } return L;
  }
  down(x: number, y: number) {
    this.at = [x, y]; this.grab = null; const g = this.build.ghost; if (!g || g.p.fixed) return; const h = this.lift(g.p), [wx, wz] = this.h.stage.under(x, y, h), m = this.h.stage.dist / innerHeight * 30 * .5, top = this.h.stage.under(x, y, h + g.p.h * .6);
    if (gap(body(g.p), wx, wz) < m || gap(body(g.p), top[0], top[1]) < .1) this.grab = [g.p.x - wx, g.p.z - wz, h];
  }
  drag(x: number, y: number, dx: number, dy: number) { this.at = [x, y]; if (!this.grab) { this.h.stage.slide(dx, dy); this.clamp(); return; } this.carry(); }
  private carry() { const g = this.grab!, [x, z] = this.h.stage.under(this.at[0], this.at[1], g[2]), p = this.build.ghost!.p, ox = p.x, oz = p.z; this.build.moveTo(x + g[0], z + g[1]); if (ox !== p.x || oz !== p.z) { if (this.build.snap) this.sfx('step'); this.status(); } }
  up(x: number, y: number, tap: boolean) {
    const had = this.grab; this.grab = null; if (!tap) { if (had) this.status(); return; } const g = this.build.ghost, L = this.hits(x, y), i = g ? L.findIndex(p => p.k === g.p.k) : -1;
    if (g && (this.build.changed)) { if (i < 0) { const [wx, wz] = this.h.stage.under(x, y, this.lift(g.p)); this.build.moveTo(wx, wz); this.sfx('soft'); this.status(); } return; }
    const n = i >= 0 ? L[(i + 1) % L.length] : L[0]; if (n && n.k !== g?.p.k) this.select(n.k); else if (g && i < 0) this.drop();
  }
  stop() { this.grab = null; }
  private clamp() { const p = this.h.stage.pan; if (p) { p.x = Math.max(-.5, Math.min(this.site.W + .5, p.x)); p.z = Math.max(-.5, Math.min(this.site.D + 1.5, p.z)); } }
  private onKey(e: KeyboardEvent) { const k = e.key.toLowerCase(); if ((e.target as HTMLElement).matches?.('input,select,textarea')) return; const act = k === 'r' ? 'turn' : k === 'enter' ? 'ok' : k === 'escape' ? this.build.ghost ? 'no' : 'done' : k === 'delete' || k === 'backspace' ? 'store' : k === 'z' && (e.ctrlKey || e.metaKey) ? 'undo' : ''; if (act && (this.build.ghost || act === 'undo' || act === 'done')) { e.preventDefault(); this.act(act); } }

  /* ── actions ── */
  private select(k: string) { this.revert(); this.tint = false; if (this.build.pick(k)) { this.sfx('lift'); this.h.buzz(8); this.show(); } }
  private drop() { this.build.cancel(); this.show(); }
  private centre(): [number, number] { const p = this.h.stage.pan!; return [Math.max(.5, Math.min(this.site.W - .5, p.x)), Math.max(.5, Math.min(this.site.D - .5, p.z))]; }
  private take(item: string, c: number) { this.revert(); const [x, z] = this.centre(); this.tint = false; if (this.build.take(item, c, x, z)) this.came(); }
  private came() { const p = this.build.ghost!.p, a = this.h.stage.pan!; a.x = p.x; a.z = p.z; this.clamp(); this.sfx('lift'); this.show(); }
  private sync() { this.view.sync(); }
  /** What to do after something changed in the place. */
  private changed(msg?: string) { this.h.game.dirty = true; this.sync(); this.show(); if (msg) this.say(msg, 2.2); }
  private twin(p: Piece) { const s = this.shop; return s && p.def ? s.copies.find(c => stationVariant(c.piece.def!) === stationVariant(p.def!)) : undefined; }
  private act(a: string) {
    const B = this.build, g = B.ghost, [k, v, w] = a.split('|');
    switch (k) {
      case 'done': if (g && B.changed && g.from === 'move' && !g.why) B.confirm(); this.close(); return;
      case 'undo': { this.revert(); const was = { ...this.site.style }; if (!B.undo()) { this.say(B.past.length ? 'Falta dinheiro para desfazer' : 'Nada para desfazer', 2); return; } this.sfx('soft'); for (const s of this.site.surfaces) if (was[s.key] !== this.site.style[s.key]) this.view.repaint(s.key); this.changed(); return; }
      case 'snap': B.snap = !B.snap; this.sfx('click'); this.status(); this.say(B.snap ? 'Encaixe ligado: os móveis seguem a grade' : 'Encaixe desligado: posição livre', 2); return;
      case 'tab': this.revert(); this.tab = v as Tab; this.sfx('click'); this.shelf(); return;
      case 'item': this.take(v, +w || 0); return;
      case 'fetch': { const [x, z] = this.centre(); if (B.fetch(v, x, z)) this.came(); return; }
      case 'copy': { const [x, z] = this.centre(); if (B.copy(v, x, z)) this.came(); return; }
      case 'surf': this.revert(); this.surf = +v; this.sfx('click'); this.shelf(); return;
      case 'try': this.attempt(v ?? ''); return;
      case 'apply': { const l = this.look!; this.revert(); const price = B.cost(l.s, l.id); if (price > this.h.game.s.money) { this.sfx('no'); this.say('Falta dinheiro para este acabamento', 2.4); this.shelf(); return; } if (B.finish(l.s, l.id)) { this.view.repaint(l.s.key); this.sfx('built'); this.h.buzz(18); this.changed(l.s.name + ' com visual novo'); } return; }
      case 'sell1': { const n = this.h.game.sellItem(v, +w || 0); if (n) { this.sfx('cash', 4); this.say(`Vendido por ${fmt(n)}`, 2); this.shelf(); } else this.say('Já estava no flat: não tem valor de venda', 2.4); return; }
    }
    if (!g) return; const p = g.p;
    switch (k) {
      case 'turn': B.turn(1); this.sfx('click'); this.status(); return;
      case 'tint': this.tint = !this.tint; this.show(); return;
      case 'col': B.tint(+v); this.sfx('cloth'); this.show(); return;
      case 'no': this.sfx('close'); this.drop(); return;
      case 'twin': { const t = this.twin(p), [x, z] = [p.x + .6, p.z + .6]; B.cancel(); if (t ? B.copy(t.of, x, z) : p.item && B.take(p.item.id, p.c ?? 0, x, z)) this.came(); return; }
      case 'store': { if (g.from !== 'move') return this.drop(); const why = this.site.keeps(p.k); if (why) { this.sfx('no'); this.say(why, 3); return; } if (B.store(p.k)) { this.sfx('soft'); this.changed(p.name + ' foi para os guardados'); } return; }
      case 'sell': { const n = B.sell(p.k); if (n) { this.sfx('cash', 5); this.changed(`Vendido por ${fmt(n)}`); } return; }
      case 'ok': { const { x, z } = p, moved = B.changed, key = B.confirm(); if (!key) { this.sfx('no'); this.h.buzz(30); this.status(); this.el.querySelector('.why')?.classList.add('shake'); setTimeout(() => this.el.querySelector('.why')?.classList.remove('shake'), 400); return; } if (moved) { this.sfx('place'); this.h.buzz(16); this.sync(); this.view.drop(x, z); } this.changed(); return; }
    }
  }
  /* ── finishes: tried on the place before paying ── */
  private attempt(id: string) { const s = this.site.surfaces[this.surf], now = this.look?.s === s ? this.look.was : this.site.style[s.key]; this.look = null; if (now === undefined) delete this.site.style[s.key]; else this.site.style[s.key] = now; if ((now ?? s.base) !== id) { this.look = { s, was: now, id }; if (id) this.site.style[s.key] = id; else delete this.site.style[s.key]; } this.view.repaint(s.key); this.sfx('cloth'); this.foot(); }
  private revert() { const l = this.look; if (!l) return; if (l.was === undefined) delete this.site.style[l.s.key]; else this.site.style[l.s.key] = l.was; this.look = null; this.view.repaint(l.s.key); }

  /* ── drawing ── */
  private sayT = 0;
  private say(t: string, s: number) { const p = this.el.querySelector<HTMLElement>('.say')!; p.textContent = t; p.hidden = false; this.sayT = s; }
  private pic(id: string, cls = '') { return `<img alt="" data-m="${id}" class="${cls}">`; }
  private pics() { this.queue = [...this.tray.querySelectorAll<HTMLImageElement>('img[data-m]')].map(i => [i, i.dataset.m!]); }
  /** Pictures of the models appear a few per frame. */
  pump() { for (let n = 0; n < 3 && this.queue.length;) { const [i, id] = this.queue.shift()!; if (!i.isConnected) continue; i.src = this.h.icons.url(id, 64); i.removeAttribute('data-m'); n++; } }
  private show() { const g = this.build.ghost; if (g?.p.k !== this.key || (g?.from === 'move') !== !!this.held) { this.key = g?.p.k ?? ''; this.held = g?.from === 'move' ? g.p.k : ''; this.sync(); } if (g) this.hold(g); else this.shelf(); this.status(); }
  private model(p: Piece) { return p.item ? modelOf(p.item, p.c) : this.h.icons.variant(p.model!); }
  private hold(g: Ghost) {
    const p = g.p, move = g.from === 'move', tints = p.item?.tints, B = (a: string, ic: string, t: string, cls = '') => `<button class="tl ${cls}" data-b="${a}">${glyph(ic)}<span>${t}</span></button>`, worth = move ? this.site.worth(p.k) : 0, twin = move && (p.item || this.twin(p)) && !p.fixed;
    this.tray.className = 'tray held'; this.tray.innerHTML = `<div class="hh"><span class="tile pic">${this.pic(this.model(p))}</span><div class="tx"><strong>${p.name}</strong><small class="why"></small></div><button class="no" data-b="no" aria-label="Cancelar">${glyph('close')}</button><button class="ok" data-b="ok" aria-label="Confirmar">${glyph('check')}<span></span></button></div>
<div class="tls">${p.spot === 'wall' || p.fixed ? '' : B('turn', 'turn', 'Girar')}${tints ? B('tint', 'style', 'Cor', this.tint ? 'on' : '') : ''}${twin ? B('twin', 'copy', 'Duplicar') : ''}${move ? B('store', 'box', 'Guardar', this.site.keeps(p.k) ? 'dim' : '') : ''}${worth ? B('sell', 'cash', '+' + fmt(worth)) : ''}</div>${tints && this.tint ? `<div class="cols">${tints.map((c, i) => `<button data-b="col|${i}" class="${(p.c ?? 0) === i ? 'on' : ''}" style="--c:${c}" aria-label="Cor ${i + 1}"></button>`).join('')}</div>` : ''}`; this.pics();
  }
  /** Texts and buttons that follow the finger. */
  private status() {
    const B = this.build, g = B.ghost; this.el.querySelector('[data-b=undo]')!.classList.toggle('dim', !B.past.length); this.el.querySelector('[data-b=snap]')!.classList.toggle('on', B.snap); if (!g) return; const why = this.el.querySelector<HTMLElement>('.why'), ok = this.el.querySelector<HTMLElement>('.ok'); if (!why || !ok) return; const poor = g.price > this.h.game.s.money;
    why.textContent = g.why || (g.p.fixed ? 'Fica sempre neste lugar' : poor ? `Custa ${fmt(g.price)}: falta dinheiro` : g.price ? 'Arraste para o lugar e confirme' : g.from === 'move' && !B.changed ? 'Arraste para mudar de lugar' : 'Cabe aqui'); why.classList.toggle('bad', !!g.why || poor); ok.classList.toggle('dim', !!g.why || poor); ok.classList.toggle('pay', g.price > 0); ok.querySelector('span')!.textContent = g.price ? fmt(g.price) : '';
  }
  private shelf() {
    const open = !!this.shop?.sim.def.outdoor, hasOut = open || !!this.shop || this.site.surfaces.some(s => s.out), T = (id: Tab, t: string, n = 0) => `<button data-b="tab|${id}" class="${this.tab === id ? 'on' : ''}">${glyph(ICON[id])}${t}${n ? `<i>${n}</i>` : ''}</button>`, inv = Object.entries(this.h.game.s.inv).filter(([, n]) => n > 0), st = this.stations, mine = inv.reduce((n, e) => n + e[1], 0) + st.length, keep = this.tray.querySelector('.cats')?.scrollLeft ?? 0;
    const fits = (i: Item) => !(open && i.where === 'in') && !(!hasOut && i.where === 'out'), card = (act: string, model: string, name: string, foot: string, cls = '') => `<button class="ic ${cls}" data-b="${act}">${this.pic(model)}<b>${name}</b><small>${foot}</small></button>`; let body = '';
    if (this.tab === 'own') body = [...st.map(p => card('fetch|' + p.k, this.model(p), p.name, 'Guardado', 'mine')), ...inv.map(([k, n]) => { const [id, c] = k.split(':'), t = ITEM.get(id); return t ? card(`item|${id}|${c}`, modelOf(t, +c), t.name, n > 1 ? `Guardados: ${n}` : 'Guardado', 'mine') : ''; })].join('') || `<p class="empty">${glyph('box')}O que você guardar ou comprar pelo celular aparece aqui.</p>`;
    else if (this.tab === 'copy' && this.shop) {
      const decorModels = new Set(this.shop.sim.def.decor.filter(d => !d.retired).map(d => d.model));
      const decorations = ITEMS3D.filter(i => decorModels.has(i.model) && fits(i));
      body = [
        ...this.shop.copies.map(c => card('copy|' + c.of, this.model(c.piece), c.piece.name, coin + fmt(c.price), c.price > this.h.game.s.money ? 'poor' : '')),
        ...decorations.map(i => {
          const stored = this.h.game.stored(i.id);
          return card('item|' + i.id + '|0', i.model, i.name, stored ? `Guardados: ${stored}` : coin + fmt(i.price), stored ? 'mine' : i.price > this.h.game.s.money ? 'poor' : '');
        }),
      ].join('');
    }
    else if (this.tab === 'paint') { const S = this.site.surfaces, s = S[this.surf] ?? S[this.surf = 0]; body = s ? (s.base ? '' : this.chip('', 'Original', true, s)) + (s.wall ? PAINTS : FLOORS.filter(f => !!f.out === !!s.out || s.out && ['tile', 'stone', 'concrete'].includes(f.pat))).map(f => this.chip(f.id, f.name, !!s.wall, s)).join('') : '<p class="empty">Aqui o chão é a areia da praia.</p>'; }
    else body = ITEMS3D.filter(i => i.cat === this.tab && fits(i) && (!this.style || i.style.includes(this.style as never))).sort((a, b) => a.price - b.price).map(i => { const n = this.h.game.stored(i.id); return card('item|' + i.id + '|0', i.model, i.name, n ? `Guardados: ${n}` : coin + fmt(i.price), n ? 'mine' : i.price > this.h.game.s.money ? 'poor' : ''); }).join('') || '<p class="empty">Nenhum item deste estilo aqui.</p>';
    const S = this.site.surfaces; this.tray.className = 'tray shelf'; this.tray.innerHTML = `<div class="cats">${T('own', 'Guardados', mine)}${this.shop ? T('copy', 'Itens da loja') : ''}${S.length ? T('paint', 'Piso e parede') : ''}${(Object.keys(CATS) as Cat[]).map(c => T(c, CATS[c])).join('')}</div>${this.tab === 'paint' ? `<div class="surfs">${S.map((s, i) => `<button data-b="surf|${i}" class="${i === this.surf ? 'on' : ''}">${s.name}</button>`).join('')}</div>` : this.tab in CATS ? `<label class="sty">${glyph('style')}<select aria-label="Estilo"><option value="">Todos os estilos</option>${Object.entries(STYLES).map(([k, v]) => `<option value="${k}"${this.style === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>` : ''}<div class="strip">${body}</div><div class="foot" hidden></div>`;
    this.tray.querySelector('.cats')!.scrollLeft = keep; this.tray.querySelector('.cats .on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); this.pics(); this.foot();
  }
  private chip(id: string, name: string, wall: boolean, s: Surface) { const now = (this.look?.s === s ? this.look.was : this.site.style[s.key]) ?? s.base, p = this.build.cost(s, id); return `<button class="ic sw ${now === id ? 'now' : ''}" data-b="try|${id}" data-id="${id}">${id ? `<img alt="" src="${swatch(id, wall)}">` : `<span class="orig">${glyph('undo')}</span>`}<b>${name}</b><small>${now === id ? 'Em uso' : p ? coin + fmt(p) : 'Grátis'}</small></button>`; }
  private foot() { const f = this.tray.querySelector<HTMLElement>('.foot'); if (!f) return; const l = this.look; f.hidden = !l; for (const b of this.tray.querySelectorAll<HTMLElement>('.sw')) b.classList.toggle('on', !!l && b.dataset.id === l.id); if (l) { const p = this.build.cost(l.s, l.id); f.innerHTML = `<span>${l.s.name}: experimentando</span><button class="btn ${p > this.h.game.s.money ? 'off' : ''}" data-b="apply">${p ? coin + fmt(p) : 'Aplicar'}</button>`; } }

  /** Once per frame. `ix, iz` come from the keyboard. */
  tick(dt: number, ix: number, iz: number) {
    const st = this.h.stage, p = st.pan; if (!p) return; if (ix || iz) { p.x += ix * 9 * dt; p.z += iz * 9 * dt; this.clamp(); }
    if (this.grab) { const [x, y] = this.at, W = innerWidth - st.cover.right, H = innerHeight - this.cover, v = (a: number, b: number) => a < EDGE ? a - EDGE : a > b - EDGE ? a - b + EDGE : 0, dx = v(x, W), dy = y < 64 + EDGE ? y - 64 - EDGE : v(y, H); if (dx || dy) { const k = -7 * dt; st.slide(Math.max(-EDGE, Math.min(EDGE, dx)) * k, Math.max(-EDGE, Math.min(EDGE, dy)) * k); this.clamp(); this.carry(); } }
    const m = this.h.game.s.money; if (Math.floor(m) !== this.money) { this.money = Math.floor(m); this.el.querySelector('.mo b')!.textContent = fmt(m); } if (this.sayT > 0 && (this.sayT -= dt) <= 0) this.el.querySelector<HTMLElement>('.say')!.hidden = true;
  }
  close() { this.revert(); removeEventListener('keydown', this.onKey); this.seen.disconnect(); this.build.end(); this.view.build = null; this.view.mark = ''; this.view.sync(); this.el.remove(); delete this.h.root.dataset.build; this.h.stage.pan = null; this.h.stage.cover = { right: 0, bottom: 0 }; this.h.done(); }
}
