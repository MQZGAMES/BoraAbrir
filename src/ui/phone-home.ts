import { BUSINESSES } from '../data/businesses';
import { fmt } from '../sim/game';
import { coin } from './glyphs';
import { APPS, type App, type Phone } from './phone';
import { pg, wallpaper } from './phone-glyphs';
import { alerts, area, esc, incomeNow, nextBiz, openBiz, pct, pending, rate, span, spark, split, staffOf, tillMax, totalNow, worthParts, type Alert } from './phone-kit';

/** Row of an alert with the button that solves it. */
export const alertRow = (p: Phone, a: Alert, where = true) => `<div class="p-alert l${a.lv}">${where ? p.sign(a.biz, 44, 'm') : `<span class="p-ai">${pg(a.icon)}</span>`}<span class="p-tx"><b>${a.title}</b><small>${where ? p.g.s.biz[a.biz] && name(a.biz) + ' · ' : ''}${a.text}</small></span>${a.act ? a.cost ? p.buy(a.act, a.fix, a.cost, 'sm') : `<button class="p-btn sm" data-p="${a.act}">${a.fix}</button>` : '<span class="p-lbl">Monte aí mesmo</span>'}</div>`;
const name = (id: string) => BUSINESSES.find(b => b.id === id)!.name;
export const allAlerts = (p: Phone) => openBiz(p.g).flatMap(d => alerts(p.g, d.id, p.at)).sort((a, b) => b.lv - a.lv || (a.cost ?? 0) - (b.cost ?? 0));

/** What to aim at next: the cheapest thing that changes the game, with its progress. */
export function goal(p: Phone) { const g = p.g, d = nextBiz(g); if (!d) return null; const k = Math.min(1, g.s.money / d.open), m = totalNow(g, p.at); return { d, k, ready: k >= 1, eta: k >= 1 ? 'Dá para abrir agora' : m > 0 ? `Faltam ${span((d.open - g.s.money) / m)}` : 'Junte o dinheiro nos caixas' }; }

/** Home screen of the phone: widgets, apps and dock. */
export function home(p: Phone) {
  const g = p.g, s = g.s, pend = openBiz(g).reduce((a, d) => a + pending(g, d.id, p.at), 0), A = allAlerts(p), a = A.find(x => x.lv > 0), G = goal(p), at = (id: string) => APPS.find(x => x.id === id)!;
  const icon = (act: string, app: App, label = app.name, glyph = app.icon, badge = '', c = app.c) => `<button class="p-app" data-p="${act}"><span class="p-ic" style="--a:${c[0]};--b:${c[1]}">${pg(glyph)}${badge}</span><em>${label}</em></button>`, hist = s.hist.length > 1 ? s.hist.slice(-24) : [0, g.worth().total];
  return `${wallpaper}<div class="p-wid"><button class="p-w xbig" data-p="app:banco"><span class="p-wt">${pg('chart')}Patrimônio</span><strong data-l="worth"></strong><small>+<span data-l="income"></span> por minuto</small>${spark(hist, '#1fa971', 118, 46)}</button>${pend >= 1 ? `<button class="p-w cash" data-p="bank.all"><span class="p-wt">${pg('till')}Nos caixas</span><strong>${coin}<span data-l="pend"></span></strong><small class="go">Recolher tudo</small></button>` : `<button class="p-w cash" data-p="app:banco"><span class="p-wt">${pg('wallet')}Na conta</span><strong>${coin}<span data-l="money"></span></strong><small>Tudo recolhido</small></button>`}${a ? `<button class="p-w tip l${a.lv}" data-p="app:gestao/${a.biz}"><span class="p-wt">${pg(a.icon)}${name(a.biz)}</span><b>${a.title}</b><small>${a.text}</small></button>` : G ? `<button class="p-w tip" data-p="app:negocios/${G.d.id}"><span class="p-wt">${pg('target')}Meu sonho</span><b>${G.d.name}</b><span class="p-prog"><i style="transform:scaleX(${G.k.toFixed(3)})"></i></span><small>${G.eta}</small></button>` : `<button class="p-w tip" data-p="app:gestao"><span class="p-wt">${pg('trophy')}Tudo em ordem</span><b>A cidade é sua</b><small>Todos os negócios abertos</small></button>`}</div>
<div class="p-apps">${icon('app:imoveis', at('imoveis'), undefined, undefined, p.badge(at('imoveis')))}${icon('app:negocios', at('negocios'), undefined, undefined, p.badge(at('negocios')))}${icon('app:loja/guardados', at('loja'), 'Guardados', 'box', Object.keys(s.inv).length ? `<i class="p-badge q">${Math.min(99, Object.values(s.inv).reduce((a, b) => a + b, 0))}</i>` : '', ['#e5a019', '#ffd35e', '#8f5f00'])}${icon('app:banco/poupanca', at('banco'), 'Poupança', 'pig', '', ['#e8588e', '#ff9dbf', '#9d2a5b'])}</div><nav class="p-dock">${['banco', 'gestao', 'loja', 'mapa'].map(i => icon('app:' + i, at(i), undefined, undefined, p.badge(at(i)))).join('')}</nav>`;
}

/** First page of the computer: the whole company on one screen. */
export const desk: App = {
  id: 'casa', name: 'Painel', icon: 'casa', c: ['#3d4a6b', '#7f92c4', '#232c45'], page(p) {
    const g = p.g, s = g.s, w = g.worth(), P = worthParts(g), O = openBiz(g), A = allAlerts(p), G = goal(p), h = new Date().getHours(), top = Math.max(1, ...O.map(d => incomeNow(g, d.id, p.at)));
    return { title: `${h < 5 || h >= 18 ? 'Boa noite' : h < 12 ? 'Bom dia' : 'Boa tarde'}${s.name ? ', ' + esc(s.name) : ''}`, html: `<div class="p-launch">${APPS.map(a => `<button class="p-app" data-p="goto:${a.id}"><span class="p-ic" style="--a:${a.c[0]};--b:${a.c[1]}">${pg(a.icon)}${p.badge(a)}</span><em>${a.name}</em></button>`).join('')}</div>
<div class="p-kpis"><div class="p-kpi"><small>Saldo</small><b>${coin}<span data-l="money"></span></b></div><div class="p-kpi"><small>Entra por minuto</small><b class="up">+<span data-l="income"></span></b></div><div class="p-kpi"><small>Nos caixas</small><b>${coin}<span data-l="pend"></span></b><button class="p-btn sm soft" data-p="bank.all" data-z="pend">Recolher</button></div><div class="p-kpi"><small>Equipe</small><b>${O.reduce((a, d) => a + staffOf(g, d.id).length, 0)}</b><small>em ${O.length} de ${BUSINESSES.length} negócios</small></div></div>
<div class="p-grid g53"><section class="p-card"><h2>Patrimônio<strong data-l="worth"></strong></h2>${area(s.hist, '#1fa971', { h: 190, id: 'desk' })}${split(P)}<ul class="p-leg">${P.map(x => `<li><i style="background:${x.c}"></i>${x.name}<b>${fmt(x.n)}</b><small>${pct(x.n / (w.total || 1))}</small></li>`).join('')}</ul></section>
<section class="p-card"><h2>Precisa de você</h2>${A.length ? `<div class="p-alerts">${A.slice(0, 4).map(a => alertRow(p, a)).join('')}</div>` : `<div class="p-empty sm">${pg('check')}<b>Tudo em ordem</b><span>Nenhum negócio precisa de atenção.</span></div>`}</section>
<section class="p-card"><h2>Lucro por negócio<button class="p-link" data-p="goto:gestao/comparar">Comparar${pg('next')}</button></h2><div class="p-bars">${O.map(d => { const n = incomeNow(g, d.id, p.at); return `<button class="p-bar" data-p="goto:gestao/${d.id}">${p.sign(d.id, 44, 's')}<span><em>${d.name}</em><i style="--k:${(n / top).toFixed(3)};--c:${d.theme.accent}"></i></span><b>${rate(n)}<small>/min</small></b></button>`; }).join('')}</div></section>
<section class="p-card">${G ? `<h2>Próximo sonho</h2><button class="p-dream" data-p="goto:negocios/${G.d.id}">${p.sign(G.d.id, 96, 'l')}<span class="p-tx"><b>${G.d.name}</b><small>${G.d.challenge}</small><span class="p-prog"><i style="transform:scaleX(${G.k.toFixed(3)})"></i></span><small>${fmt(Math.min(s.money, G.d.open))} de ${fmt(G.d.open)} · ${G.eta}</small></span></button>` : `<h2>Império completo</h2><div class="p-empty sm">${pg('trophy')}<b>A cidade é sua</b><span>Abra filiais para crescer mais.</span></div>`}</section></div>` };
  },
};
