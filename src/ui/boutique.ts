import { BEARDS, CATS, FACES, HAIRCUTS, HAIRTONES, SKINTONES, WEAR, newLook, setSex, sorted, takeOff, tryOn, wearById, type LookSave, type Slot, type Wear } from '../data/wardrobe';
import { lookOf } from '../gfx/characters';
import type { Frame } from '../gfx/icons';
import { fmt } from '../sim/game';
import { coin, glyph } from './glyphs';
import type { Host } from './ui';

/** How the thumbnail of each kind of piece is framed. */
const FULL: Frame = { s: .62, y: -.52, yaw: .4 }, HEAD: Frame = { s: 1, y: -1.2, yaw: .42 }, FACE: Frame = { s: 1.32, y: -1.25, yaw: .22 }, FRAMES: Partial<Record<Slot, Frame>> = { top: { s: .88, y: -.7, yaw: .4 }, bottom: { s: .84, y: -.36, yaw: .4 }, full: FULL, shoes: { s: 1.5, y: -.3, yaw: .65 }, hat: { s: .9, y: -1.16, yaw: .42 }, glasses: { s: 1.2, y: -1.28, yaw: .25 }, ear: { s: 1.45, y: -1.3, x: 0, yaw: .8 }, neck: { s: 1.25, y: -1.02, yaw: .25 }, wrist: { s: 1.9, y: -1.02, x: -.62, yaw: .3 }, arm: { s: 1.9, y: -1.02, x: .55, yaw: -.3 }, back: { s: .84, y: -.72, yaw: 3.7 }, apron: { s: .84, y: -.62, yaw: .4 } };
/** Tabs where the face matters more than the body. */
const CLOSE = ['body', 'hats', 'glasses', 'ears'];
const KEEP: Slot[] = ['top', 'bottom', 'full', 'shoes'];
/** The clothing shop: try anything on for free, pay only for what you take. Body options never cost anything. */
export class Boutique {
  el = document.createElement('div'); /** what the mirror shows */ trial: LookSave; private cat = 'body'; private sel = ''; private queue: [HTMLImageElement, string, LookSave, Frame][] = []; private top = new Map<string, number>();
  constructor(private h: Host, private say: (icon: string, title: string, sub?: string, tile?: string) => void, private done: () => void) {
    this.trial = this.h.game.s.look; this.el.className = 'btq'; this.el.innerHTML = `<div class="bar0"><button class="btn blue" data-b="exit">${glyph('door')}Sair</button><span class="sp"></span><div class="pill mo2">${coin}<b></b></div></div><div class="turns"><button class="rnd" data-b="spin" aria-label="Ver de costas">${glyph('turn')}</button></div><section class="rackp"><div class="cats" role="tablist"></div><div class="grid"></div><footer></footer></section>`;
    this.el.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-b]'); if (b) this.act(b.dataset.b!); }); this.render(true); this.zoom();
  }
  private zoom() { if (this.h.studio) this.h.studio.near = CLOSE.includes(this.cat); }
  private q<T extends HTMLElement = HTMLElement>(s: string) { return this.el.querySelector<T>(s)!; } private get g() { return this.h.game; }
  /** Pieces on trial that still have to be paid for. */
  private get cart(): Wear[] { return Object.values(this.trial.wear).map(v => wearById(v![0])!).filter(w => !this.g.s.owned.includes(w.id)); }
  private get total() { return this.cart.reduce((a, w) => a + w.price, 0); }
  /** Tells the camera which part of the screen is covered by the menu. */
  layout() { const c = this.h.studio?.view, p = this.q('.rackp'), side = innerWidth >= 760 || innerWidth > innerHeight; if (c) { c.right = side ? innerWidth - p.offsetLeft : 0; c.bottom = side ? 0 : p.offsetHeight; } }
  tick() { const t = fmt(this.g.s.money), e = this.q('.mo2 b'); if (e.textContent !== t) e.textContent = t; const b = this.el.querySelector('[data-b=buy]'); b?.classList.toggle('off', this.g.s.money + 1e-6 < this.total); }
  close() { this.queue = []; this.el.remove(); }

  private act(a: string) {
    const [k, x] = a.split(':'), s = this.h.sound, g = this.g; switch (k) {
      case 'exit': s.sfx('close'); this.done(); break; case 'spin': s.sfx('click'); this.h.studio?.flip(); break; case 'cat': s.sfx('click'); this.top.set(this.cat, this.q('.grid').scrollTop); this.cat = x; this.sel = this.worn()?.id ?? ''; this.render(true); this.zoom(); this.h.studio?.face(.35); break;
      case 'item': { const w = wearById(x)!, on = this.trial.wear[w.slot]?.[0] === x; if (on && this.sel === x && !KEEP.includes(w.slot)) return this.strip(w); s.sfx(on ? 'click' : 'pick'); this.sel = x; if (!on) this.put(w, 0); else this.render(); break; }
      case 'col': { const w = wearById(this.sel); if (w) { s.sfx('pop'); this.put(w, +x); } break; } case 'off': { const w = wearById(this.sel); if (w) this.strip(w); break; }
      case 'buy': { const L = this.cart; if (g.s.money + 1e-6 < this.total) { s.sfx('no'); this.say(coin, 'Falta dinheiro', `Você precisa de ${fmt(this.total - g.s.money)} a mais`); break; } for (const w of L) g.wear(w.id, this.trial.wear[w.slot]![1]); g.s.look = this.trial; s.sfx('wear'); this.show(true); this.h.save(); this.say(glyph('check'), L.length > 1 ? `${L.length} peças novas!` : `${L[0].name} é sua compra`, 'Guardado no seu guarda-roupa', 't-green'); this.render(); break; }
      case 'back': this.trial = g.s.look; s.sfx('close'); this.show(); this.render(); break;
      case 'sex': this.body(l => setSex(l, x as 'm')); break; case 'skin': this.body(l => ({ ...l, skin: +x })); break; case 'hair': this.body(l => ({ ...l, hair: x })); break; case 'hairc': this.body(l => ({ ...l, hairC: +x })); break; case 'face': this.body(l => ({ ...l, face: x })); break; case 'beard': this.body(l => ({ ...l, beard: +x })); break;
    }
  }
  private worn() { return Object.values(this.trial.wear).map(v => wearById(v![0])!).find(w => w.cat === this.cat); }
  /** Pieces the player owns are kept on at once; the others stay only in the mirror. */
  private put(w: Wear, color: number) { this.trial = tryOn(this.trial, w.id, color); const g = this.g; if (!this.cart.length) g.s.look = this.trial; else if (g.s.owned.includes(w.id)) g.s.look = tryOn(g.s.look, w.id, color); this.show(true); this.render(); }
  private strip(w: Wear) { this.h.sound.sfx('drop'); this.trial = takeOff(this.trial, w.slot); if (this.g.s.look.wear[w.slot]) this.g.s.look = takeOff(this.g.s.look, w.slot); this.sel = ''; this.show(); this.render(); }
  private body(f: (l: LookSave) => LookSave) { this.h.sound.sfx('pop'); this.trial = f(this.trial); this.g.s.look = f(this.g.s.look); this.show(true); this.render(); }
  private show(joy = false) { this.h.studio?.wear(this.trial, joy, this.cat === 'extras'); }

  private dots(list: string[], on: number, act: string, label: string) { return `<div class="cols" role="group" aria-label="${label}">${list.map((c, i) => `<button class="${i === on ? 'on' : ''}" style="--c:${c}" data-b="${act}:${i}" aria-label="${label} ${i + 1}"></button>`).join('')}</div>`; }
  private render(fresh = false) {
    const t = this.trial, g = this.g; if (fresh) { this.q('.cats').innerHTML = [...CATS].sort((a, b) => t.sex === 'm' ? +(a.id === 'dresses') - +(b.id === 'dresses') : 0).map(c => `<button role="tab" class="${c.id === this.cat ? 'on' : ''}" data-b="cat:${c.id}">${glyph(c.icon)}${c.id === 'bottoms' && t.sex === 'm' ? 'Calças' : c.name}</button>`).join(''); this.q('.cats .on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
    const box = this.q('.grid'), was = fresh ? this.top.get(this.cat) ?? 0 : box.scrollTop, naked: LookSave = { ...newLook(), sex: t.sex, skin: t.skin, hair: t.hair, hairC: t.hairC, face: t.face, beard: t.beard }; const list = sorted(WEAR.filter(w => w.cat === this.cat && (!w.only || w.only === t.sex)), t.sex), other = (w: Wear) => !!w.cut && w.cut !== t.sex; this.queue = []; const jobs: [string, LookSave, Frame][] = [], pic = (key: string, l: LookSave, f: Frame) => { const k = [l.sex, l.skin, l.hair, l.hairC, l.face, l.beard, key].join('-'); jobs.push([k, l, f]); return `<img alt="" data-k="${jobs.length - 1}">`; };
    if (this.cat === 'body') box.innerHTML = `<div class="seg">${[['m', 'Masculino'], ['f', 'Feminino']].map(([k, n]) => `<button class="${t.sex === k ? 'on' : ''}" data-b="sex:${k}">${n}</button>`).join('')}</div><h4>Pele</h4>${this.dots(SKINTONES, t.skin, 'skin', 'Tom de pele')}<h4>Rosto</h4><div class="items">${FACES.map(f => `<button class="it ${t.face === f.id ? 'on' : ''}" data-b="face:${f.id}">${pic('face', { ...naked, face: f.id }, FACE)}<b>${f.name}</b></button>`).join('')}</div><h4>Cabelo</h4>${this.dots(HAIRTONES, t.hairC, 'hairc', 'Cor do cabelo')}<div class="items">${sorted(HAIRCUTS, t.sex).map(h => `<button class="it ${t.hair === h.id ? 'on' : ''}" data-b="hair:${h.id}">${pic('cut', { ...naked, hair: h.id }, HEAD)}<b>${h.name}</b></button>`).join('')}</div>${t.sex === 'm' ? `<h4>Barba</h4><div class="items">${BEARDS.map(({ name: n }, i) => `<button class="it ${t.beard === i ? 'on' : ''}" data-b="beard:${i}">${pic('beard', { ...naked, beard: i }, FACE)}<b>${n}</b></button>`).join('')}</div>` : ''}`;
    else box.innerHTML = `<div class="items">${list.map((w, i) => { const v = t.wear[w.slot], on = v?.[0] === w.id, own = g.s.owned.includes(w.id), c = on ? v![1] : 0; return `${i && other(w) && !other(list[i - 1]) ? '<h4 class="more">Mais peças</h4>' : ''}<button class="it ${on ? 'on' : ''} ${this.sel === w.id ? 'sel' : ''}" data-b="item:${w.id}">${pic(w.id + c, tryOn(w.slot === 'apron' ? naked : { ...naked, wear: { ...naked.wear, apron: undefined } }, w.id, c), FRAMES[w.slot] ?? FULL)}<b>${w.name}</b><span class="${own ? 'own' : ''}">${own ? glyph('check') + (on ? 'Vestido' : 'Seu') : coin + fmt(w.price)}</span></button>`; }).join('')}</div>`;
    box.scrollTop = was; box.querySelectorAll<HTMLImageElement>('img[data-k]').forEach(i => { const [k, l, f] = jobs[+i.dataset.k!], hit = this.h.icons.cached('w' + k, f, this.css); if (hit) i.src = hit; else this.queue.push([i, k, l, f]); });
    const w = wearById(this.sel), on = !!w && t.wear[w.slot]?.[0] === w.id && w.cat === this.cat, L = this.cart; let F = on && w!.colors.length > 1 ? this.dots(w!.colors, t.wear[w!.slot]![1], 'col', 'Cor') : `<p>${this.cat === 'body' ? 'Mudanças no corpo são grátis.' : on ? w!.name : 'Toque numa peça para experimentar.'}</p>`;
    if (L.length) F += `<div class="pay"><button class="btn off2" data-b="back">Devolver</button><button class="btn" data-b="buy">Comprar${L.length > 1 ? ` ${L.length}` : ''} ${coin}${fmt(this.total)}</button></div>`; else if (on && !KEEP.includes(w!.slot)) F += `<div class="pay"><button class="btn off2" data-b="off">Tirar</button></div>`; this.q('footer').innerHTML = F; this.tick();
  }
  /** Draws a few thumbnails per frame so opening a tab never stutters. */
  pump() { const w = this.queue.find(j => j[0].isConnected)?.[0].clientWidth; if (w) this.css = Math.ceil(w / 12) * 12; for (let n = 0; n < 2; n++) { const j = this.queue.shift(); if (!j) break; const [i, k, l, f] = j; if (i.isConnected) i.src = this.h.icons.face('w' + k, lookOf(l, k.includes('apron')), f, this.css); } } /** width of a thumbnail on this screen */ private css = 84;
}
