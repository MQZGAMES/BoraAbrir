// Dev-only: homes.html?id=flat&at=3,4&zoom=1&who=0&msg=1 shows one home furnished as it is delivered, with the list of misplaced pieces.
import { loadAssets } from './gfx/assets';
import { HomeView } from './gfx/homeview';
import { Icons } from './gfx/icons';
import { makeAtlas } from './gfx/sprites';
import { Stage } from './gfx/stage';
import { homeById } from './data/homes';
import { Game, newSave } from './sim/game';
import { HomeSim } from './sim/homesim';
const q = new URLSearchParams(location.search), id = q.get('id') ?? 'flat', h = homeById(id), at = (q.get('at') ?? `${h.W / 2},${h.D / 2}`).split(',').map(Number); await loadAssets(() => {});
const stage = new Stage(document.getElementById('c') as HTMLCanvasElement), icons = new Icons(stage.r, stage.env); makeAtlas(icons, 'sans-serif'); stage.setQuality('high'); const g = new Game(newSave(Date.now())), sim = new HomeSim(g, id, [at[0], at[1]]), view = new HomeView(sim, stage); stage.zoom = +(q.get('zoom') ?? 1); stage.view(.9 * +(q.get('zoom') ?? 1)); stage.snap(at[0], at[1]); if (q.get('who') === '0') view.crowd.group.visible = false;
for (let i = 0; i < 4; i++) { view.update(.3); stage.follow(at[0] + .25, at[1] + .25, .3); stage.render(.02); } if (q.get('msg')) document.getElementById('m')!.textContent = `${id} ${sim.site.items.length} pieces  ${stage.r.info.render.calls} calls  ${stage.r.info.render.triangles} tris\n` + sim.site.audit().join('\n');
Object.assign(window, { sim, view, stage }); document.title = 'ready'; document.body.dataset.ready = '1';
