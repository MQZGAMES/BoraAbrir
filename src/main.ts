import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import { Sound } from './audio';
import { bizById } from './data/businesses';
import { SKINS } from './data/progress';
import { loadAssets } from './gfx/assets';
import { Icons } from './gfx/icons';
import { makeAtlas } from './gfx/sprites';
import { Stage } from './gfx/stage';
import { ShopView } from './gfx/view';
import { suggest, type Hint } from './guide';
import { Input } from './input';
import { Game } from './sim/game';
import { Sim, type Ev } from './sim/sim';
import { store } from './store';
import { UI, type Host } from './ui/ui';

const FONT = '"Baloo 2"', $ = (id: string) => document.getElementById(id)!, bar = (k: number) => { $('load').style.transform = `scaleX(${k})`; };
const day = (shift = 0) => { const d = new Date(Date.now() + shift * 864e5); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
interface InstallEvent extends Event { prompt(): Promise<void>; }

async function start() {
  await Promise.all([loadAssets(k => bar(.1 + k * .6)), ...[600, 700, 800].map(w => document.fonts.load(`${w} 40px ${FONT}`, 'Aç1'))]); bar(.78); await new Promise(r => setTimeout(r));
  const now = Date.now(), game = new Game(store.load(now)), s = game.s, stage = new Stage($('c') as HTMLCanvasElement), icons = new Icons(stage.r, stage.env), sound = new Sound(); makeAtlas(icons, FONT); bar(.92); await new Promise(r => setTimeout(r));
  let sim!: Sim, view!: ShopView, frozen = false, stale = false, install: InstallEvent | null = null, busy = false;
  /** A shop that is already running is never empty when you arrive: customers and staff get a short head start. */
  const warm = () => { const b = game.b(); if (!b.served) return; const { x, z } = sim.player; for (let t = 0; t < 16; t += .05) { sim.update(.05); sim.ev.length = 0; } sim.player.x = x; sim.player.z = z; };
  const enter = (id: string) => { const d = bizById(id); view?.dispose(); s.cur = id; game.fitMissions(); sim = new Sim(game, d); warm(); view = new ShopView(sim, stage, icons, FONT); stage.snap(sim.player.x, sim.player.z); sound.play(d.theme); host.sim = sim; quiet = 0; lastKey = ''; };
  const save = (backup = false) => { if (frozen || stale) return; sim.persist(); s.seen = Date.now(); store.save(s, backup); };
  let quiet = 0, hint: Hint | null = null, lastKey = '', cand = '', forced = 0, think = 0, hudT = 0, saveT = 0, saves = 0, walked = 0, padWait = 0, pick = 0, pickT = 0, last = performance.now();
  const host = {
    game, sim, icons, sound, playerLook: (skin?: string) => { if (!skin) return view.playerLook(); const k = SKINS.find(x => x.id === skin)!, was = s.skin; s.skin = k.id; const l = view.playerLook(); s.skin = was; return l; }, staffLook: r => view.uniform(r, 7),
    go: async id => { if (busy) return; busy = true; save(); input.reset(); const d = bizById(id), fresh = !s.biz[id].done.length && !s.biz[id].served; await ui.wipe(d, () => enter(id)); busy = false; save(true); if (fresh) ui.intro(d); },
    refreshPlayer: () => view.refreshPlayer(), focusGoal: () => { const p = sim.pads[0]; if (p) { stage.look(p.x, p.z, 1.5, .92); forced = 7; } }, applySettings: () => { sound.volume(s.set.music, s.set.sfx); if (stage.quality !== s.set.quality) stage.setQuality(s.set.quality); },
    exportSave: () => { save(); return store.encode(s); }, importSave: code => { const n = store.decode(code, Date.now()); if (!n) return false; n.seen = Date.now(); store.save(n, true); frozen = true; location.reload(); return true; }, reset: () => { frozen = true; store.clear(); location.reload(); }, save, canInstall: () => !!install, install: () => { void install?.prompt(); install = null; },
  } as Host;
  const input = new Input($('c'), k => stage.zoomBy(k), () => sound.unlock()); enter(s.cur); const ui = new UI(host); host.applySettings();
  const buzz = (ms: number | number[]) => { if (s.set.haptic) navigator.vibrate?.(ms); }, near = (e: { x?: number; z?: number }) => e.x === undefined || Math.hypot(e.x - sim.player.x, e.z! - sim.player.z) < 7;
  const hear = (e: Ev) => {
    switch (e.e) {
      case 'gain': sound.sfx('cash', Math.log10(1 + e.n / sim.def.scale) * 2.4); ui.bump(); break; case 'built': sound.sfx('built'); buzz([12, 40, 20]); quiet = 0; if (s.tut < 2 && s.biz[s.cur].done.length >= 2) s.tut = 2; break; case 'grow': sound.sfx('grow'); break; case 'sfx': if (near(e)) { const n = performance.now(); if (n - pickT > 420) pick = 0; pickT = n; sound.sfx(e.s, Math.min(9, pick++)); } break;
      case 'rush': sound.energy(e.on ? 2 : 1); if (e.on) { sound.sfx('rush'); } break; case 'truck': sound.sfx('truck'); break; case 'gift': sound.sfx('gift'); buzz(15); break; case 'pay': sound.sfx('pay', Math.floor(e.pad.paid / e.pad.need * 14)); break; case 'full': sound.sfx('full'); break; case 'batch': if (near(e.st)) sound.sfx('batch'); break; case 'vip': sound.sfx('vip'); ui.toast(ui.vip, 'Cliente VIP na loja!', 'Paga muito mais e deixa uma estrela', 't-purple'); break;
    }
  };
  /** The arrow appears while somebody is learning a shop, when they stop, or when a building can be paid for. */
  const guide = (dt: number) => {
    const built = s.biz[s.cur].done.length, p = sim.player; quiet = input.x || input.z ? Math.max(0, quiet - dt * 6) : quiet + dt; forced -= dt; if ((think -= dt) > 0) return; think = .25; if (s.tut === 0) { view.guide = null; ui.hand(true); ui.hint(null, 'Arraste o dedo em qualquer lugar para andar'); if (walked > 1.2) { s.tut = 1; ui.hand(false); } return; }
    const pad = sim.pads[0], rich = !!pad && s.money >= pad.need - pad.paid; padWait = rich ? padWait + .25 : 0; const learn = built < 2, help = learn || quiet > 14; let h: Hint | null = forced > 0 && pad ? { key: 'goal', x: pad.x, z: pad.z, y: .5, text: rich ? `Fique parado na marca para construir: ${pad.u.label}` : `Junte dinheiro para construir: ${pad.u.label}` } : suggest(sim, help);
    if (h && !help && forced <= 0 && built >= 6 && padWait < 8) h = null; if (h && h.key !== lastKey && cand !== h.key) { cand = h.key; if (hint) return; } cand = ''; hint = h; lastKey = h?.key ?? ''; const here = h && Math.hypot(h.x - p.x, h.z - p.z) < 1; view.guide = h && here && /^(pad|goal|work|cash)/.test(h.key) ? null : h; ui.hint(h && (help || forced > 0 || built < 4) ? h : null);
  };
  const frame = (t: number) => {
    requestAnimationFrame(frame); const real = Math.min(.1, Math.max(0, (t - last) / 1000)); last = t; input.update(); sim.input.x = ui.blocked || busy ? 0 : input.x; sim.input.z = ui.blocked || busy ? 0 : input.z; if (input.x || input.z) walked += real;
    for (let left = real; left > 1e-4;) { const dt = Math.min(.034, left); left -= dt; sim.update(dt); for (const e of sim.ev) { view.on(e); hear(e); } sim.ev.length = 0; } if (game.notices.length) for (const n of game.notices.splice(0)) { ui.notice(n); if (n.t === 'complete') view.celebrate(150); if (n.t === 'level') view.celebrate(30); }
    guide(real); view.update(real); stage.follow(sim.player.x, sim.player.z, real); stage.render(real); if ((hudT -= real) <= 0 || Math.abs(s.money - seen) > .5) { ui.tick(Math.max(real, .016)); seen = s.money; hudT = .1; } if ((saveT += real) > 5) { saveT = 0; save(++saves % 12 === 0); }
  };
  let seen = s.money; const back = () => { if (stale) return location.reload(); const o = game.offline(Date.now()); if (o && o.mins >= 2) ui.offline(o); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(true); sound.hush(true); } else { sound.hush(false); last = performance.now(); back(); } }); addEventListener('pagehide', () => save(true)); store.onForeign(() => { stale = true; if (!document.hidden) location.reload(); });
  addEventListener('resize', () => stage.resize()); addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e as InstallEvent; }); addEventListener('keydown', e => { if (e.key === 'Escape') ui.close(); });
  if (import.meta.env.DEV) Object.assign(window, { bora: { get sim() { return sim; }, get view() { return view; }, stage, game, ui, input, host, save, sound } });
  view.update(.016); stage.follow(sim.player.x, sim.player.z, .016); stage.render(.016); bar(1); requestAnimationFrame(frame); requestAnimationFrame(() => { $('splash').classList.add('bye'); setTimeout(() => $('splash').remove(), 600); document.title = 'Bora Abrir!'; document.body.dataset.ready = '1'; });
  back(); if (s.tut >= 2 && game.dailyReady(day())) setTimeout(() => ui.daily(day(), day(-1)), 700);
}
start().catch(e => { console.error(e); $('fail').hidden = false; });
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => 0); });
