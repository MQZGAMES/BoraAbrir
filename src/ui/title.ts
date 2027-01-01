import type { Sound } from '../audio';
import type { Cloud } from '../cloud/sync';
import { cardOf } from '../cloud/sync';
import { newLook, setSex, type Sex } from '../data/wardrobe';
import { lookOf } from '../gfx/characters';
import type { Icons } from '../gfx/icons';
import { NAME_MAX, cleanName, fmt, newId, newSave, type Save } from '../sim/game';
import { store } from '../store';
import { OFF_HTML, ago, chooseHtml, cloudCard, connectHtml, esc, tryConnect, wireChoose, wireConnect } from './cloud';
import { coin, glyph, star } from './glyphs';

const wait = (ms: number) => new Promise(r => setTimeout(r, ms)), make = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };

/** First screen: everybody who plays here or in the connected repository. */
export class Title {
  el = make(`<div id="title"><div class="rays"></div><main><div class="brand"><img src="./logo.webp" alt=""><h1>Bora<br>Abrir!</h1></div><div class="pls"></div></main></div>`);
  private form = false; private sex: Sex = 'f'; private name = ''; private find = ''; private waiting = ''; private tip = ''; private done!: (p: [id: string, save: Save]) => void; private box = this.el.querySelector<HTMLElement>('.pls')!; private foreign = () => this.draw();
  constructor(private cloud: Cloud, private icons: Icons, private sound: Sound) { this.el.addEventListener('pointerdown', () => sound.unlock()); this.el.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]'); if (b) this.act(b.dataset.a!); }); }

  /** Ends when somebody was picked or created. The screen stays until `close`, hiding the building of the place. */
  open(tip = ''): Promise<[id: string, save: Save]> { this.tip = tip; document.body.append(this.el); this.cloud.onChange = () => this.draw(); addEventListener('storage', this.foreign); this.draw(); document.body.dataset.title = '1'; return new Promise(r => { this.done = r; }); }
  close() { removeEventListener('storage', this.foreign); delete document.body.dataset.title; this.el.classList.add('bye'); setTimeout(() => this.el.remove(), 600); }

  private face(s: Save, full = false) { return this.icons.face((full ? 'full' : 'me') + JSON.stringify(s.look), lookOf(s.look, !full), full, full ? 120 : 72); }
  private list() { return store.ids().map(id => ({ id, s: store.load(id, 0) })).sort((a, b) => b.s.seen - a.s.seen); }
  private row(id: string, s: Save) {
    const c = cardOf(s), two = this.cloud.splits.has(id), now = this.waiting === id;
    return `<div class="pl ${now ? 'wait' : ''}"><button class="pick" data-a="pick:${id}"><span class="pic"><img alt="" src="${this.face(s)}"><i aria-hidden="true">${c.level}</i></span><span class="tx"><strong>${esc(c.name)}</strong><span class="nums"><span>${coin}${fmt(c.money)}</span><span>${star}${fmt(c.stars)}</span></span><small class="${two ? 'two2' : ''}">${now ? 'Abrindo…' : two ? 'Dois progressos: toque para escolher' : `Nível ${c.level} · ${c.shops} ${c.shops > 1 ? 'negócios' : 'negócio'} · ${ago(c.at)}`}</small></span></button><button class="del" data-a="del:${id}" aria-label="Apagar ${esc(c.name)}">${glyph('close')}</button></div>`;
  }
  /** Draws again without losing what is being typed. */
  private draw() {
    const all = this.list(), c = this.cloud, empty = !all.length, busy = c.state === 'busy', form = this.form || (empty && !(c.on && busy)), old = document.activeElement as HTMLInputElement | null, keep = old && this.box.contains(old) && old.name ? { name: old.name, at: old.selectionStart } : null, q = this.find.toLowerCase(), some = all.filter(({ s }) => s.name.toLowerCase().includes(q));
    const look = (sex: Sex) => { const s = newSave(); s.look = setSex(newLook(), sex); return this.face(s, true); };
    const panel = form
      ? `<form class="panel"><h2>${empty ? 'Quem vai jogar?' : 'Novo jogador'}</h2><label>Nome<input type="text" name="name" maxlength="${NAME_MAX}" placeholder="${this.free(all)}" value="${esc(this.name)}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"></label><div class="who2" role="radiogroup" aria-label="Personagem">${(['f', 'm'] as const).map(x => `<button type="button" role="radio" aria-checked="${this.sex === x}" data-a="sex:${x}"><img alt="" src="${look(x)}">${x === 'f' ? 'Mulher' : 'Homem'}</button>`).join('')}</div><button class="btn wide" type="submit">Bora começar!</button>${empty ? '' : '<button class="btn off wide" type="button" data-a="list">Voltar</button>'}</form>`
      : `<div class="panel"><h2>Quem vai jogar?</h2>${all.length > 6 ? `<input type="text" name="find" placeholder="Procurar jogador" aria-label="Procurar jogador" value="${esc(this.find)}" autocomplete="off" spellcheck="false">` : ''}${empty ? '<p class="none">Buscando seus jogadores no GitHub…</p>' : some.map(({ id, s }) => this.row(id, s)).join('') || '<p class="none">Nenhum jogador com esse nome.</p>'}${empty ? '' : '<button class="btn gold wide" data-a="new">Novo jogador</button>'}</div>`;
    this.box.innerHTML = (this.tip ? `<p class="tip" role="status">${this.tip}</p>` : '') + panel + cloudCard(c);
    const f = this.box.querySelector('form'); if (f) { const n = f.elements.namedItem('name') as HTMLInputElement; n.oninput = () => { this.name = n.value; }; f.onsubmit = e => { e.preventDefault(); this.create(all); }; }
    const s = this.box.querySelector<HTMLInputElement>('[name=find]'); if (s) s.oninput = () => { this.find = s.value; this.draw(); }; if (keep) { const i = this.box.querySelector<HTMLInputElement>(`[name=${keep.name}]`); i?.focus(); i?.setSelectionRange(keep.at, keep.at); }
  }
  private free(all: { s: Save }[]) { let n = 1; while (all.some(({ s }) => s.name === `Jogador ${n}`)) n++; return `Jogador ${n}`; }
  private create(all: { s: Save }[]) { if (this.waiting) return; const id = newId(), s = newSave(Date.now(), cleanName(this.name) || this.free(all)); this.waiting = id; s.look = setSex(newLook(), this.sex); store.save(id, s, true); this.sound.sfx('win'); const b = this.box.querySelector('[type=submit]'); if (b) b.textContent = 'Abrindo…'; this.leave(id, s); }
  private leave(id: string, s: Save) { this.cloud.onChange = () => 0; removeEventListener('storage', this.foreign); this.done([id, s]); }

  private act(a: string) {
    if (this.waiting) return; const [k, x] = a.split(':'); this.sound.sfx('click');
    if (k === 'pick') void this.pick(x); if (k === 'del') this.remove(x); if (k === 'sex') { this.sex = x as Sex; this.draw(); } if (k === 'new' || k === 'list') { this.form = k === 'new'; this.tip = ''; this.draw(); this.el.scrollTop = 0; }
    if (k !== 'cloud') return; if (x === 'connect') this.connect(); if (x === 'sync' && this.cloud.state !== 'busy') void this.cloud.sync(); if (x === 'off') this.dialog(OFF_HTML, (e, end) => { const [stay, go] = e.querySelectorAll<HTMLElement>('.btn'); stay.onclick = end; go.onclick = () => { this.cloud.disconnect(); end(); }; });
  }
  /** What another device did counts from the first second, but a slow network never holds the game for long. */
  private async pick(id: string) {
    this.waiting = id; this.draw(); if (this.cloud.state === 'busy') await Promise.race([this.cloud.idle(), wait(5000)]); this.waiting = ''; const two = this.cloud.splits.get(id);
    if (!store.ids().includes(id)) { this.tip = 'Este jogador foi apagado em outro aparelho.'; this.draw(); return; }
    if (two) { this.draw(); this.dialog(chooseHtml(two), (e, end) => { e.querySelector<HTMLElement>('[data-k=x]')!.onclick = end; wireChoose(e, side => { end(); void this.cloud.choose(id, side).then(() => this.draw()); }); }); return; }
    this.waiting = id; this.draw(); await wait(30); this.leave(id, store.load(id, Date.now()));
  }
  private remove(id: string) { const s = store.load(id, 0); this.dialog(`<h2>Apagar ${esc(s.name || 'Jogador')}?</h2><p>Nível ${s.level}, ${coin} ${fmt(s.money)}. ${this.cloud.on ? 'Some daqui e dos outros aparelhos conectados. As versões antigas ficam só no histórico do repositório.' : 'Não dá para desfazer.'}</p><button class="btn wide">Manter</button><button class="btn red wide">Apagar</button>`, (e, end) => { const [a, b] = e.querySelectorAll<HTMLElement>('.btn'); a.onclick = end; b.onclick = () => { store.remove(id); end(); void this.cloud.remove(id).then(() => this.draw()); this.draw(); }; }); }
  private connect() { this.dialog(connectHtml(this.cloud), (e, end) => { e.querySelector<HTMLElement>('[data-k=x]')!.onclick = end; wireConnect(e, async (token, repo) => { const m = await tryConnect(this.cloud, token, repo); this.sound.sfx(m ? 'no' : 'win'); if (!m) { end(); this.form = false; this.tip = 'Conectado ao GitHub! Seus jogadores já estão salvos lá.'; if (!this.list().length) this.tip = 'Conectado ao GitHub! Crie o primeiro jogador.'; this.draw(); } return m; }); }); }
  private dialog(html: string, wire: (e: HTMLElement, end: () => void) => void) { const e = make(`<div class="modal" role="dialog"><div class="box">${html}</div></div>`); wire(e, () => e.remove()); this.el.append(e); }
}
