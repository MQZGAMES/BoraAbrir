import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import { Sound } from './audio';
import { BUSINESSES, bizById } from './data/businesses';
import { BOUTIQUE, BOUTIQUE_NAME, lotById } from './data/city';
import { loadAssets } from './gfx/assets';
import { lookOf } from './gfx/characters';
import { Cityscape, SHOP_THEME } from './gfx/cityscape';
import { CityView } from './gfx/cityview';
import { Icons } from './gfx/icons';
import { makeAtlas } from './gfx/sprites';
import { Stage } from './gfx/stage';
import { Studio } from './gfx/studio';
import { ShopView, uniformOf } from './gfx/view';
import { suggest, type Hint } from './guide';
import { Input } from './input';
import { CitySim, type CityEv } from './sim/city';
import { Cloud } from './cloud/sync';
import { Game, cleanName, newSave, type Save } from './sim/game';
import { newLook, setSex } from './data/wardrobe';
import { Sim, type Ev } from './sim/sim';
import { store } from './store';
import { Title } from './ui/title';
import { UI, type Host } from './ui/ui';

const FONT = '"Baloo 2"', $ = (id: string) => document.getElementById(id)!, bar = (k: number) => { $('load').style.transform = `scaleX(${k})`; }, TOWN = { name: 'Centro da cidade', color: '#3f9fd8', theme: { tempo: 106, key: 5 } };
interface InstallEvent extends Event { prompt(): Promise<void>; }

const wait = (ms: number) => new Promise<'late'>(r => setTimeout(() => r('late'), ms));

async function start() {
  // While the models load, GitHub (if connected) brings what other devices did. A slow network never holds the game for long.
  store.migrate(Date.now()); let id = store.now, picked: Save | null = null; const told = store.told(), cloud = new Cloud({ ids: () => store.ids(), read: store.raw, write: store.putRaw, remove: k => store.remove(k), get: store.note, set: store.putNote, phone: matchMedia('(pointer:coarse)').matches }); if (id) cloud.open(id); const first = cloud.on ? cloud.sync() : null, limit = wait(6000);
  await Promise.all([loadAssets(k => bar(.1 + k * .6)), ...[600, 700, 800].map(w => document.fonts.load(`${w} 40px ${FONT}`, 'Aç1'))]); bar(.78); await new Promise(r => setTimeout(r));
  const stage = new Stage($('c') as HTMLCanvasElement), icons = new Icons(stage.r, stage.env), sound = new Sound(); stage.onEnv = t => { icons.env = t; }; makeAtlas(icons, FONT); bar(.92); await new Promise(r => setTimeout(r));
  let fresh = told === 'take', frozen = false, stale = false, paused = false; if (id && first) fresh = await Promise.race([first, limit]) === 'take' || fresh; if (!store.ids().includes(id)) id = '';
  const title = id ? null : new Title(cloud, icons, sound); if (title) { const p = title.open(told === 'gone' ? 'Este jogador foi apagado em outro aparelho.' : ''); bar(1); $('splash').classList.add('bye'); [id, picked] = await p; store.now = id; cloud.open(id); await new Promise(r => setTimeout(r, 40)); }
  const restart = (why: 'take' | 'gone') => { frozen = true; cloud.stop(); store.tell(why); location.reload(); }; cloud.onTake = () => restart('take'); cloud.onGone = () => restart('gone');
  const now = Date.now(), game = new Game(store.raw(id) ? store.load(id, now) : picked ?? newSave(now)), s = game.s;
  // Exactly one of these three places is alive at a time; the buildings of the town are kept between visits.
  let sim: Sim | null = null, shop: ShopView | null = null, city: CitySim | null = null, town: CityView | null = null, studio: Studio | null = null, scape: Cityscape | null = null;
  let install: InstallEvent | null = null, busy = false, target = '', quiet = 0, hint: Hint | null = null, lastKey = '', cand = '', forced = 0, think = 0, hudT = 0, saveT = 0, saves = 0, walked = 0, padWait = 0, pick = 0, pickT = 0, last = performance.now();
  const clear = () => { shop?.dispose(); town?.dispose(); studio?.dispose(); sim = null; shop = null; city = null; town = null; studio = null; quiet = 0; lastKey = ''; hint = null; forced = 0; };
  /** A shop that is already running is never empty when you arrive: customers and staff get a short head start. */
  const warm = (sim: Sim) => { const b = game.b(); if (!b.served) return; const { x, z } = sim.player; for (let t = 0; t < 16; t += .05) { sim.update(.05); sim.ev.length = 0; } sim.player.x = x; sim.player.z = z; };
  const enter = (id: string) => { const d = bizById(id); clear(); target = ''; s.cur = id; s.where = 'shop'; game.fitMissions(); sim = new Sim(game, d); warm(sim); sim.enter(); stage.view(1); shop = new ShopView(sim, stage, icons, FONT); stage.snap(sim.player.x, sim.player.z); sound.play(d.theme); sound.energy(1); };
  const leave = () => { if (sim) { sim.persist(); s.where = 'city'; if (game.hasManager(s.cur)) game.bank(s.cur); } s.where = 'city'; };
  const outdoors = (from: string) => { leave(); clear(); scape ??= new Cityscape(icons, FONT); city = new CitySim(game, from); town = new CityView(city, stage, scape); stage.snap(city.player.x, city.player.z); sound.play(TOWN.theme); sound.energy(1); };
  const boutique = () => { leave(); clear(); studio = new Studio(stage, s.look, FONT); sound.play({ tempo: 96, key: 2 }); sound.energy(1); };
  const save = (backup = false) => { if (frozen || stale || paused) return; sim?.persist(); s.seen = Date.now(); if (store.save(id, s, backup)) cloud.note(s); };
  /** Every change of place happens behind a coloured curtain. */
  const swap = async (card: { name: string; color: string; img: string }, work: () => void, after?: () => void) => { if (busy) return; busy = true; save(); input.reset(); await ui.wipe(card, work); busy = false; save(true); after?.(); };
  const host: Host = {
    game, icons, sound, stage, cloud, get sim() { return sim; }, get city() { return city; }, get studio() { return studio; }, playerLook: () => lookOf(s.look), staffLook: (r, id = s.cur) => uniformOf(bizById(id).theme, r, 7),
    go: id => { if (id === BOUTIQUE) { void swap({ name: BOUTIQUE_NAME, color: SHOP_THEME.accent, img: icons.face('out' + JSON.stringify(s.look), lookOf(s.look, false), true, 170) }, boutique, () => ui.boutique()); return; } const d = bizById(id), fresh = !s.biz[id].done.length && !s.biz[id].served; void swap({ name: d.name, color: d.theme.accent, img: icons.url(game.sellable(id)[0] ?? 'burger', 170) }, () => enter(id), () => { if (fresh) ui.intro(d); }); },
    toCity: (from = studio ? BOUTIQUE : s.cur, to = '') => { void swap({ name: TOWN.name, color: TOWN.color, img: icons.face('out' + JSON.stringify(s.look), lookOf(s.look, false), true, 170) }, () => { outdoors(from); target = to === from ? '' : to; }); },
    guideTo: id => { target = id; const l = lotById(id); stage.look(l.door, l.front, 1.5, 1.05); },
    buyBiz: id => { if (!game.open(id)) return false; if (target === id) target = ''; town?.build(id); sound.sfx('grow'); buzz([15, 50, 25, 50, 40]); save(true); return true; },
    hire: id => { const u = game.hireManager(id); if (!u) return false; if (sim && id === s.cur) sim.build(u); else { town?.refresh(); const l = lotById(id); if (town) for (let x = l.door - 1; x <= l.door + 1; x += .5) town.confetti(x, 2.6, l.front + .8, 6); } save(true); return true; },
    refreshPlayer: () => { shop?.refreshPlayer(); town?.refreshPlayer(); }, focusGoal: () => { const p = sim?.pads[0]; if (p) { stage.look(p.x, p.z, 1.5, .92); forced = 7; } }, applySettings: () => { sound.volume(s.set.music, s.set.sfx); if (stage.quality !== s.set.quality) stage.setQuality(s.set.quality); },
    exportSave: () => { save(); return store.encode(s); }, importSave: code => { const n = store.decode(code, Date.now()); if (!n) return false; n.seen = Date.now(); n.name = s.name; store.save(id, n, true); frozen = true; cloud.note(n, true); cloud.stop(); location.reload(); return true; }, reset: () => { const n = newSave(Date.now(), s.name); n.look = setSex(newLook(), s.look.sex); n.set = s.set; frozen = true; store.save(id, n, true); cloud.note(n, true); cloud.stop(); location.reload(); }, rename: name => { s.name = cleanName(name) || s.name; save(true); }, change: () => { save(true); frozen = true; void Promise.race([cloud.flush(), wait(3000)]).then(() => { store.now = ''; cloud.stop(); location.reload(); }); }, save, canInstall: () => !!install, install: () => { void install?.prompt(); install = null; },
  };
  const input = new Input($('c'), k => { if (!studio) stage.zoomBy(k); }, () => sound.unlock()); if (s.where === 'city') outdoors(s.cur); else enter(s.cur); const ui = new UI(host); host.applySettings();
  const buzz = (ms: number | number[]) => { if (s.set.haptic) navigator.vibrate?.(ms); }, near = (sim: Sim, e: { x?: number; z?: number }) => e.x === undefined || Math.hypot(e.x - sim.player.x, e.z! - sim.player.z) < 7;
  const hear = (sim: Sim, e: Ev) => {
    switch (e.e) {
      case 'gain': sound.sfx('cash', Math.log10(1 + e.n / sim.def.scale) * 2.4); ui.bump(); break; case 'built': sound.sfx('built'); buzz([12, 40, 20]); quiet = 0; if (s.tut < 2 && s.biz[s.cur].done.length >= 2) s.tut = 2; break; case 'grow': sound.sfx('grow'); break; case 'sfx': if (near(sim, e)) { const n = performance.now(); if (n - pickT > 420) pick = 0; pickT = n; sound.sfx(e.s, Math.min(9, pick++)); } break;
      case 'rush': sound.energy(e.on ? 2 : 1); if (e.on) { sound.sfx('rush'); } break; case 'truck': sound.sfx('truck'); break; case 'pay': sound.sfx('pay', Math.floor(e.pad.paid / e.pad.need * 14)); break; case 'full': sound.sfx('full'); break; case 'batch': if (near(sim, e.st)) sound.sfx('batch'); break; case 'vip': sound.sfx('vip'); ui.toast(ui.vip, 'Cliente VIP chegou!', 'Paga muito mais e deixa uma estrela', 't-purple'); break;
      case 'setup': if (e.on) { sound.sfx('wear'); if (near(sim, e.st)) buzz(14); } break; case 'bank': if (e.n >= 1) ui.bump(); break; case 'exit': sound.sfx('open'); host.toCity(); break;
    }
  };
  const street = (e: CityEv) => { if (e.e === 'enter') { sound.sfx('open'); host.go(e.id); } if (e.e === 'till') { sound.sfx('cash', 5); ui.bump(); buzz(12); } if (e.e === 'honk') sound.sfx('truck'); if (e.e === 'bump') { sound.sfx('full'); buzz(25); } };
  const affordable = () => BUSINESSES.find(b => game.canOpen(b.id) && s.money >= b.open);
  /** The arrow appears while somebody is learning a shop, when they stop, or when a building can be paid for. */
  const guide = (sim: Sim, view: ShopView, dt: number) => {
    const built = s.biz[s.cur].done.length, p = sim.player; quiet = input.x || input.z ? Math.max(0, quiet - dt * 6) : quiet + dt; forced -= dt; if ((think -= dt) > 0) return; think = .25; if (s.tut === 0) { view.guide = null; ui.hand(true); ui.hint(null, 'Arraste o dedo em qualquer lugar para andar'); if (walked > 1.2) { s.tut = 1; ui.hand(false); } return; }
    if (s.tut === 2) { const b = affordable(); if (b) { s.tut = 3; sound.sfx('star'); ui.toast(ui.key, 'Você já pode ter outro negócio!', 'Saia pela porta e ande até um terreno à venda', 't-green'); } }
    const pad = sim.pads[0], rich = !!pad && s.money >= pad.need - pad.paid; padWait = rich ? padWait + .25 : 0; const learn = built < 2, help = learn || quiet > 14; let h: Hint | null = forced > 0 && pad ? { key: 'goal', x: pad.x, z: pad.z, y: .5, text: rich ? `Fique parado na marca para construir: ${pad.u.label}` : `Junte dinheiro para construir: ${pad.u.label}` } : suggest(sim, help);
    if (h && !help && forced <= 0 && built >= 6 && padWait < 8) h = null; if (h && h.key !== lastKey && cand !== h.key) { cand = h.key; if (hint) return; } cand = ''; hint = h; lastKey = h?.key ?? ''; const here = h && Math.hypot(h.x - p.x, h.z - p.z) < 1; view.guide = h && here && /^(pad|goal|work|cash)/.test(h.key) ? null : h; ui.hint(h && (help || forced > 0 || built < 4) ? h : null);
  };
  /** Outside, the arrow only shows a place the player asked for. */
  const lead = (city: CitySim, view: CityView, dt: number) => {
    if ((think -= dt) > 0) return; think = .25; ui.hand(false); if (target && city.near?.id === target) target = ''; const l = target ? lotById(target) : null; view.guide = l ? { x: l.door, z: l.front + 1.3, y: .8 } : null;
    ui.hint(null, l ? `Siga a seta até ${ui.place(target)}` : (s.stats.walked ?? 0) < 60 && !city.near ? 'Entre nas lojas pela porta. Terrenos com placa estão à venda.' : '');
  };
  const frame = (t: number) => {
    requestAnimationFrame(frame); const real = Math.min(.1, Math.max(0, (t - last) / 1000)); last = t; input.update(); const still = ui.blocked || busy, ix = still ? 0 : input.x, iz = still ? 0 : input.z; if (input.x || input.z) walked += real; const one = sim ?? city; if (one) { one.input.x = ix; one.input.z = iz; }
    if (sim && shop) { const now = sim, view = shop; for (let left = real; left > 1e-4;) { const dt = Math.min(.034, left); left -= dt; now.update(dt); for (const e of now.ev.splice(0)) { view.on(e); hear(now, e); } } guide(now, view, real); view.update(real); stage.follow(now.player.x, now.player.z, real); }
    else if (city && town) { const now = city, view = town; for (let left = real; left > 1e-4;) { const dt = Math.min(.034, left); left -= dt; now.update(dt); for (const e of now.ev.splice(0)) { view.on(e); street(e); } } lead(now, view, real); view.update(real); stage.follow(now.player.x, now.player.z, real); }
    else if (studio) { game.background(real); s.played += real; studio.update(real); stage.follow(0, 0, real); }
    if (game.notices.length) for (const n of game.notices.splice(0)) { ui.notice(n); const v = shop ?? town; if (n.t === 'complete') v?.celebrate(150); if (n.t === 'level') v?.celebrate(30); }
    if ((hudT -= real) <= 0 || Math.abs(s.money - seen) > .5) { ui.tick(Math.max(real, .016)); seen = s.money; hudT = .1; }
    // Menu pictures are photographed on this same canvas, so the scene is always drawn last.
    ui.pictures(); stage.render(real); if ((saveT += real) > 5) { saveT = 0; save(++saves % 12 === 0); }
  };
  let seen = s.money; const back = () => { if (stale) return location.reload(); const o = game.offline(Date.now()); if (o) ui.offline(o); };
  /** Back on the screen: another device may have played meanwhile, so nothing is saved here before looking. */
  let left = 0; const resume = async () => { if (stale) return location.reload(); if (cloud.on && Date.now() - left > 15_000 && !frozen) { paused = true; const v = await Promise.race([cloud.sync(), wait(5000)]); paused = false; if (frozen || v === 'take') return; } back(); };
  let asked = false; const news = () => { ui.cloud(); if (cloud.state !== 'split') asked = false; else if (!asked) { asked = true; ui.chooseSave(); } }; cloud.onChange = news; news(); addEventListener('online', () => cloud.wake());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { left = Date.now(); save(true); cloud.flush(); sound.hush(true); } else { sound.hush(false); last = performance.now(); void resume(); } }); addEventListener('pagehide', () => { save(true); cloud.flush(); }); store.onForeign(id, () => { stale = true; cloud.stop(); if (!document.hidden) location.reload(); });
  addEventListener('resize', () => { stage.resize(); ui.layout(); }); addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e as InstallEvent; }); addEventListener('keydown', e => { if (e.key === 'Escape') ui.close(); });
  if (import.meta.env.DEV) Object.assign(window, { bora: { get sim() { return sim; }, get view() { return shop ?? town ?? studio; }, get city() { return city; }, stage, game, ui, input, host, save, sound } });
  const me = (sim ?? city)! as { player: { x: number; z: number } }; ((shop ?? town) as unknown as CityView).update(.016); stage.follow(me.player.x, me.player.z, .016); stage.render(.016); bar(1); requestAnimationFrame(frame); requestAnimationFrame(() => { title?.close(); $('splash').classList.add('bye'); setTimeout(() => $('splash').remove(), 600); document.title = 'Bora Abrir!'; document.body.dataset.ready = '1'; if (fresh) ui.toast(ui.cloudIcon, 'Progresso atualizado', 'Continuando de onde você parou no outro aparelho', 't-blue'); }); back();
}
start().catch(e => { console.error(e); document.getElementById('title')?.remove(); $('splash')?.classList.remove('bye'); $('fail').hidden = false; });
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => 0); });
