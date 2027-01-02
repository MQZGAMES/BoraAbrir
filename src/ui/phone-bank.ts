import { CASH } from '../data/money';
import { fmt } from '../sim/game';
import { coin } from './glyphs';
import type { App, Phone } from './phone';
import { pg } from './phone-glyphs';
import { ago, area, donut, flowBy, openBiz, pct, pending, plural, rate, refName, rents, signed, span, split, tillMax, totalNow, worthParts } from './phone-kit';

const SIDES: [string, string][] = [['', 'Tudo'], ['biz', 'Empresas'], ['me', 'Pessoal']];
export const seg = (key: string, now: string, L: [string, string][]) => `<div class="p-seg" role="tablist">${L.map(([v, n]) => `<button data-p="set:${key}:${v}" role="tab" aria-selected="${now === v}" class="${now === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
/** Cash waiting in the tills, one line for each business. */
function tills(p: Phone) {
  const g = p.g, L = openBiz(g).map(d => ({ d, n: pending(g, d.id, p.at), auto: g.hasManager(d.id) })).sort((a, b) => b.n - a.n), need = L.filter(x => x.n >= 1 || !x.auto), auto = L.length - need.length;
  return `<section class="p-card"><h2>Nos caixas${need.length > 1 ? `<button class="p-btn sm" data-p="bank.all" data-z="pend">Recolher tudo</button>` : ''}</h2>${need.map(({ d, n }) => { const m = tillMax(g, d.id); return `<div class="p-row">${p.sign(d.id, 44, 'm')}<span class="p-tx"><b>${d.name}</b><small>${coin}<span data-l="pend:${d.id}">${fmt(n)}</span>${m ? ` de ${fmt(m)}` : ''}</small>${m ? `<span class="p-prog thin"><i data-w="${d.id}"></i></span>` : ''}</span><button class="p-btn sm soft" data-p="bank.collect:${d.id}" data-z="pend:${d.id}">Recolher</button></div>`; }).join('')}${auto ? `<p class="p-note">${pg('case')}${need.length ? plural(auto, 'negócio tem gerente e deposita', 'negócios têm gerente e depositam') : 'Seus gerentes depositam'} tudo direto na conta.</p>` : ''}</section>`;
}
function wealth(p: Phone, big = false) {
  const g = p.g, P = worthParts(g), t = P.reduce((a, x) => a + x.n, 0) || 1, H = g.s.hist, up = H.length > 1 ? H[H.length - 1] - H[0] : 0;
  return `<section class="p-card"><h2>Patrimônio<strong data-l="worth"></strong></h2>${H.length > 1 ? `<p class="p-delta ${up < 0 ? 'down' : 'up'}">${signed(up)} em ${span((H.length - 1) * 5)}</p>` : ''}${area(H, '#1fa971', { h: big ? 220 : 140, id: 'w' })}${split(P)}<ul class="p-leg">${P.map(x => `<li><i style="background:${x.c}"></i>${x.name}<b>${fmt(x.n)}</b><small>${pct(x.n / t)}</small></li>`).join('')}</ul></section>`;
}
/** Where the money comes from every minute. */
function sources(p: Phone) { const g = p.g, L = [{ n: totalNow(g, p.at) - rents(g) - g.yield, t: 'Negócios', i: 'store', c: '#5b6cf0', go: 'gestao' }, { n: rents(g), t: 'Aluguéis', i: 'homes', c: '#1f9fce', go: 'imoveis' }, { n: g.yield, t: 'Poupança', i: 'pig', c: '#f3a81c', go: 'banco/poupanca' }]; return `<section class="p-card"><h2>Entra por minuto<strong class="up">+<span data-l="income"></span></strong></h2><div class="p-tri">${L.map(x => `<button data-p="goto:${x.go}"><span class="p-ci" style="--c:${x.c}">${pg(x.i)}</span><small>${x.t}</small><b>${rate(x.n)}</b></button>`).join('')}</div></section>`; }
function byCat(p: Phone, side: 'biz' | 'me' | 'all') {
  const L = flowBy(p.g, side), inn = L.filter(x => x.n > 0), out = L.filter(x => x.n < 0).sort((a, b) => a.n - b.n), A = inn.reduce((a, x) => a + x.n, 0), B = -out.reduce((a, x) => a + x.n, 0), m = Math.max(1, ...L.map(x => Math.abs(x.n)));
  const row = (x: (typeof L)[number]) => `<li><span class="p-ci" style="--c:${x.c}">${pg(x.icon)}</span><span><em>${x.name}</em><i style="--k:${(Math.abs(x.n) / m).toFixed(3)};--c:${x.c}"></i></span><b class="${x.n < 0 ? '' : 'up'}">${signed(x.n)}</b></li>`;
  return { A, B, html: L.length ? `<section class="p-card"><h2>Por categoria<small>desde o começo</small></h2><ul class="p-cats">${[...inn, ...out].map(row).join('')}</ul></section>` : '' };
}
function statement(p: Phone, n = 60) {
  const side = p.st.side ?? '', g = p.g, L = g.s.log.filter(t => !side || CASH[t.c].side === side).slice(-n).reverse(); if (!L.length) return `<div class="p-empty">${pg('clip')}<b>Nada por aqui ainda</b><span>${side === 'me' ? 'Roupas, móveis, imóveis e aluguéis aparecem aqui.' : 'Cada venda e cada compra aparecem aqui.'}</span></div>`;
  let last = ''; return L.map(t => { const s = g.s.played - t.t, w = s < 600 ? 'Agora há pouco' : s < 3600 ? 'Na última hora' : s < 86400 ? 'Mais cedo' : 'Faz um tempo', c = CASH[t.c], r = refName(t), h = w === last ? '' : `<h3>${last = w}</h3>`; return `${h}<div class="p-row tx"><span class="p-ci" style="--c:${c.c}">${pg(c.icon)}</span><span class="p-tx"><b>${r || c.name}</b><small>${r ? c.name + ' · ' : ''}${ago(s)}${t.k ? ` · ${t.k}×` : ''}</small></span><b class="p-amt ${t.n > 0 ? 'up' : ''}">${signed(t.n)}</b></div>`; }).join('');
}
const amount = (p: Phone) => { const out = p.st.savem === 'out', max = Math.floor(out ? p.g.s.fund : p.g.s.money), k = +(p.st.saver || 50); return { out, max, k, n: k >= 100 ? max : Math.floor(max * k / 100) }; };
const sum = (p: Phone) => `<div class="p-amount">${coin}<b>${fmt(amount(p).n)}</b></div>`;
function confirm(p: Phone) { const { out, max, k, n } = amount(p); return `<div class="p-chips c4">${[10, 25, 50, 100].map(v => `<button data-p="bank.pick:${v}" class="${k === v ? 'on' : ''}">${v === 100 ? 'Tudo' : v + '%'}</button>`).join('')}</div><p class="p-note">${out ? 'Você tem' : 'Na conta:'} ${coin} ${fmt(max)}${out ? ' guardados.' : ''}</p><button class="p-btn wide${n < 1 ? ' xno' : ''}" data-p="bank.move" data-why="${out ? 'A poupança está vazia' : 'Sem saldo para guardar'}">${pg(out ? 'out' : 'in')}${out ? 'Resgatar' : 'Guardar'} ${fmt(n)}</button>`; }

export const bank: App = {
  id: 'banco', name: 'Banco', icon: 'bank', c: ['#148a5a', '#3ed18f', '#0b5c3b'], tabs: [['banco', 'wallet', 'Conta'], ['banco/extrato', 'clip', 'Extrato'], ['banco/poupanca', 'pig', 'Poupança']], count: p => p.counts.tills(),
  page(p, [tab]) {
    const g = p.g, s = g.s;
    if (tab === 'extrato') { const side = (p.st.side || 'all') as 'all' | 'biz' | 'me', C = byCat(p, side); return { title: 'Extrato', html: `${seg('side', p.st.side ?? '', SIDES)}<div class="p-kpis xtwo"><div class="p-kpi"><small>${pg('in')}Entrou</small><b class="up">${fmt(C.A)}</b></div><div class="p-kpi"><small>${pg('out')}Saiu</small><b>${fmt(C.B)}</b></div></div><div class="p-grid g53"><section class="p-card xlist">${statement(p)}</section>${C.html}</div>` }; }
    if (tab === 'poupanca') {
      const top = 3 + g.totalRate * .1, capped = s.fund * .002 > top, full = top / .002, out = p.st.savem === 'out';
      return { title: 'Poupança', html: `<div class="p-grid g11"><section class="p-hero pig"><small>Guardado</small><strong>${coin}<span data-l="fund"></span></strong><span class="p-hchip">${pg('up')}rende <b data-l="yield"></b> por minuto</span><span class="p-hart">${pg('pig')}</span></section><section class="p-card">${seg('savem', p.st.savem ?? '', [['', 'Guardar'], ['out', 'Resgatar']])}<div data-part="sum" data-auto>${sum(p)}</div><input type="range" min="1" max="100" value="${amount(p).k}" data-in="saver" aria-label="Quanto do dinheiro" style="--k:${amount(p).k}%"><div data-part="confirm" data-auto>${confirm(p)}</div></section><section class="p-card"><h2>Como rende</h2><div class="p-kpis xtwo in"><div class="p-kpi"><small>Em 1 hora</small><b class="up">+<span data-l="yield60"></span></b></div><div class="p-kpi"><small>Rende até</small><b>${rate(top)}<small>/min</small></b></div></div><span class="p-prog"><i style="transform:scaleX(${Math.min(1, s.fund / full).toFixed(3)})"></i></span><p class="p-note">${capped ? `Você chegou ao teto. Acima de ${fmt(full)}, o dinheiro não rende mais: invista nos negócios para o teto subir.` : `Cada minuto rende 0,2% do que está guardado. O teto sobe junto com seus negócios: hoje compensa guardar até ${fmt(full)}.`}</p></section>${out ? '' : `<section class="p-card"><h2>Seu dinheiro</h2><div class="p-dwrap">${donut([{ name: 'Na conta', n: s.money, c: '#2bb673' }, { name: 'Guardado', n: s.fund, c: '#f3a81c' }], `<small>Total</small><b>${fmt(s.money + s.fund)}</b>`)}<ul class="p-leg col"><li><i style="background:#2bb673"></i>Na conta<b data-l="money"></b></li><li><i style="background:#f3a81c"></i>Guardado<b data-l="fund"></b></li></ul></div></section>`}</div>` };
    }
    const pend = openBiz(g).some(d => pending(g, d.id, p.at) >= 1); return { title: 'Banco', right: p.big ? '' : `<span class="p-av">${p.me(44)}</span>`, html: `<div class="p-grid g11"><section class="p-hero"><small>Saldo disponível</small><strong>${coin}<span data-l="money"></span></strong><span class="p-hchip">${pg('up')}+<b data-l="income"></b> por minuto</span><div class="p-hact"><button data-p="bank.all" data-z="pend" class="${pend ? '' : 'xno'}"><i>${pg('till')}</i>Recolher</button><button data-p="tab:banco/poupanca"><i>${pg('pig')}</i>Guardar</button><button data-p="tab:banco/extrato"><i>${pg('clip')}</i>Extrato</button></div></section>${tills(p)}${wealth(p, p.big)}${sources(p)}${p.big ? `<section class="p-card xlist"><h2>Últimos movimentos<button class="p-link" data-p="tab:banco/extrato">Ver tudo${pg('next')}</button></h2>${statement(p, 6)}</section>${byCat(p, 'all').html}` : ''}</div>` };
  },
  part: (p, k) => k === 'sum' ? sum(p) : confirm(p), input(p, _k, v, e) { p.st.saver = v; e.style.setProperty('--k', v + '%'); p.part('sum'); p.part('confirm'); },
  act: {
    collect(p, id) { const g = p.g; const n = g.bank(id); if (n < 1) return p.bad('Nada para recolher agora'); p.good('cash', `+${fmt(n)} na conta`, '', 'cash'); },
    all(p) { let n = 0; for (const d of openBiz(p.g)) n += p.g.bank(d.id); if (n < 1) return p.bad('Nada para recolher agora'); p.good('cash', `+${fmt(n)} na conta`, 'Todos os caixas recolhidos', 'cash'); },
    pick(p, v) { p.h.sound.sfx('click'); p.st.saver = v; const e = p.$<HTMLInputElement>('[data-in=saver]'); e.value = v; e.style.setProperty('--k', v + '%'); p.part('sum'); p.part('confirm'); },
    move(p) { const { out, n } = amount(p), v = out ? p.g.redeem(n) : p.g.save(n); if (v < 1) return p.bad(out ? 'A poupança está vazia' : 'Sem saldo para guardar'); p.good('pig', out ? `${fmt(v)} de volta na conta` : `${fmt(v)} guardados`, out ? '' : `Rendendo ${rate(p.g.yield)} por minuto`, out ? 'cash' : 'buy'); },
  },
};
