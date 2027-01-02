import './style.css';
import { BUSINESSES, bizById } from '../data/businesses';
import { BOUTIQUE, PLOTS } from '../data/city';
import { HOMES, homeById } from '../data/homes';
import { ITEMS } from '../data/items';
import { stationName } from '../data/names';
import { ACHIEVEMENTS, EQUIP_MAX, OWNER, PERKS, TEAM, levelNeed, type UpgradeDef } from '../data/progress';
import { DUTY, isDuty, type BusinessDef, type Role } from '../data/types';
import type { Look } from '../gfx/characters';
import type { Icons } from '../gfx/icons';
import type { Stage } from '../gfx/stage';
import type { Studio } from '../gfx/studio';
import type { Sound } from '../audio';
import type { Hint } from '../guide';
import { fmt, type Game, type Mission, type Notice } from '../sim/game';
import type { CitySim } from '../sim/city';
import type { HomeSim } from '../sim/homesim';
import type { ShopSite } from '../sim/shopsite';
import type { Sim } from '../sim/sim';
import type { Deed } from '../sim/homesim';
import type { Cloud } from '../cloud/sync';
import { Boutique } from './boutique';
import { OFF_HTML, chooseHtml, cloudCard, connectHtml, esc, tryConnect, wireChoose, wireConnect } from './cloud';
import { coin, glyph, star } from './glyphs';
import { MiniMap, placeColor, placeName } from './map';
import type { AppId } from './phonehost';

export interface Host {
  cloud: Cloud;
  game: Game; icons: Icons; sound: Sound; stage: Stage; /** exactly one of the four is alive */ readonly sim: Sim | null; readonly house: HomeSim | null; readonly site: ShopSite | null; readonly city: CitySim | null; readonly studio: Studio | null; playerLook(): Look; staffLook(role: Role, id?: string): Look;
  /** Real travel: inside a business, inside a home, or to a spot of the town (`lot:`, `home:`, `spot:`; '' = where the player is). */ go(id: string): void; goHome(id: string): void; toCity(spot?: string): void; buyHome(id: string): boolean; phone(app?: AppId): void; build(): void; deed(i: number): void; buyBiz(id: string): boolean; hire(id: string): boolean; recruit(id: string, role: Role): boolean; refreshPlayer(): void; focusGoal(): void; applySettings(): void; exportSave(): string; importSave(code: string): boolean; reset(): void; rename(name: string): void; change(): void; save(backup?: boolean): void; canInstall(): boolean; install(): void;
}
type Panel = 'up' | 'mis' | 'set'; type Kind = 'owner' | 'team' | 'perk' | 'equip';
const el = <T extends HTMLElement>(html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as T; };
const TILE: Record<string, string> = { speed: 't-blue', carry: '', income: 't-purple', magnet: 't-pink', offline: 't-blue', tspeed: 't-gold', tcarry: '', market: 't-pink', charm: 't-pink', p_gold: 't-gold', p_vip: 't-purple', p_team: 't-green', p_sleep: 't-blue' };
const mText = (m: Mission) => { const n = fmt(m.need); return { serve: `Atenda ${n} clientes`, sell: `Venda ${n}× ${m.item ? ITEMS[m.item].name.toLowerCase() : ''}`, earn: `Recolha ${n} em dinheiro`, build: m.need > 1 ? `Construa ${n} melhorias` : 'Construa 1 melhoria', upgrade: `Compre ${n} upgrades`, clean: `Limpe ${n} mesas você mesmo`, setup: `Monte ${n} guarda-sóis com cadeiras` }[m.kind]; }, mIcon: Record<string, string> = { serve: 'team', sell: 'food', earn: 'cash', build: 'hammer', upgrade: 'up', clean: 'drop', setup: 'sun' };

/** All menus. Plain DOM: reads the game state and calls its rules, never duplicates them. */
export class UI {
  root = document.getElementById('ui')!; vip = glyph('crown'); cloudIcon = glyph('cloud'); private card = ''; key = glyph('key'); place = placeName; panel: Panel | null = null; private tab: Record<string, string> = { up: 'equip', mis: 'now' }; private q = <T extends HTMLElement = HTMLElement>(s: string) => this.root.querySelector<T>(s)!; private shown = 0; private slow = 0; private sheet: HTMLElement | null = null; private modals: (() => HTMLElement)[] = []; private open = false; private goalId = ''; private hold = 0; private combo = 0; private hintKey = ''; private faceKey = ''; private nearKey = ''; private mini = new MiniMap(); private btq: Boutique | null = null; private deedKey = ''; private handKey = ''; private bag = false;
  constructor(private h: Host) {
    this.root.innerHTML = `<div class="hud"><div class="row"><button class="ava" data-a="tab:up:me" aria-label="Você"><img alt=""><i>1</i></button><div class="pill mo">${coin}<b>0</b></div><div class="pill st">${star}<b>0</b></div><span class="sp"></span><button class="rnd" data-a="open:set" aria-label="Ajustes">${glyph('gear')}<i class="dot"></i></button></div><button class="goal hit" data-a="goal"><span class="ic"></span><span class="tx"><small></small><strong></strong><span class="bar"><i></i><u></u></span></span></button><div class="chips"></div></div>
<div class="toasts"></div><div class="hands" hidden></div><div class="low"><div class="deeds" hidden></div><div class="place" hidden></div><div class="hint" hidden></div></div><nav class="nav"><button class="n0 in" data-a="out">${glyph('door')}Sair<i class="dot"></i></button><button class="n0 off" data-a="phone:mapa">${glyph('map')}Mapa</button><button class="n4 in" data-a="build">${glyph('hammer')}Construir</button><button class="n3" data-a="phone">${glyph('phone')}Celular<i class="dot"></i></button><button class="n1" data-a="open:up">${glyph('up')}Melhorar<i class="dot"></i></button><button class="n2" data-a="open:mis">${glyph('target')}Missões<i class="dot"></i></button></nav>`; this.q('.hud').append(this.mini.el);
    this.root.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (b && !this.held) this.act(b.dataset.a!, b); this.held = false; });
    this.root.addEventListener('pointerdown', e => { this.h.sound.unlock(); this.held = false; const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a^="buy:"]'); if (!b) return; const a = b.dataset.a!, x = e.clientX, y = e.clientY; const stop = () => { clearInterval(this.hold); this.hold = 0; removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); removeEventListener('pointermove', mv); }, mv = (m: PointerEvent) => { if (Math.hypot(m.clientX - x, m.clientY - y) > 12) stop(); }; stop(); let n = 0; this.hold = window.setInterval(() => { if (++n < 4) return; this.held = true; if (!this.buy(a)) stop(); }, 115); addEventListener('pointerup', stop); addEventListener('pointercancel', stop); addEventListener('pointermove', mv); });
    this.root.addEventListener('input', e => { const t = e.target as HTMLInputElement, s = this.g.s.set; if (t.name === 'music' || t.name === 'sfx') { s[t.name] = +t.value; this.h.applySettings(); if (t.name === 'sfx') this.h.sound.sfx('pop'); } if (t.name === 'quality') { s.quality = t.value as 'auto'; this.h.applySettings(); } }); this.shown = this.g.s.money;
  }
  private held = false; get g() { return this.h.game; } get blocked() { return !!this.sheet || this.open; }

  /** Once per frame, before the scene is drawn. */
  pictures() { this.btq?.pump(); }

  /* ───── HUD ───── */
  tick(dt: number) {
    if (this.btq) { if (this.h.studio) this.btq.tick(); else { this.btq.close(); this.btq = null; } } const g = this.g, d = g.s.money - this.shown; if (Math.abs(d) > .5) { this.shown += d * Math.min(1, dt * 11); if (Math.abs(g.s.money - this.shown) < 1) this.shown = g.s.money; this.text('.mo b', fmt(this.shown)); } const s = g.s, { sim, city } = this.h, house = this.h.house, at = sim ? 'shop' : house ? house.visit ? 'visit' : 'home' : city ? 'city' : 'studio'; if (city) this.mini.update(city.player.x, city.player.z, city.player.yaw, id => city.isOpen(id), b => !!city.mine(b)); if (this.root.dataset.at !== at) { this.root.dataset.at = at; this.bag = false; this.goalId = ''; this.slow = 0; } if (at === 'studio' || (this.slow -= dt) > 0) return; this.slow = .2;
    if (Math.abs(d) <= .5) this.text('.mo b', fmt(s.money)); this.text('.st b', fmt(s.stars)); this.text('.ava i', '' + s.level); this.q('.ava').style.setProperty('--k', '' + Math.round(s.xp / levelNeed(s.level) * 100)); const fk = 'ava' + JSON.stringify(s.look); if (this.faceKey !== fk) { this.faceKey = fk; this.q<HTMLImageElement>('.ava img').src = this.h.icons.face(fk, this.h.playerLook()); }
    const p = sim?.pads[0], goal = this.q('.goal'), sale = BUSINESSES.filter(b => g.canOpen(b.id)), ready = sale.filter(b => s.money >= b.open).pop(), nx = ready ?? sale[0], lair = HOMES.filter(h => !g.hasHome(h.id)).sort((x, y) => x.price - y.price)[0], roof = !ready && lair && s.biz.cart.served && (!nx || lair.price < nx.open) ? lair : null; let id = '', ic = '', a = '', b = '', v = 0, u = '';
    if (sim && p) { const have = Math.min(p.need, p.paid + s.money); id = p.u.id; a = 'Próxima obra'; b = p.u.label; v = have / p.need; u = have >= p.need ? 'Dá para construir!' : `${fmt(have)} / ${fmt(p.need)}`; if (id !== this.goalId) ic = p.u.hire ? `<img alt="" src="${this.h.icons.face(sim.def.id + p.u.hire.role, this.h.staffLook(p.u.hire.role))}">` : p.u.add ? `<img alt="" src="${this.h.icons.url(this.h.icons.variant(p.u.add.model))}">` : glyph('hammer'); }
    else if (house && !s.biz.cart.served) { id = 'go:cart'; ic = this.pic('cart'); a = 'Hora de trabalhar'; b = bizById('cart').name; v = 0; u = 'Toque para ir até lá'; }
    else if (roof) { id = 'home:' + roof.id + (s.money >= roof.price ? '!' : ''); ic = glyph('home'); a = s.money >= roof.price ? 'Dá para comprar!' : 'Próximo lar'; b = roof.name; v = s.money / roof.price; u = s.money >= roof.price ? 'Toque para ir até lá' : `${fmt(s.money)} / ${fmt(roof.price)}`; }
    else if (nx) { id = 'lot:' + nx.id + (ready ? '!' : ''); ic = this.pic(nx.id); a = ready ? 'Dá para comprar!' : 'À venda na cidade'; b = nx.name; v = s.money / nx.open; u = ready ? 'Toque para ir até lá' : `${fmt(s.money)} / ${fmt(nx.open)}`; } else { const c = g.branchCost(s.cur); id = 'branch' + s.cur; ic = glyph('city'); a = 'Expanda o império'; b = 'Nova filial'; v = s.money / c; u = `${fmt(Math.min(s.money, c))} / ${fmt(c)}`; }
    if (id !== this.goalId) { this.goalId = id; goal.querySelector('.ic')!.innerHTML = ic; this.text('.goal small', a); this.text('.goal strong', b); } goal.style.setProperty('--v', '' + Math.min(1, v)); this.text('.goal u', u);
    const rush = sim && sim.rush > 0 ? Math.ceil(sim.rush) : 0, hot = sim?.hot ?? '', buy = sim && p && ready && s.tut > 0 ? ready.id : '', tills = city && g.tills >= 1 ? fmt(g.tills) : '', box = this.q('.chips'), key = [+!!rush, hot, buy, +!!tills].join(); if (box.dataset.k !== key) { box.dataset.k = key; box.innerHTML = (rush ? `<div class="chip">${glyph('fire')}<span class="rs"></span></div>` : '') + (hot ? `<div class="chip hot"><img alt="" src="${this.h.icons.url(hot)}">Em alta: +50%</div>` : '') + (buy ? `<button class="chip buy" data-a="out:${buy}">${glyph('key')}Dá para comprar: ${bizById(buy).name}</button>` : '') + (tills ? `<button class="chip till" data-a="phone:gestao">${coin}<span class="tl"></span></button>` : ''); } if (rush) this.text('.rs', `Hora do rush ${rush}s`); if (tills) this.text('.tl', `${tills} nos caixas`);
    this.near(city); const eq = !sim ? 0 : g.equipment().filter(e => e.lv < EQUIP_MAX && g.equipCost(e.model) <= s.money * .6).length; this.dot('.n1', eq); this.dot('.n2', s.missions.filter(m => m.got >= m.need).length); this.hands(sim); this.dot('.n3', g.s.tips.includes('phone') ? BUSINESSES.filter(b => s.biz[b.id].open && !g.hasManager(b.id) && b.id !== 'cart' && g.managerCost(b.id) <= s.money * .5).length : 1); if (this.sheet) this.refresh(this.sheet);
  }
  private pic(id: string) { return `<img alt="" src="${this.src(id)}">`; } private src(id: string) { return id === BOUTIQUE ? this.h.icons.face('ava' + JSON.stringify(this.g.s.look), this.h.playerLook()) : this.h.icons.url(this.g.sellable(id)[0] ?? 'burger'); }
  /** Card of the place the player is standing next to in the city: enter, buy it or hire its manager. */
  private near(city: CitySim | null) {
    if (city?.near?.id.startsWith('home:')) return this.door(city.near.id);
    const id = city?.near?.id ?? '', g = this.g, b = g.s.biz[id], man = !!b && g.hasManager(id);
    const earning = !!b && g.passive(id) >= 1, pending = !!b && b.till >= 1;
    const key = id && [id, b?.open, man, earning, pending].join(), box = this.q('.place');
    if (key !== this.nearKey) {
      this.nearKey = key; box.hidden = !key;
      if (!key) { box.dataset.id = ''; return; }
      box.dataset.id = id; box.dataset.kind = 'biz';
      const d = b && bizById(id), sale = d && !b.open;
      const status = sale ? 'À venda' : man ? earning ? `<span data-min="${id}"></span>/min na conta` : 'Com gerente' : pending ? `${coin}<b data-till="${id}"></b> no caixa` : earning ? `<span data-min="${id}"></span>/min` : '';
      const action = sale
        ? `<button class="btn" data-a="openbiz:${id}" data-cost="${d.open}" data-cur="coin"><span class="two"><small>Comprar</small><span>${coin}${fmt(d.open)}</span></span></button>`
        : `<button class="btn blue" data-a="go:${id}">Entrar</button>`;
      const cost = b?.open && !man ? g.managerCost(id) : 0;
      const hire = b?.open && !man ? `<button class="btn gold" data-a="hire:${id}" data-cost="${cost}" data-cur="coin" title="Contratar gerente" aria-label="Contratar gerente por ${fmt(cost)}"><span class="two">${glyph('case')}<small>${fmt(cost)}</small></span></button>` : '';
      box.style.setProperty('--a', placeColor(id));
      box.innerHTML = `<span class="place-label"><strong>${placeName(id)}</strong>${status ? `<small>${status}</small>` : ''}</span>${action}${hire}`;
    }
    if (key) this.refresh(box);
  }
  /** Card of a building of homes: every home behind this door. */
  private door(at: string) {
    const g = this.g, s = g.s, l = PLOTS.find(p => p.id === at)!, key = at + l.homes.map(h => s.homes[h] ? s.home === h ? 'm' : s.homes[h].let ? 'l' : 'o' : '-').join(''), box = this.q('.place'); if (key !== this.nearKey) {
      this.nearKey = key; box.hidden = false; box.dataset.id = at; box.dataset.kind = 'home'; box.style.setProperty('--a', placeColor(at));
      box.innerHTML = `<div class="flats">${l.homes.map(id => { const h = homeById(id), v = s.homes[id]; return `<div class="flat"><span class="tile ${v ? 't-purple' : 't-gray'}">${glyph('home')}</span><span class="tx"><strong>${h.name}</strong><small>${v ? s.home === id ? `<b class="here">${glyph('check')}Você mora aqui</b>` : v.let ? 'Alugado para outra família' : 'É seu' : `${h.kind} · ${h.tags.join(' · ')}`}</small></span>${v ? v.let ? `<button class="btn blue" data-a="phone:imoveis">Ver</button>` : `<button class="btn" data-a="gohome:${id}">${glyph('go')}Entrar</button>` : `<button class="btn blue sq" data-a="gohome:${id}" aria-label="Visitar ${h.name}">${glyph('eye')}</button><button class="btn" data-a="buyhome:${id}" data-cost="${h.price}" data-cur="coin">${coin}${fmt(h.price)}</button>`}</div>`; }).join('')}</div>`;
    } this.refresh(box);
  }
  /** What can be done right here: at most two big buttons over the menu. */
  deeds(L: Deed[]) { const key = L.map(d => d.k + d.label).join('|'); if (key === this.deedKey) return; this.deedKey = key; const box = this.q('.deeds'); box.hidden = !key; box.innerHTML = L.map((d, i) => `<button data-a="deed:${i}" class="${d.use === 'up' ? 'up' : ''}">${glyph(d.icon)}<span>${d.label}</span></button>`).join(''); }
  /** What the player carries in a shop, and the way to get rid of it. */
  private hands(sim: Sim | null) {
    const c = sim?.player.carry ?? [], box = this.q('.hands'), kinds = [...new Set(c)]; if (!c.length) this.bag = false; const key = c.length ? kinds.map(i => i + c.filter(x => x === i).length + +sim!.wanted(i)).join() + sim!.player.cap + this.bag : ''; if (key === this.handKey) return; this.handKey = key; box.hidden = !key; if (!key) { box.innerHTML = ''; return; }
    const pic = (i: string) => `<img alt="" src="${this.h.icons.url(i)}">`; box.innerHTML = (this.bag ? `<div class="bagbox"><header><b>Nas suas mãos</b><button class="x" data-a="bag" aria-label="Fechar">${glyph('close')}</button></header>${kinds.map(i => { const n = c.filter(x => x === i).length; return `<div class="hrow">${pic(i)}<span class="tx"><strong>${ITEMS[i].name} ×${n}</strong><small>${sim!.wanted(i) ? 'Ainda serve na loja' : 'Não falta em lugar nenhum'}</small></span><button class="btn red sq" data-a="bin:${i}:1" aria-label="Jogar 1 ${ITEMS[i].name} no lixo">${glyph('trash')}1</button>${n > 1 ? `<button class="btn red sq" data-a="bin:${i}:99" aria-label="Jogar tudo no lixo">${glyph('trash')}Tudo</button>` : ''}</div>`; }).join('')}<button class="btn blue wide" data-a="back">${glyph('undo')}Devolver o que couber</button></div>` : '') + `<button class="bagb ${c.length >= sim!.player.cap ? 'full' : ''}" data-a="bag" aria-label="Ver o que você carrega">${kinds.slice(0, 2).map(pic).join('')}<b>${c.length}/${sim!.player.cap}</b></button>`;
  }
  private trash(item: string, quantity: number) {
    const sim = this.h.sim;
    if (!sim) return;
    const count = Math.min(quantity, sim.player.carry.filter(id => id === item).length);
    if (!count) return;
    const discard = () => {
      if (this.h.sim !== sim) return;
      const removed = sim.discard(item, count);
      this.h.sound.sfx(removed ? 'drop' : 'no');
      this.hands(sim);
    };
    if (count === 1 || !sim.wanted(item)) return discard();
    this.modal(done => {
      const box = this.dialog(`<h2>Descartar ${count} unidades?</h2><p>${ITEMS[item].name} ainda pode ser usado na loja.</p><button class="btn blue wide">Continuar com os produtos</button><button class="btn red wide">Descartar</button>`);
      const [keep, remove] = box.querySelectorAll<HTMLButtonElement>('.btn');
      keep.onclick = done;
      remove.onclick = () => { discard(); done(); };
      return box;
    });
  }
  private text(sel: string, t: string) { const e = this.root.querySelector(sel); if (e && e.textContent !== t) e.textContent = t; }
  private dot(sel: string, n: number) { const e = this.q(sel + ' .dot'); e.classList.toggle('on', n > 0); if (n) e.textContent = '' + n; }
  bump() { const e = this.q('.mo'); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  hint(h: Hint | null, text?: string) { const key = text ?? h?.key ?? ''; if (key === this.hintKey) return; this.hintKey = key; const e = this.q('.hint'); e.hidden = !key; if (key) { e.innerHTML = `${h?.item ? `<img alt="" src="${this.h.icons.url(h.item)}">` : glyph('spark')}<span>${text ?? h!.text}</span>`; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; } }
  hand(on: boolean) { const e = this.root.querySelector('.hand'); if (on && !e) this.root.append(el(`<div class="hand"><svg viewBox="0 0 24 24"><path d="M9.2 2.5a1.8 1.8 0 0 1 3.6 0V10l5.4 1.2a3 3 0 0 1 2.3 3.4l-.8 4.6a4 4 0 0 1-4 3.3h-4a4 4 0 0 1-3.1-1.5L4 15.5a1.7 1.7 0 0 1 2.4-2.4l2.8 2z" fill="#fff" stroke="#4a2a3c" stroke-width="1.3" stroke-linejoin="round"/></svg></div>`)); else if (!on) e?.remove(); }
  toast(icon: string, title: string, sub = '', tile = 't-gold') { const box = this.q('.toasts'); while (box.children.length > 2) box.firstElementChild!.remove(); const e = el(`<div class="toast"><span class="tile sm ${tile}">${icon}</span><span>${title}${sub ? `<small>${sub}</small>` : ''}</span></div>`); e.addEventListener('animationend', x => x.target === e && e.remove()); box.append(e); }
  /** Coins (or stars) fly from a button to the wallet. */
  shower(from: HTMLElement, kind: 'coin' | 'star' = 'coin', n = 9) { const a = from.getBoundingClientRect(), b = this.q(kind === 'coin' ? '.mo .coin' : '.st .coin').getBoundingClientRect(); for (let i = 0; i < n; i++) { const e = el(`<div class="fly">${kind === 'coin' ? coin : star}</div>`), x = a.left + a.width / 2 - 13, y = a.top + a.height / 2 - 13, k = Math.random() * 7, r = 30 + Math.random() * 50; this.root.append(e); e.animate([{ transform: `translate(${x}px,${y}px) scale(.3)` }, { transform: `translate(${x + Math.cos(k) * r}px,${y + Math.sin(k) * r}px) scale(1.1)`, offset: .35, easing: 'ease-in' }, { transform: `translate(${b.left}px,${b.top}px) scale(.8)` }], { duration: 620 + i * 35, easing: 'ease-out' }).onfinish = () => { e.remove(); if (i % 3 === 0) this.bump(); }; } }

  /* ───── actions ───── */
  private act(a: string, b: HTMLElement) {
    const [k, x, y] = a.split(':'), s = this.h.sound, g = this.g; switch (k) {
      case 'open': this.openPanel(x as Panel); break; case 'close': this.close(); break; case 'tab': this.tab[x] = y; if (this.panel === x) { s.sfx('click'); this.render(); } else this.openPanel(x as Panel); break; case 'goal': s.sfx('click'); if (this.goalId.startsWith('go:')) this.h.go(this.goalId.slice(3)); else if (/^(lot|home):/.test(this.goalId)) this.h.toCity(this.goalId.replace('!', '')); else if (this.goalId.startsWith('branch')) this.h.phone('negocios'); else this.h.focusGoal(); break; case 'buy': this.combo = 0; this.buy(a); break;
      case 'claim': { const m = g.claim(+x); if (m) { s.sfx('star'); this.shower(b, 'star', 5); this.render(); this.h.save(); } break; } case 'hire': if (this.h.hire(x)) { s.sfx('win'); this.toast(glyph('case'), 'Gerente contratado!', `${bizById(x).name}: o dinheiro agora cai direto na conta`, 't-green'); this.bump(); this.render(); } else s.sfx('no'); break;
      case 'openbiz': if (this.h.buyBiz(x)) { s.sfx('win'); this.toast(this.key, 'É seu!', `${bizById(x).name} já está de portas abertas`, 't-green'); this.slow = 0; } else { s.sfx('no'); this.toast(coin, 'Ainda não dá', `Faltam ${fmt(bizById(x).open - g.s.money)}`); } break; case 'out': this.close(true); this.h.toCity(x && 'lot:' + x); break; case 'phone': this.close(true); this.h.phone(x as AppId); break; case 'build': this.close(true); this.h.build(); break; case 'deed': this.h.deed(+x); break; case 'gohome': this.h.goHome(x); break;
      case 'buyhome': { const h = homeById(x); if (this.h.buyHome(x)) { s.sfx('win'); this.toast(this.key, 'A chave é sua!', `${h.name} agora é seu. Entre e arrume do seu jeito`, 't-purple'); this.slow = 0; } else { s.sfx('no'); this.toast(coin, 'Ainda não dá', `Faltam ${fmt(h.price - g.s.money)}`); } break; }
      case 'bag': this.bag = !this.bag; s.sfx(this.bag ? 'open' : 'close'); this.hands(this.h.sim); break; case 'bin': this.trash(x, +y); break; case 'back': { const n = this.h.sim?.giveBack() ?? 0; s.sfx(n ? 'pop' : 'no'); this.toast(glyph(n ? 'undo' : 'box'), n ? `${n} ${n > 1 ? 'itens devolvidos' : 'item devolvido'}` : 'Não há espaço para devolver', n ? '' : 'Jogue no lixo o que não precisa'); this.hands(this.h.sim); break; }
      case 'staff': this.staff(x); break; case 'duty': if (this.h.sim?.duty(x, y as Role)) { s.sfx('click'); this.render(); } else s.sfx('no'); break; case 'go': this.close(); this.h.go(x); break; case 'travel': this.close(); this.h.toCity(a.slice(7)); break; case 'branch': if (g.branch(x)) { s.sfx('win'); this.toast(glyph('city'), 'Filial inaugurada!', `${bizById(x).name} agora tem ${g.s.biz[x].branches}`, 't-blue'); this.render(); } else s.sfx('no'); break;
      case 'haptic': g.s.set.haptic = !g.s.set.haptic; b.classList.toggle('on', g.s.set.haptic); s.sfx('click'); break; case 'install': this.h.install(); break; case 'backup': this.backup(); break; case 'cloud': this.cloudAct(x); break; case 'reset': this.confirmReset(); break; case 'rename': s.sfx('click'); this.rename(); break; case 'change': s.sfx('click'); b.textContent = 'Salvando…'; this.h.change(); break;
    }
  }
  private buy(a: string): boolean {
    const [, kind, id] = a.split(':'), g = this.g, ok = kind === 'equip' ? g.buyEquip(id) : g.buy(kind as 'owner', id); this.h.sound.sfx(ok ? 'buy' : 'no', this.combo); if (ok) { this.combo++; if (g.s.set.haptic) navigator.vibrate?.(8); const list = this.sheet?.querySelector('.list'), top = list?.scrollTop ?? 0; this.render(); const l = this.sheet?.querySelector('.list'); if (l) l.scrollTop = top; this.sheet?.querySelector(`[data-c="${id}"]`)?.classList.add('hit-it'); } return ok;
  }

  /* ───── sheets ───── */
  openPanel(p: Panel) { if (this.open) return; this.close(true); this.panel = p; this.h.sound.sfx('open'); const veil = el(`<div class="veil" data-a="close"></div>`); this.sheet = el(`<section class="sheet" role="dialog"></section>`); this.root.append(veil, this.sheet); this.sheet.addEventListener('click', () => 0); this.render(); }
  close(quiet = false) { if (!this.sheet) return; if (!quiet) this.h.sound.sfx('close'); this.root.querySelector('.veil')?.remove(); this.sheet.remove(); this.sheet = null; this.panel = null; }
  private head(title: string, tabs: [string, string, boolean?][] = []) { const p = this.panel!; return `<header><h2>${title}</h2><span class="wal">${coin}<b class="wm"></b></span>${p === 'up' ? `<span class="wal">${star}<b class="ws"></b></span>` : ''}<button class="x" data-a="close" aria-label="Fechar">${glyph('close')}</button></header>` + (tabs.length ? `<div class="tabs" role="tablist">${tabs.map(([id, n, d]) => `<button role="tab" class="${this.tab[p] === id ? 'on' : ''}" data-a="tab:${p}:${id}">${n}${d ? '<i class="dot on"></i>' : ''}</button>`).join('')}</div>` : ''); }
  private btn(a: string, cost: number, cur: 'coin' | 'star' = 'coin') { return `<button class="btn ${cur === 'star' ? 'gold' : ''}" data-a="${a}" data-cost="${cost}" data-cur="${cur}">${cur === 'coin' ? coin : star}${fmt(cost)}</button>`; }
  /** Only the affordability of visible buttons changes between renders. */
  private refresh(box: HTMLElement) { const s = this.g.s; box.querySelectorAll<HTMLElement>('[data-cost]').forEach(b => b.classList.toggle('off', (b.dataset.cur === 'star' ? s.stars : s.money) + 1e-6 < +b.dataset.cost!)); const a = box.querySelector('.wm'), b = box.querySelector('.ws'); if (a) a.textContent = fmt(s.money); if (b) b.textContent = fmt(s.stars); box.querySelectorAll<HTMLElement>('[data-till]').forEach(e => { e.textContent = fmt(this.g.s.biz[e.dataset.till!].till); }); box.querySelectorAll<HTMLElement>('[data-min]').forEach(e => { e.textContent = fmt(this.g.passive(e.dataset.min!)); }); }
  private render() { const p = this.panel; if (!p || !this.sheet) return; this.sheet.innerHTML = { up: () => this.pUp(), mis: () => this.pMis(), set: () => this.pSet() }[p](); this.refresh(this.sheet); }
  private pips(lv: number, max: number) { const n = Math.min(10, max), f = lv >= max ? n : Math.floor(lv / max * n), c = max === EQUIP_MAX ? (i: number) => i >= 9 ? 'o' : i >= 6 ? 's' : 'f' : () => 'f'; return `<span class="pips">${Array.from({ length: n }, (_, i) => `<i class="${i < f ? c(i) : ''}"></i>`).join('')}</span>`; }
  private upg(u: UpgradeDef, kind: Kind, lv: number) { const full = lv >= u.max; return `<div class="card" data-c="${u.id}"><span class="tile ${TILE[u.id] ?? ''}">${glyph(u.icon)}</span><span class="tx"><strong>${u.name}</strong><small>${u.desc}</small><small class="fx">${u.fx(lv)}${full ? '' : ` → ${u.fx(lv + 1)}`}</small></span>${full ? '<span class="max">Máximo</span>' : this.btn(`buy:${kind}:${u.id}`, this.g.ucost(u, kind as 'owner'), kind === 'perk' ? 'star' : 'coin')}</div>`; }
  private pUp() {
    const g = this.g, sim = this.h.sim; if (!sim && /equip|team/.test(this.tab.up)) this.tab.up = 'me'; const t = this.tab.up, hd = this.head('Melhorar', [...(sim ? [['equip', 'Máquinas'], ['team', 'Equipe']] as [string, string][] : []), ['me', 'Você'], ['style', 'Estrelas']]); let L = '';
    if (sim && t === 'equip') L = g.equipment().map(e => { const prod = e.item && sim.stations.some(s => s.def.model === e.model && s.make), full = e.lv >= EQUIP_MAX; return `<div class="card" data-c="${e.model}"><span class="tile pic"><img alt="" src="${this.h.icons.url(this.h.icons.variant(e.model))}"></span><span class="tx"><strong>${stationName(e.model)} <span style="color:var(--gold2)">Nv ${e.lv}</span></strong><small class="fx">${prod ? '+16% velocidade, +10% preço, +1 espaço' : '+2 de espaço por produto'}</small>${this.pips(e.lv, EQUIP_MAX)}</span>${full ? '<span class="max">Máximo</span>' : this.btn('buy:equip:' + e.model, g.equipCost(e.model))}</div>`; }).join('') + `<p class="note">Vale para todos os equipamentos do mesmo tipo em ${g.def.name}. Segure o botão para comprar vários.</p>`;
    if (sim && t === 'team') L = this.crew(sim) + `<div class="sec">${glyph('up')}Treinar equipe</div>` + TEAM.map(u => this.upg(u, 'team', g.team(u.id))).join('');
    if (t === 'me') L = `<div class="card"><span class="tile pic">${this.pic(BOUTIQUE)}</span><span class="tx"><strong>${placeName(BOUTIQUE)}</strong><small>Mude o corpo, o cabelo, as roupas e os acessórios</small></span><button class="btn blue" data-a="go:${BOUTIQUE}">${glyph('go')}Ir</button></div>` + OWNER.map(u => this.upg(u, 'owner', g.own(u.id))).join('') + `<p class="note">${sim ? 'Estas melhorias valem em todos os negócios.' : 'Estas melhorias valem em todos os negócios. Máquinas e equipe são melhoradas dentro de cada um.'}</p>`;
    if (t === 'style') L = PERKS.map(u => this.upg(u, 'perk', g.perk(u.id))).join('') + '<p class="note">Ganhe estrelas com missões, conquistas, níveis e clientes VIP.</p>';
    return hd + `<div class="list">${L}</div>`;
  }
  private crew(sim: Sim) {
    const g = this.g, id = sim.def.id, names = sim.def.roles;
    const roles = Object.keys(names) as Role[], free = roles.filter(isDuty);
    const roster = g.teamRoster(id), floor = sim.agents.filter(a => a.kind === 'staff');
    const face = (r: Role) => `<span class="tile pic"><img alt="" src="${this.h.icons.face(id + r, this.h.staffLook(r))}"></span>`;
    const hires = roles.map(r => {
      const total = roster.filter(a => a.role === r).length;
      const reserve = total - floor.filter(a => a.role === r).length;
      const cost = g.recruitCost(id, r);
      return `<div class="card">${face(r)}<span class="tx"><strong>${names[r]}</strong><small>${fmt(total)} na equipe${reserve ? ` · ${fmt(reserve)} na reserva` : ''}</small></span><button class="btn" data-a="staff:${r}" data-cost="${cost}" data-cur="coin" aria-label="Contratar: ${names[r]}, ${fmt(cost)}">${coin}${fmt(cost)}</button></div>`;
    }).join('');
    const loose = free.length < 2 ? '' : floor.filter(a => a.role && isDuty(a.role)).map(a => `<div class="card crew">${face(a.role!)}<span class="tx"><strong>${names[a.role!]}</strong><span class="jobs" role="group" aria-label="Função">${free.map(r => `<button class="${a.role === r ? 'on' : ''}" data-a="duty:${a.key}:${r}">${DUTY[r]}</button>`).join('')}</span></span></div>`).join('');
    return `<div class="sec">${glyph('team')}Contratar <small>${fmt(roster.length)} na equipe</small></div>${hires}<p class="note">Sem limite de contratações. Quem está de reserva entra quando há espaço e trabalho para a função.</p>${loose ? `<div class="sec">${glyph('user')}Distribuir funções</div>${loose}` : ''}`;
  }
  private staff(role: string) {
    const id = this.h.sim?.def.id, r = role as Role;
    if (!id) return;
    const s = this.h.sound;
    if (!this.h.recruit(id, r)) { s.sfx('no'); return; }
    s.sfx('win');
    this.toast(glyph('team'), 'Contratação feita!', this.g.def.roles[r] ?? '', 't-green');
    const top = this.sheet?.querySelector('.list')?.scrollTop ?? 0;
    this.render();
    this.sheet?.querySelector('.list')?.scrollTo(0, top);
  }
  private pMis() {
    const s = this.g.s, hd = this.head('Missões', [['now', 'Agora', s.missions.some(m => m.got >= m.need)], ['ach', 'Conquistas']]); if (this.tab.mis === 'ach') return hd + `<div class="list">${ACHIEVEMENTS.map(a => { const t = s.ach[a.id] ?? 0, full = t >= a.tiers.length, goal = a.tiers[Math.min(t, a.tiers.length - 1)], v = s.stats[a.stat] ?? 0; return `<div class="card"><span class="tile ${full ? 't-gold' : t ? '' : 't-gray'}">${glyph(a.icon)}</span><span class="tx"><strong>${a.name}</strong><small>${a.text.replace('{n}', fmt(goal))}</small><span class="bar gold" style="--v:${Math.min(1, v / goal)}"><i></i><u>${full ? 'Completa' : `${fmt(v)} / ${fmt(goal)}`}</u></span></span><span class="max" style="min-width:52px">${t}/${a.tiers.length}<br>${full ? '' : `${star}${t + 1}`}</span></div>`; }).join('')}</div>`;
    return hd + `<div class="list">${s.missions.map((m, i) => { const ok = m.got >= m.need; return `<div class="card"><span class="tile ${m.item ? 'pic' : ok ? 't-green' : ''}">${m.item ? `<img alt="" src="${this.h.icons.url(m.item)}">` : glyph(mIcon[m.kind])}</span><span class="tx"><strong>${mText(m)}</strong><small>Vale ${star} ${m.stars}</small><span class="bar" style="--v:${m.got / m.need}"><i></i><u>${fmt(m.got)} / ${fmt(m.need)}</u></span></span>${ok ? `<button class="btn gold" data-a="claim:${i}">Pegar</button>` : ''}</div>`; }).join('')}<p class="note">Cada missão concluída dá lugar a outra. Não há prazo. Dinheiro só vem dos seus negócios.</p></div>`;
  }
  private pSet() {
    const t = this.g.s.set; return this.head('Ajustes') + `<div class="list"><section class="player"><div class="who"><img class="face" alt="" src="${this.h.icons.face('me' + JSON.stringify(this.g.s.look), this.h.playerLook())}"><span class="tx"><strong>${esc(this.g.s.name || 'Jogador')}</strong><small>Nível ${this.g.s.level}</small></span></div><div class="acts"><button class="btn off2" data-a="rename">Renomear</button><button class="btn blue" data-a="change">Trocar jogador</button></div></section>${this.card = cloudCard(this.h.cloud)}<label class="set"><span class="tile sm t-purple">${glyph('music')}</span>Música<input type="range" name="music" min="0" max="1" step=".05" value="${t.music}" aria-label="Volume da música"></label><label class="set"><span class="tile sm t-blue">${glyph('sound')}</span>Efeitos<input type="range" name="sfx" min="0" max="1" step=".05" value="${t.sfx}" aria-label="Volume dos efeitos"></label><div class="set"><span class="tile sm t-green">${glyph('phone')}</span><span>Vibração</span><button class="sw ${t.haptic ? 'on' : ''}" data-a="haptic" aria-label="Vibração"></button></div><label class="set"><span class="tile sm t-gold">${glyph('eye')}</span><span>Gráficos</span><select name="quality" aria-label="Qualidade gráfica">${[['auto', 'Automático'], ['high', 'Bonito'], ['low', 'Leve']].map(([v, n]) => `<option value="${v}" ${t.quality === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${this.h.canInstall() ? `<button class="btn blue wide" data-a="install">${glyph('down')}Instalar no aparelho</button>` : ''}<button class="btn wide" data-a="backup">${glyph('save')}Cópia do progresso</button><p class="note">O jogo sempre salva neste navegador. Sem o GitHub, use a cópia para levar a outro aparelho ou guardar antes de limpar os dados.</p><p class="note"><b>Bora Abrir!</b> Do balcão ao império. Modelos 3D CC0 de Kay Lousberg (KayKit) e Isa Lousberg (Tiny Treats), com peças próprias. Música e sons gerados pelo jogo. Sem anúncios, sem compras.</p><button class="btn red" data-a="reset" style="align-self:center">Recomeçar do zero</button></div>`;
  }

  /* ───── modals: one at a time, in order ───── */
  private modal(make: (done: () => void) => HTMLElement) { this.modals.push(() => { const done = () => { e.remove(); this.open = false; this.h.sound.sfx('close'); this.pump(); }, e = make(done); return e; }); this.pump(); }
  private pump() { if (this.open) return; const f = this.modals.shift(); if (!f) return; this.open = true; this.close(true); this.root.append(f()); }
  private dialog(html: string, rays = false, style = '') { return el(`<div class="modal" role="dialog">${rays ? '<div class="rays"></div>' : ''}<div class="box" style="${style}">${html}</div></div>`); }
  /** Opens the menu of the clothing shop over the fitting room. */
  boutique() { this.close(true); this.btq?.close(); this.btq = new Boutique(this.h, (i, t, s, c) => this.toast(i, t, s, c), () => this.h.toCity('lot:' + BOUTIQUE)); this.root.append(this.btq.el); this.btq.layout(); } layout() { this.btq?.layout(); }
  offline(r: { mins: number; cash: number; held: number }) { if (r.cash < 1 && r.held < 1) return; this.modal(done => { const h = Math.floor(r.mins / 60), m = Math.floor(r.mins % 60), paid = r.cash >= 1, id = BUSINESSES.find(b => this.g.hasManager(b.id))?.id ?? this.g.s.cur, e = this.dialog(`<img class="hero" alt="" src="${paid ? this.h.icons.face(id + 'manager', this.h.staffLook('manager', id), true, 132) : this.h.icons.face('hero' + JSON.stringify(this.g.s.look), this.h.playerLook(), true, 132)}"><h2>${paid ? 'Seus gerentes trabalharam!' : 'Seus negócios renderam!'}</h2><p>Você ficou fora por ${h ? h + ' h ' : ''}${m} min. ${paid ? 'O dinheiro já está na conta.' : 'O dinheiro espera por você nos caixas.'}</p><div class="big">${coin}${fmt(paid ? r.cash : r.held)}</div>${paid && r.held >= 1 ? `<p>E mais ${coin} ${fmt(r.held)} nos caixas sem gerente.</p>` : ''}<button class="btn wide">${paid ? 'Ótimo!' : 'Vou buscar'}</button>`, true); e.querySelector<HTMLElement>('.btn')!.onclick = ev => { if (paid) { this.h.sound.sfx('cash', 6); this.shower(ev.currentTarget as HTMLElement, 'coin', 14); } done(); }; return e; }); }
  /** Shows how the products of a shop are made; drawn from its data. */
  intro(d: BusinessDef) { this.modal(done => {
    const seen = new Set<string>(), rows: string[] = []; for (const s of [...d.start, ...d.unlocks.flatMap(u => u.add ? [u.add] : [])]) { const m = s.make; if (!m?.out || seen.has(m.out)) continue; seen.add(m.out); const pic = (id: string) => `<img alt="${ITEMS[id].name}" src="${this.h.icons.url(id)}">`; if (rows.length < 5 && (m.in || ITEMS[m.out].raw)) rows.push(`<div>${m.in ? Object.keys(m.in).map(pic).join('') + glyph('go') : ''}<img class="m" alt="" src="${this.h.icons.url(this.h.icons.variant(s.model))}">${glyph('go')}${pic(m.out)}</div>`); }
    if (!rows.length) rows.push(`<div>${[...seen].slice(0, 5).map(i => `<img alt="" src="${this.h.icons.url(i)}">`).join('')}</div>`); const e = this.dialog(`<div class="sign"><small>Novo negócio · ${d.kind}</small><h2>${d.name}</h2><small>${d.tagline}</small></div><p>${d.challenge}.</p><div class="chain">${rows.join('')}</div><button class="btn wide">Bora abrir!</button>`, false, `--a:${d.theme.accent};--b:${d.theme.accent2}`); e.querySelector<HTMLElement>('.btn')!.onclick = () => { this.h.sound.sfx('built'); done(); }; return e; }); }
  private complete(d: BusinessDef) { this.modal(done => { const e = this.dialog(`<span class="tile t-gold" style="width:112px;height:112px;border-radius:38px;font-size:64px;margin:0 auto 10px">${glyph('trophy')}</span><h2>${d.name} está completo!</h2><p>Agora você pode abrir filiais dele. E ainda há uma cidade inteira para conquistar.</p><div class="big">${star}+10</div><button class="btn wide">Ver meus negócios</button>`, true); e.querySelector<HTMLElement>('.btn')!.onclick = () => { done(); this.h.phone('gestao'); }; return e; }); }
  private backup() { this.modal(done => { const e = this.dialog(`<h2>Cópia do progresso</h2><p>Guarde este código. Para restaurar, cole um código aqui e toque em Restaurar.</p><textarea spellcheck="false" aria-label="Código do progresso"></textarea><button class="btn wide" data-k="c">Copiar código</button><button class="btn blue wide" data-k="r">Restaurar</button><button class="btn off wide" data-k="x">Fechar</button>`), t = e.querySelector('textarea')!; t.value = this.h.exportSave(); const on = (k: string, f: () => void) => { e.querySelector<HTMLElement>(`[data-k=${k}]`)!.onclick = f; }; on('x', done); on('c', async () => { try { await navigator.clipboard.writeText(t.value); this.toast(glyph('check'), 'Código copiado', '', 't-green'); } catch { t.select(); this.toast(glyph('save'), 'Selecione e copie o texto'); } }); on('r', () => { if (!this.h.importSave(t.value)) { this.h.sound.sfx('no'); this.toast(glyph('close'), 'Código inválido', 'Nada foi alterado', 't-pink'); } }); return e; }); }
  /* ───── progress on GitHub ───── */
  /** The card and the warning on the gear follow the state of the sync. */
  cloud() { const c = this.h.cloud, d = this.q('.hud .rnd .dot'); d.classList.toggle('on', c.state === 'split' || c.expired); d.textContent = '!'; const e = this.panel === 'set' ? this.sheet?.querySelector('.cloud') : null, html = e ? cloudCard(c) : ''; if (e && html !== this.card) { this.card = html; e.replaceWith(el(html)); } }
  private cloudAct(k: string) {
    const c = this.h.cloud, s = this.h.sound; s.sfx('click'); if (k === 'connect') this.connect(); if (k === 'choose') this.chooseSave(); if (k === 'off') this.modal(done => { const e = this.dialog(OFF_HTML), [a, b] = e.querySelectorAll<HTMLElement>('.btn'), end = () => { done(); this.openPanel('set'); }; a.onclick = end; b.onclick = () => { c.disconnect(); end(); }; return e; });
    if (k === 'sync' && c.state !== 'busy') { this.h.save(true); void c.sync().then(v => { if (v === 'keep') { s.sfx('star'); this.toast(this.cloudIcon, 'Tudo salvo no GitHub', '', 't-green'); } if (v === 'error') { s.sfx('no'); this.toast(this.cloudIcon, 'Não deu para sincronizar', c.message, 't-pink'); } }); }
  }
  private connect() { this.modal(done => { const c = this.h.cloud, e = this.dialog(connectHtml(c)); e.querySelector<HTMLElement>('[data-k=x]')!.onclick = () => { done(); this.openPanel('set'); }; wireConnect(e, async (token, repo) => { this.h.save(true); const m = await tryConnect(c, token, repo); if (m) this.h.sound.sfx('no'); else if (e.isConnected) { done(); this.h.sound.sfx('win'); if (c.state !== 'split') this.openPanel('set'); this.toast(this.cloudIcon, 'Conectado ao GitHub!', 'Seus jogadores já estão salvos lá', 't-green'); } return m; }); return e; }); }
  /** Two devices went different ways: nobody but the player can tell which one matters. */
  chooseSave() { this.modal(done => { const c = this.h.cloud, two = c.splits.get(c.active); if (!two) { const e = this.dialog(''); queueMicrotask(done); return e; } const e = this.dialog(chooseHtml(two)); e.querySelector<HTMLElement>('[data-k=x]')!.onclick = done; wireChoose(e, side => { this.h.save(true); void c.choose(c.active, side).then(v => { if (v === 'keep') { this.h.sound.sfx('star'); this.toast(this.cloudIcon, 'Tudo salvo no GitHub', '', 't-green'); } }); done(); }); return e; }); }
  private rename() { this.modal(done => { const e = this.dialog(`<h2>Nome do jogador</h2><form><input type="text" maxlength="16" value="${esc(this.g.s.name)}" aria-label="Nome do jogador" autocomplete="off" spellcheck="false"><button class="btn wide" type="submit">Salvar</button></form><button class="btn off wide">Cancelar</button>`), f = e.querySelector('form')!, t = e.querySelector('input')!, end = () => { done(); this.openPanel('set'); }; f.onsubmit = v => { v.preventDefault(); this.h.rename(t.value); end(); }; e.querySelector<HTMLElement>('.off')!.onclick = end; return e; }); }
  private confirmReset() { this.modal(done => { const e = this.dialog(`<h2>Recomeçar do zero?</h2><p>Todos os negócios, o dinheiro e as estrelas serão perdidos. ${this.h.cloud.on ? 'A cópia no GitHub também volta ao começo; as versões antigas ficam no histórico do repositório.' : 'Não dá para desfazer.'}</p><button class="btn wide">Continuar jogando</button><button class="btn red wide">Recomeçar</button>`), [a, b] = e.querySelectorAll<HTMLElement>('.btn'); a.onclick = done; b.onclick = () => this.h.reset(); return e; }); }
  notice(n: Notice) {
    const s = this.h.sound; if (n.t === 'level') { s.sfx('win'); this.toast(glyph('up'), `Nível ${n.level}!`, `+${n.stars} ${n.stars > 1 ? 'estrelas' : 'estrela'}`, 't-green'); } else if (n.t === 'ach') { s.sfx('star'); this.toast(glyph(n.icon), n.name, `Conquista: +${n.stars} ${n.stars > 1 ? 'estrelas' : 'estrela'}`); } else if (n.t === 'mission') { s.sfx('star'); this.toast(glyph('target'), 'Missão cumprida!', mText(n.m)); } else this.complete(n.biz);
  }
  /** Covers the screen while another place is loaded. */
  async wipe(card: { name: string; color: string; img: string }, work: () => void) { const e = el(`<div class="wipe" style="--a:${card.color}"><div><img alt="" src="${card.img}">${card.name}</div></div>`); this.root.append(e); this.close(true); void e.offsetWidth; e.classList.add('on'); await new Promise(r => setTimeout(r, 520)); work(); this.slow = 0; this.tick(.016); await new Promise(r => setTimeout(r, 420)); e.classList.remove('on'); setTimeout(() => e.remove(), 460); this.goalId = ''; }
}
