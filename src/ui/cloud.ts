import type { Card, Cloud } from '../cloud/sync';
import { ConnectError, DEFAULT_REPO } from '../cloud/github';
import { fmt } from '../sim/game';
import { coin, glyph, star } from './glyphs';

/** Names come from GitHub: never put them in the page as they are. */
export const esc = (t: string) => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), DESC = encodeURIComponent('Progresso do jogo Bora Abrir!');
const repoLink = (name: string) => `https://github.com/new?name=${encodeURIComponent(name)}&visibility=private&description=${DESC}`;
const tokenLink = `https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent('Bora Abrir!')}&description=${DESC}&contents=write&expires_in=366`;
export const ago = (t: number, now = Date.now()) => { if (!(t > 1e12)) return 'antes'; const m = Math.floor((now - t) / 60_000); return m < 1 ? 'agora' : m < 60 ? `há\u00a0${m}\u00a0min` : m < 1440 ? `há\u00a0${Math.floor(m / 60)}\u00a0h` : `em ${new Date(t).toLocaleDateString('pt-BR')}`; };
const link = (href: string, text: string, cls = '') => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>`;

/** Card in the settings. */
export function cloudCard(c: Cloud): string {
  const a = c.account; if (!a) return `<section class="cloud"><div class="who"><span class="tile t-blue">${glyph('cloud')}</span><span class="tx"><strong>Salvar no GitHub</strong><small>Seus jogadores em qualquer aparelho. Opcional e gratuito.</small></span></div><button class="btn blue wide" data-a="cloud:connect">Conectar</button></section>`;
  const bad = c.state === 'error', split = c.state === 'split', text = c.state === 'busy' ? 'Sincronizando…' : bad || split ? c.message : c.last ? `Salvo no GitHub ${ago(c.last)}` : 'Conectado';
  return `<section class="cloud on"><div class="who">${a.avatar ? `<img class="face" alt="" src="${esc(a.avatar)}">` : `<span class="tile t-blue">${glyph('cloud')}</span>`}<span class="tx"><strong>@${esc(a.login)}</strong><small>${link('https://github.com/' + a.repo, esc(a.repo))}</small></span><button class="lk" data-a="cloud:off">Desconectar</button></div><p class="state ${bad || split ? 'bad' : ''}" role="status">${glyph(bad || split ? 'cloud' : c.state === 'busy' ? 'cloud' : 'check')}<span>${esc(text)}</span></p>${split ? '<button class="btn gold wide" data-a="cloud:choose">Escolher progresso</button>' : c.expired ? '<button class="btn blue wide" data-a="cloud:connect">Conectar de novo</button>' : `<button class="btn blue wide ${c.state === 'busy' ? 'off' : ''}" data-a="cloud:sync">Sincronizar agora</button>`}</section>`;
}

export const connectHtml = (c: Cloud) => { const known = c.account?.repo ?? ''; return `<h2>Salvar no GitHub</h2><p>Um token guarda todos os seus jogadores em um repositório privado, que só você vê.</p><form class="steps" autocomplete="off">
<section><b>1</b><div><strong>Crie o repositório</strong><small>A página já abre preenchida. Confira que está em <em>Private</em> e toque em <em>Create repository</em>.</small>${link(repoLink(DEFAULT_REPO), 'Criar repositório', 'btn blue')}<details ${known ? 'open' : ''}><summary>Já tenho um repositório de saves</summary><small>Pode ser o de outro jogo: cada um usa a própria pasta.</small><input type="text" name="repo" placeholder="${DEFAULT_REPO}" value="${esc(known)}" aria-label="Nome do repositório" autocapitalize="off" autocorrect="off" spellcheck="false"></details></div></section>
<section><b>2</b><div><strong>Gere o token</strong><small>Em <em>Repository access</em>, marque <em>Only select repositories</em> e escolha <em class="rn"></em>. Depois toque em <em>Generate token</em> e copie.</small>${link(tokenLink, 'Gerar token', 'btn blue')}</div></section>
<section><b>3</b><div><strong>Cole o token aqui</strong><div class="paste"><input type="password" name="token" placeholder="github_pat_…" aria-label="Token do GitHub" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" class="btn gold" data-k="p">Colar</button></div></div></section>
<p class="err" role="alert" hidden></p><button type="submit" class="btn wide">Conectar</button></form><p class="tiny">O token fica só neste navegador, com acesso a esse repositório e mais nada. Use em aparelho seu: outros jogos deste mesmo endereço também enxergam os dados guardados aqui.</p><button class="btn off wide" data-k="x">Agora não</button>`; };

export const OFF_HTML = `<h2>Desconectar?</h2><p>O jogo esquece o token e para de enviar. Os jogadores continuam neste aparelho e no seu repositório.</p><button class="btn wide">Continuar conectado</button><button class="btn red wide">Desconectar</button>`;
/** Connects and brings every player. The answer is what went wrong, if anything. */
export const tryConnect = async (c: Cloud, token: string, repo: string) => { try { if (await c.connect(token, repo) !== 'error') return ''; const m = c.message; c.disconnect(); return m; } catch (x) { return x instanceof ConnectError ? x.message : 'Algo deu errado. Tente de novo.'; } };

/** Wires the connection form. `run` connects and says what went wrong, if anything. */
export function wireConnect(e: HTMLElement, run: (token: string, repo: string) => Promise<string>) {
  const f = e.querySelector('form')!, token = f.elements.namedItem('token') as HTMLInputElement, repo = f.elements.namedItem('repo') as HTMLInputElement, err = e.querySelector<HTMLElement>('.err')!, go = f.querySelector<HTMLButtonElement>('[type=submit]')!, name = () => { f.querySelector('.rn')!.textContent = repo.value.trim() || DEFAULT_REPO; }; let busy = false;
  const fail = (m: string) => { err.textContent = m; err.hidden = !m; if (m) err.scrollIntoView({ block: 'nearest' }); }; name(); repo.oninput = name; token.oninput = () => fail('');
  f.querySelector<HTMLElement>('[data-k=p]')!.onclick = async () => { try { token.value = (await navigator.clipboard.readText()).trim(); fail(''); } catch { token.focus(); fail('O navegador não deixou colar sozinho. Segure o dedo no campo e toque em Colar.'); } };
  f.onsubmit = async v => { v.preventDefault(); if (busy) return; busy = true; fail(''); go.textContent = 'Conectando…'; go.classList.add('off'); const m = await run(token.value, repo.value); busy = false; go.textContent = 'Conectar'; go.classList.remove('off'); if (m) fail(m); };
}

const side = (k: 'here' | 'there', s: Card) => `<button class="side" role="radio" aria-checked="false" data-side="${k}"><span class="top">${k === 'here' ? 'Neste aparelho' : glyph('cloud') + 'No GitHub'}</span><strong>Nível ${s.level}</strong><span class="nums"><span>${coin}${fmt(s.money)}</span><span>${star}${fmt(s.stars)}</span></span><span>${s.shops} ${s.shops > 1 ? 'negócios' : 'negócio'}</span><small>${k === 'there' ? `No ${s.phone ? 'celular' : 'computador'}, ` : 'Jogado '}${ago(s.at)}</small></button>`;
export const chooseHtml = (s: { here: Card; there: Card }) => `<h2>Qual progresso continua?</h2><p><b>${esc(s.there.name)}</b> jogou em dois aparelhos sem sincronizar.</p><div class="sides" role="radiogroup">${side('here', s.here)}${side('there', s.there)}<button class="side both" role="radio" aria-checked="false" data-side="both"><strong>Ficar com os dois</strong><small>O deste aparelho vira outro jogador</small></button></div><p class="tiny why">Nada muda até você confirmar.</p><button class="btn wide off" data-k="ok" disabled>Confirmar</button><button class="btn off wide" data-k="x">Decidir depois</button>`;
export type Pick = 'here' | 'there' | 'both';
export function wireChoose(e: HTMLElement, pick: (side: Pick) => void) {
  const ok = e.querySelector<HTMLButtonElement>('[data-k=ok]')!; let now: Pick | null = null;
  e.querySelectorAll<HTMLElement>('.side').forEach(b => { b.onclick = () => { now = b.dataset.side as Pick; e.querySelectorAll('.side').forEach(x => x.setAttribute('aria-checked', String(x === b))); ok.disabled = false; ok.classList.remove('off'); e.querySelector('.why')!.textContent = now === 'here' ? 'O outro continua no histórico do repositório.' : now === 'both' ? 'Nada se perde: cada progresso segue no próprio jogador.' : 'O progresso deste aparelho será substituído e não dá para desfazer.'; }; }); ok.onclick = () => { if (now) pick(now); };
}
