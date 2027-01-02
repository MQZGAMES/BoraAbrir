import { BUSINESSES, bizById } from '../data/businesses';
import { homeById } from '../data/homes';
import { lookOf } from '../gfx/characters';
import { uniformOf } from '../gfx/view';
import { fmt, type Game } from '../sim/game';
import { coin } from './glyphs';
import { bank } from './phone-bank';
import { manage, ventures } from './phone-biz';
import { homeArt, pg, wallpaper } from './phone-glyphs';
import { desk, home } from './phone-home';
import { homes } from './phone-homes';
import { alerts, esc, homeKind, incomeNow, nextBiz, openBiz, pending, rate, tillMax, totalNow } from './phone-kit';
import { shop } from './phone-shop';
import type { AppId, PhoneHost } from './phonehost';
import './phone.css';

export type { AppId, PhoneHost } from './phonehost';
/** One screen of an app. `tabs` shows the bar of the app, `foot` the buttons fixed under the page. */
export interface Page { title: string; html: string; foot?: string; right?: string; /** fills the screen, no scrolling */ flush?: boolean; /** opens one level below the tabs */ sub?: boolean; }
export interface App {
  id: AppId; name: string; icon: string; /** main colour, light and dark */ c: [string, string, string]; /** route, glyph, label */ tabs?: [string, string, string][];
  page(p: Phone, path: string[]): Page; /** taps on `name.verb:args` */ act?: Record<string, (p: Phone, ...a: string[]) => void>; /** pieces redrawn alone: `data-part` */ part?: (p: Phone, key: string) => string;
  /** typing and sliders: `data-in` */ input?: (p: Phone, key: string, v: string, el: HTMLInputElement) => void; count?: (p: Phone) => number;
}
export interface Ask { pic?: string; icon?: string; title: string; text?: string; rows?: [string, string][]; ok: string; bad?: boolean; on: () => void; }
const map: App = { id: 'mapa', name: 'Mapa', icon: 'mapa', c: ['#35a852', '#7ed36f', '#1f7a3a'], page: () => ({ title: 'Mapa', html: '<div class="p-map" data-map></div>', flush: true }) };
export const APPS: App[] = [bank, manage, shop, homes, ventures, map];
const appOf = (id: string) => APPS.find(a => a.id === id);
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/** The phone of the player, and the same apps on the computer at home (`big`). Reads and changes only the game. */
export class Phone {
  onClose: (() => void) | null = null; big = false; /** filters, fields and choices of each app */ st: Record<string, string> = {};
  private el: HTMLElement; private on = false; private route = 'casa'; private past: string[] = []; private slow = 0; private fast = 0; private from: HTMLElement | null = null;
  private pics = new Map<string, string>(); private want = new Set<HTMLImageElement>(); private eye: IntersectionObserver; private photoT = 0; private battery = { level: 1, charging: false }; private gone = 0; private sheetOn: (() => void) | null = null;
  constructor(private root: HTMLElement, public h: PhoneHost) {
    const e = this.el = document.createElement('div'); e.className = 'ph'; e.hidden = true; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Celular');
    e.innerHTML = `<div class="p-dim" data-p="close"></div><div class="p-dev" tabindex="-1"><i class="p-key"></i><i class="p-key k2"></i><div class="p-scr"><header class="p-stat"><b class="p-time"></b><i class="p-notch"></i><span>${pg('sig')}${pg('wifi')}<i class="p-bat"><i></i></i></span></header><header class="p-url"><button data-p="close" class="p-dot" aria-label="Fechar o computador">${pg('x')}</button><button data-p="back" class="p-ub" aria-label="Voltar">${pg('back')}</button><button data-p="home" class="p-ub" aria-label="Início">${pg('casa')}</button><span class="p-addr">${pg('lock')}<b></b></span><b class="p-time"></b></header><nav class="p-side"></nav><div class="p-home"></div><div class="p-view"></div><div class="p-veil" data-p="sheet.off" hidden></div><div class="p-sheet" hidden></div><footer class="p-nav"><button data-p="back" aria-label="Voltar">${pg('back')}</button><button data-p="home" aria-label="Início"><i></i></button><button data-p="close" aria-label="Guardar o celular">${pg('x')}</button></footer></div></div>`;
    root.append(e); this.eye = new IntersectionObserver(L => { for (const x of L) { const i = x.target as HTMLImageElement; if (x.isIntersecting) this.want.add(i); else this.want.delete(i); } }, { rootMargin: '260px', scrollMargin: '260px' } as IntersectionObserverInit);
    e.addEventListener('click', ev => this.click(ev)); e.addEventListener('input', ev => this.input(ev)); e.addEventListener('error', ev => { const i = ev.target as HTMLImageElement; if (i.dataset?.photo) { i.hidden = true; delete i.dataset.photo; } }, true); e.addEventListener('scroll', ev => this.scrolled(ev.target as HTMLElement), { capture: true, passive: true }); this.gestures();
    for (const k of ['keydown', 'keyup']) e.addEventListener(k, ev => { if ((ev.target as HTMLElement).tagName === 'INPUT' && (ev as KeyboardEvent).key !== 'Escape') { ev.stopPropagation(); if ((ev as KeyboardEvent).key === 'Enter') (ev.target as HTMLElement).blur(); } });
    addEventListener('keydown', ev => { if (!this.on || ev.key !== 'Escape') return; ev.stopPropagation(); ev.preventDefault(); if (!this.$('.p-sheet').hidden) this.closeSheet(); else this.close(); }, true);
    (navigator as unknown as { getBattery?: () => Promise<{ level: number; charging: boolean }> }).getBattery?.().then(b => { this.battery = b; this.clock(); }, () => {});
  }
  get g(): Game { return this.h.game; } get shown() { return this.on; } get at() { return this.h.at(); }
  $<T extends HTMLElement = HTMLElement>(q: string) { return this.el.querySelector<T>(q)!; }

  /* ───── open and close ───── */
  open(app?: AppId, big = false) {
    clearTimeout(this.gone); this.big = big; this.on = true; this.past = []; this.from = null; this.el.hidden = false; this.el.classList.remove('bye'); this.el.classList.toggle('xbig', big); this.el.setAttribute('aria-label', big ? 'Computador' : 'Celular'); this.$('.p-dev').style.cssText = ''; this.closeSheet(true);
    this.route = app && app !== 'casa' ? app : 'casa'; if (!big) this.paintHome(); this.render(); this.clock(); this.h.sound.sfx('open'); void this.el.offsetWidth; this.el.classList.add('on'); this.$('.p-dev').focus({ preventScroll: true });
  }
  close() {
    if (!this.on) return; this.on = false; this.h.sound.sfx('close'); this.closeSheet(true); this.el.classList.remove('on'); this.el.classList.add('bye'); this.$('.p-dev').style.transition = ''; (document.activeElement as HTMLElement | null)?.blur?.();
    this.gone = window.setTimeout(() => { this.el.hidden = true; this.$('.p-view').innerHTML = ''; this.want.clear(); this.eye.disconnect(); }, still() ? 0 : 280); this.onClose?.();
  }

  /* ───── moving between screens ───── */
  get path() { return this.route.split('/'); } get app() { return appOf(this.path[0]); }
  /** Goes to a route such as `gestao/burger/equipe`. A tab or filter change passes `swap` and leaves no trace for the back button. */
  go(route: string, swap = false) { if (route === this.route) return this.render(); const was = this.route; if (!swap && was !== 'casa') this.past.push(was); if (this.past.length > 20) this.past.shift(); this.closeSheet(); this.route = route; this.render(swap ? 'fade' : was === 'casa' && !this.big ? 'zoom' : 'in'); }
  back() { if (!this.$('.p-sheet').hidden) return this.closeSheet(); const r = this.past.pop(); if (r) { this.route = r; this.render('out'); } else if (this.path.length > 1 && this.app && !this.app.tabs?.some(t => t[0] === this.route)) { this.route = this.path[0]; this.render('out'); } else this.toHome(); }
  toHome() {
    this.closeSheet(); if (this.route === 'casa') return this.close(); this.past = []; this.route = 'casa'; if (this.big) return this.render('out'); this.h.sound.sfx('close'); this.paintHome(); const v = this.$('.p-view'), a = still() ? null : v.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.3)', opacity: 0 }], { duration: 210, easing: 'cubic-bezier(.4,0,.8,.4)' });
    this.el.dataset.app = 'casa'; const end = () => { if (this.route === 'casa') { v.innerHTML = ''; v.hidden = true; } }; if (a) a.onfinish = end; else end();
  }
  /** Draws the current screen again, keeping scroll and focus unless it is a new one. */
  render(anim: '' | 'in' | 'out' | 'fade' | 'zoom' = '') {
    const v = this.$('.p-view'), D = this.el, app = this.app, keep = anim ? null : [...v.querySelectorAll<HTMLElement>('.p-body,[data-keep]')].map(e => [e.scrollTop, e.scrollLeft]), rows = anim === 'fade' ? [...v.querySelectorAll<HTMLElement>('[data-keep]')].map(e => e.scrollLeft) : null, f = document.activeElement as HTMLInputElement | null, fid = f && v.contains(f) ? f.dataset.in ?? '' : '', sel = f?.selectionStart ?? null;
    D.dataset.app = app?.id ?? 'casa'; if (!app && !this.big) { v.innerHTML = ''; v.hidden = true; this.paintHome(); return; }
    const A = app ?? desk, [c, b, d] = A.c, path = this.path.slice(1), pg1 = A.page(this, path), here = A.tabs?.find(t => t[0] === this.route) ? this.route : A.tabs?.find(t => t[0] !== A.id && this.route.startsWith(t[0]))?.[0] ?? A.id; v.hidden = false; this.$('.p-scr').style.cssText = `--a:${c};--b:${b};--d:${d}`;
    v.className = `p-view${pg1.flush ? ' flush' : ''}${pg1.sub ? ' sub' : ''}`; v.innerHTML = `<header class="p-head">${pg1.sub ? `<button class="p-ib" data-p="back" aria-label="Voltar">${pg('back')}</button>` : ''}<h1>${pg1.title}</h1>${pg1.right ?? ''}</header>${A.tabs && !pg1.sub ? `<nav class="p-tabs">${A.tabs.map(([r, i, n]) => `<button data-p="tab:${r}" class="${r === here ? 'on' : ''}"${r === here ? ' aria-current="page"' : ''}>${pg(i)}<span>${n}</span></button>`).join('')}</nav>` : ''}<main class="p-body"><div class="p-in">${pg1.html}</div></main>${pg1.foot ? `<div class="p-foot">${pg1.foot}</div>` : ''}`;
    if (this.big) this.side(); this.$('.p-addr b').textContent = `bora.app/${this.route === 'casa' ? '' : this.route}`; this.$('.p-ub').classList.toggle('xno', this.route === 'casa');
    if (keep) [...v.querySelectorAll<HTMLElement>('.p-body,[data-keep]')].forEach((e, i) => { if (keep[i]) { e.scrollTop = keep[i][0]; e.scrollLeft = keep[i][1]; } }); else if (rows) v.querySelectorAll<HTMLElement>('[data-keep]').forEach((e, i) => { if (rows[i]) e.scrollLeft = rows[i]; });
    for (const e of v.querySelectorAll<HTMLElement>('[data-keep]')) { const o = e.querySelector<HTMLElement>('.on'); if (o && (o.offsetLeft + o.offsetWidth > e.scrollLeft + e.clientWidth || o.offsetLeft < e.scrollLeft)) e.scrollLeft = o.offsetLeft - e.clientWidth / 2 + o.offsetWidth / 2; }
    if (fid) { const n = v.querySelector<HTMLInputElement>(`[data-in="${fid}"]`); if (n) { n.focus({ preventScroll: true }); if (sel !== null && n.type === 'search') n.setSelectionRange(sel, sel); } }
    const m = v.querySelector<HTMLElement>('[data-map]'); if (m) this.h.map(m); this.scan(); this.live(); this.scrolled(v.querySelector<HTMLElement>('.p-body')!);
    if (!anim || still()) return; const ease = 'cubic-bezier(.2,.85,.25,1)', body = v.querySelector<HTMLElement>('.p-body')!; if (anim === 'zoom') { const s = this.$('.p-scr').getBoundingClientRect(), i = this.from?.getBoundingClientRect(); v.style.transformOrigin = i ? `${i.left + i.width / 2 - s.left}px ${i.top + i.height / 2 - s.top}px` : '50% 80%'; v.animate([{ transform: 'scale(.18)', opacity: 0, borderRadius: '90px' }, { opacity: 1, offset: .4 }, { transform: 'none', opacity: 1, borderRadius: '0' }], { duration: 300, easing: ease }); } else if (anim === 'fade') body.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: ease }); else for (const e of v.querySelectorAll('.p-body,.p-foot,h1')) e.animate([{ opacity: 0, transform: `translateX(${anim === 'in' ? 34 : -34}px)` }, { opacity: 1, transform: 'none' }], { duration: 230, easing: ease });
  }
  /** Redraws one piece of the page. */
  part(key: string) { const a = this.app ?? desk, e = this.el.querySelector<HTMLElement>(`[data-part="${key}"]`); if (e && a.part) { const html = a.part(this, key); if (html !== this.cacheP.get(e)) { this.cacheP.set(e, html); e.innerHTML = html; this.scan(); this.live(); } } }
  private cacheP = new WeakMap<HTMLElement, string>();
  private paintHome() { const e = this.$('.p-home'), html = home(this); if (this.cacheP.get(e) !== html) { this.cacheP.set(e, html); e.innerHTML = html; this.scan(); } this.live(); }
  private side() { const g = this.g, html = `<div class="p-me"><span class="p-ava">${this.me(44)}</span><span><b>${esc(g.s.name || 'Você')}</b><small>Nível ${g.s.level}</small></span></div><button data-p="home" class="${this.route === 'casa' ? 'on' : ''}"><span class="p-ic s" style="--a:${desk.c[0]};--b:${desk.c[1]}">${pg(desk.icon)}</span><em>${desk.name}</em></button>${APPS.map(a => `<button data-p="tab:${a.id}" class="${this.app === a ? 'on' : ''}"><span class="p-ic s" style="--a:${a.c[0]};--b:${a.c[1]}">${pg(a.icon)}</span><em>${a.name}</em>${this.badge(a)}</button>`).join('')}<div class="p-sbal"><small>Saldo</small><b>${coin}<span data-l="money"></span></b><small>+<span data-l="income"></span> por min</small></div>`, e = this.$('.p-side'); if (this.cacheP.get(e) !== html) { this.cacheP.set(e, html); e.innerHTML = html; } }
  badge(a: App) { const n = a.count?.(this) ?? 0; return n > 0 ? `<i class="p-badge">${n > 9 ? '9+' : n}</i>` : ''; }
  counts = { alerts: () => openBiz(this.g).reduce((n, d) => n + alerts(this.g, d.id, this.at).filter(a => a.lv > 0).length, 0), tills: () => openBiz(this.g).filter(d => pending(this.g, d.id, this.at) >= Math.max(1, tillMax(this.g, d.id) * .05)).length, next: () => { const d = nextBiz(this.g); return d && this.g.s.money >= d.open ? BUSINESSES.filter(x => !this.g.s.biz[x.id].open && this.g.s.money >= x.open).length : 0; } };

  /* ───── sheets ───── */
  sheet(html: string, on?: () => void, fn = '') { const s = this.$('.p-sheet'), v = this.$('.p-veil'), same = fn && !s.hidden && s.dataset.fn === fn, top = s.scrollTop; s.dataset.fn = fn; s.innerHTML = `<i class="p-grip"></i>${html}`; this.sheetOn = on ?? null; v.hidden = s.hidden = false; s.scrollTop = same ? top : 0; this.scan(); this.live(); if (!same && !still()) { s.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.25,1)' }); v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); } }
  closeSheet(now = false) { const s = this.$('.p-sheet'), v = this.$('.p-veil'); if (s.hidden) return; this.sheetOn = null; const end = () => { s.hidden = v.hidden = true; s.innerHTML = ''; }; if (now || still()) return end(); v.hidden = true; const html = s.innerHTML; s.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(50%)', opacity: 0 }], { duration: 150 }).onfinish = () => { if (s.innerHTML === html && !this.sheetOn) end(); }; }
  /** Question before something that is hard to undo. */
  ask(a: Ask) { this.h.sound.sfx('click'); this.sheet(`<div class="p-ask">${a.pic ? `<span class="p-apic">${a.pic}</span>` : a.icon ? `<span class="p-aic${a.bad ? ' bad' : ''}">${pg(a.icon)}</span>` : ''}<h2>${a.title}</h2>${a.text ? `<p>${a.text}</p>` : ''}${a.rows ? `<dl>${a.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}<div class="p-two"><button class="p-btn soft" data-p="sheet.off">Agora não</button><button class="p-btn${a.bad ? ' bad' : ''}" data-p="sheet.ok">${a.ok}</button></div></div>`, a.on); }
  /** Asks first when the price takes a good share of the balance. */
  spend(price: number, a: Omit<Ask, 'rows'>) { if (price > this.g.s.money * .3) this.ask({ ...a, rows: [['Preço', this.cash(price)], ['Saldo depois', this.cash(this.g.s.money - price)]] }); else a.on(); }

  /* ───── feedback ───── */
  good(icon: string, title: string, text = '', sfx = 'buy', cls = 't-green') { this.h.sound.sfx(sfx, 4); this.h.buzz(18); this.h.toast(pg(icon), title, text, cls); this.h.changed(); this.render(); }
  bad(text: string, el?: HTMLElement) { this.h.sound.sfx('no'); this.h.buzz(30); this.h.toast(pg('info'), text, '', 't-pink'); el?.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], 260); }

  /* ───── building blocks ───── */
  cash(n: number) { return `<span class="p-m">${coin}${fmt(n)}</span>`; }
  /** Picture of a model. Drawn when it comes into view, at once when it is ready. */
  img(model: string, css = 56, cls = '') { const k = `${model}|${css}`, u = this.pics.get(k); return u ? `<img class="${cls}" alt="" src="${u}">` : `<img class="p-load ${cls}" alt="" data-m="${k}">`; }
  /** Product that represents a business, on a tile of its colour. */
  sign(id: string, css = 56, cls = '') { const t = bizById(id).theme; return `<span class="p-sign ${cls}" style="--s:${t.accent};--t:${t.accent2}">${this.img(this.g.sellable(id)[0] ?? 'burger', css)}</span>`; }
  face(biz: string, role: string, seed: number, css = 56) { const k = `face:${biz}:${role}:${seed}|${css}`, u = this.pics.get(k); return u ? `<img alt="" src="${u}">` : `<img class="p-load" alt="" data-m="${k}">`; }
  me(css = 56) { const k = `me:${JSON.stringify(this.g.s.look)}|${css}`, u = this.pics.get(k); return u ? `<img alt="" src="${u}">` : `<img class="p-load" alt="" data-m="${esc(k)}">`; }
  photo(id: string) { const h = homeById(id), u = this.h.photo(id); return `<span class="p-photo">${homeArt({ outer: h.skin.outer, trim: h.skin.trim, view: h.skin.view, tall: homeKind(id) === 'ap', pool: !!h.pools?.length })}<img alt="Foto: ${h.name}" data-photo="${id}"${u ? ` src="${u}"` : ' hidden'}></span>`; }
  /** Button that costs money. It greys out, and says why when tapped, while the balance is short. */
  buy(act: string, label: string, price: number, cls = '', why = '') { return `<button class="p-btn buy ${cls}${why || this.g.s.money + 1e-6 < price ? ' xno' : ''}" data-p="${act}" data-c="${price}"${why ? ` data-why="${esc(why)}"` : ''}>${label ? `<span>${label}</span>` : ''}<span class="p-m">${price > 0 ? coin + fmt(price) : 'Grátis'}</span></button>`; }

  /* ───── numbers that move ───── */
  tick(dt: number) { if (!this.on) return; if ((this.fast += dt) >= .2) { this.fast = 0; this.live(); } if ((this.slow += dt) < 1) return; this.slow = 0; this.clock(); if (this.route === 'casa' && !this.big) this.paintHome(); else for (const e of this.$('.p-view').querySelectorAll<HTMLElement>('[data-part][data-auto]')) this.part(e.dataset.part!); if (this.big) this.side(); }
  private value(k: string): [number, string] {
    const g = this.g, [a, b] = k.split(':'), n = a === 'money' ? g.s.money : a === 'worth' ? g.worth().total : a === 'income' ? totalNow(g, this.at) : a === 'biznow' ? openBiz(g).reduce((t, d) => t + incomeNow(g, d.id, this.at), 0) : a === 'fund' ? g.s.fund : a === 'yield' ? g.yield : a === 'yield60' ? g.yield * 60 : a === 'pend' ? b ? pending(g, b, this.at) : openBiz(g).reduce((t, d) => t + pending(g, d.id, this.at), 0) : a === 'now' ? incomeNow(g, b, this.at) : a === 'earned' ? g.s.biz[b].earned : a === 'served' ? g.s.biz[b].served : 0; return [n, /income|yield$|now/.test(a) ? rate(n) : fmt(n)];
  }
  private live() {
    const put = (e: Element, t: string) => { if (e.textContent !== t) e.textContent = t; }, memo = new Map<string, [number, string]>(), val = (k: string) => { let v = memo.get(k); if (!v) memo.set(k, v = this.value(k)); return v; }, money = this.g.s.money + 1e-6;
    for (const e of this.el.querySelectorAll<HTMLElement>('[data-l],[data-z],[data-w],[data-c]')) { const d = e.dataset; if (d.l) put(e, val(d.l)[1]); if (d.z) e.classList.toggle('xno', val(d.z)[0] < 1); if (d.w) { const m = tillMax(this.g, d.w); e.style.transform = `scaleX(${m ? Math.min(1, this.g.s.biz[d.w].till / m).toFixed(3) : 0})`; } if (d.c && !d.why) e.classList.toggle('xno', money < +d.c); }
  }
  private clock() { const t = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); for (const e of this.el.querySelectorAll('.p-time')) if (e.textContent !== t) e.textContent = t; const b = this.$('.p-bat'); b.style.setProperty('--k', `${Math.max(.08, this.battery.level)}`); b.classList.toggle('xlow', this.battery.level < .2 && !this.battery.charging); }

  /* ───── pictures ───── */
  private scan() { for (const i of this.el.querySelectorAll<HTMLImageElement>('img[data-m]')) this.eye.observe(i); for (const i of this.want) if (!i.isConnected) this.want.delete(i); }
  /** Draws the pictures in view, a few each frame. */
  pictures() {
    if (!this.on) return; const end = performance.now() + 6, I = this.h.icons;
    for (const i of this.want) { if (performance.now() > end) return; this.want.delete(i); this.eye.unobserve(i); const k = i.dataset.m; if (!k || !i.isConnected) continue; let u = this.pics.get(k); if (!u) { const cut = k.lastIndexOf('|'), m = k.slice(0, cut), css = +k.slice(cut + 1); if (m.startsWith('face:')) { const [, b, r, s] = m.split(':'); u = I.face(m, uniformOf(bizById(b).theme, r, +s), false, css); } else if (m.startsWith('me:')) u = I.face(m, lookOf(this.g.s.look), false, css); else u = I.url(m, css); this.pics.set(k, u); } i.src = u; i.removeAttribute('data-m'); i.classList.replace('p-load', 'p-got'); }
    if (performance.now() < this.photoT) return; this.photoT = performance.now() + 400; for (const i of this.el.querySelectorAll<HTMLImageElement>('img[data-photo][hidden]')) { const u = this.h.photo(i.dataset.photo!); if (u) { i.src = u; i.hidden = false; return; } }
  }

  /* ───── fingers ───── */
  private click(ev: MouseEvent) {
    const t = (ev.target as HTMLElement).closest<HTMLElement>('[data-p]'); if (!t || this.dragged) { this.dragged = false; return; } const s = this.h.sound, [verb, ...a] = t.dataset.p!.split(':'); if (t.classList.contains('xno')) { const c = +(t.dataset.c ?? 0); return this.bad(t.dataset.why ?? (c ? `Faltam ${fmt(Math.ceil(c - this.g.s.money))} para isso` : t.dataset.z ? 'Nada para recolher agora' : 'Agora não dá'), t); }
    switch (verb) {
      case '': return; case 'close': if (!this.$('.p-sheet').hidden) return this.closeSheet(); return this.close(); case 'back': s.sfx('click'); return this.back(); case 'home': s.sfx('click'); return this.toHome();
      case 'app': s.sfx('click'); this.from = t.querySelector<HTMLElement>('.p-ic') ?? t; return this.go(a[0]); case 'goto': s.sfx('click'); return this.go(a[0]); case 'tab': s.sfx('click'); this.closeSheet(); if (this.big && appOf(a[0].split('/')[0]) !== this.app) return this.go(a[0]); return this.go(a[0], this.route !== 'casa');
      case 'set': s.sfx('click'); this.st[a[0]] = this.st[a[0]] === a[1] && a[2] === '?' ? '' : a[1]; { const sh = this.$('.p-sheet'), f = sh.hidden ? '' : sh.dataset.fn; if (f) { this.render(); const [x, y] = f.split('.'); appOf(x)!.act![y](this); } else this.render('fade'); } return;
      case 'sheet.off': s.sfx('click'); return this.closeSheet(); case 'sheet.ok': { const f = this.sheetOn; this.closeSheet(); return f?.(); }
    }
    const [name, fn] = verb.split('.'), A = name === 'bank' ? bank : name === 'biz' ? manage : name === 'shop' ? shop : name === 'homes' ? homes : null; A?.act?.[fn]?.(this, ...a);
  }
  private input(ev: Event) { const t = ev.target as HTMLInputElement, k = t.dataset.in; if (k) (this.app ?? desk).input?.(this, k, t.value, t); }
  private scrolled(e: HTMLElement) { if (!e?.classList?.contains('p-body')) return; this.$('.p-view').classList.toggle('sc', e.scrollTop > 6); if (e.scrollTop + e.clientHeight > e.scrollHeight - 500) { const m = e.querySelector<HTMLElement>('[data-more]'); if (m) { const [n, f] = m.dataset.more!.split('.'); appOf(n)?.act?.[f](this); } } }
  private dragged = false;
  /** Swipe down on the top of the device or on the home screen puts it away; from the left edge goes back; up on the bar goes home. Charts are read with a finger. */
  private gestures() {
    const dev = this.$('.p-dev'); let k = '', x0 = 0, y0 = 0, t0 = 0, chart: HTMLElement | null = null;
    this.el.addEventListener('pointerdown', e => { const t = e.target as HTMLElement, r = this.$('.p-scr').getBoundingClientRect(); this.dragged = false; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; chart = t.closest('.p-chart'); k = chart ? 'chart' : t.closest('.p-grip,.p-sheet') && !t.closest('input') ? 'sheet' : t.closest('.p-nav') ? 'nav' : !this.big && t.closest('.p-stat,.p-head,.p-home') ? 'down' : x0 - r.left < 26 && t.closest('.p-view') && !t.closest('input') ? 'edge' : ''; if (chart) this.scrub(chart, e.clientX); });
    this.el.addEventListener('pointermove', e => {
      if (!k || (!e.buttons && e.pointerType === 'mouse' && k !== 'chart')) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (k === 'chart') return this.scrub(chart!, e.clientX); if (k === 'down' && dy > 8) { this.dragged = true; dev.style.transition = 'none'; dev.style.transform = `translateY(${dy - 8}px)`; } if (k === 'sheet' && dy > 8 && this.$('.p-sheet').scrollTop <= 0) { this.$('.p-sheet').style.transform = `translateY(${dy - 8}px)`; this.dragged = dy > 14; }
    });
    const up = (e: PointerEvent) => { const dx = e.clientX - x0, dy = e.clientY - y0, quick = e.timeStamp - t0 < 260, was = k; k = ''; if (was === 'chart') return void this.tip(chart!); const s = this.$('.p-sheet'); s.style.transform = ''; if (was === 'down' && this.dragged) { dev.style.transition = ''; if (dy > 120 || (quick && dy > 45)) this.close(); dev.style.transform = ''; } if (was === 'sheet' && this.dragged && (dy > 90 || (quick && dy > 40))) this.closeSheet(); if (was === 'nav' && dy < -26) { this.dragged = true; if (this.route !== 'casa') this.toHome(); } if (was === 'edge' && dx > 64 && Math.abs(dy) < 60) { this.dragged = true; this.back(); } if (this.dragged) setTimeout(() => { this.dragged = false; }, 60); };
    addEventListener('pointerup', e => { if (this.on && k) up(e); }); addEventListener('pointercancel', () => { k = ''; dev.style.transition = ''; dev.style.transform = ''; this.$('.p-sheet').style.transform = ''; if (chart) this.tip(chart); });
    this.el.addEventListener('pointerover', e => { const c = (e.target as HTMLElement).closest<HTMLElement>('.p-chart'); if (e.pointerType === 'mouse' && c && !e.buttons) { chart = c; k = 'chart'; } }); this.el.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && k === 'chart' && chart && !chart.contains(e.relatedTarget as Node)) { this.tip(chart); k = ''; } });
  }
  private tip(c: HTMLElement) { const t = c.querySelector<HTMLElement>('.p-tip'); if (t) t.hidden = true; }
  /** Value under the finger. */
  private scrub(c: HTMLElement, x: number) { const r = c.getBoundingClientRect(), v = c.dataset.vals!.split(',').map(Number), i = Math.max(0, Math.min(v.length - 1, Math.round((x - r.left) / r.width * (v.length - 1)))), t = c.querySelector<HTMLElement>('.p-tip')!, m = (v.length - 1 - i) * +c.dataset.step!; t.hidden = false; t.style.setProperty('--x', `${i / (v.length - 1) * 100}%`); t.classList.toggle('r', i > v.length / 2); t.firstElementChild!.textContent = fmt(v[i]) + c.dataset.unit; t.lastElementChild!.textContent = m ? `há ${m < 60 ? m + ' min' : Math.floor(m / 60) + ' h'}` : 'agora'; }
}
