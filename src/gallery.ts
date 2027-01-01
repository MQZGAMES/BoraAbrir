// Dev-only contact sheet: gallery.html?set=r|f|c|b|k|custom|items|chars
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadAssets, kitNames, kit } from './gfx/assets';
import { uber } from './gfx/material';
const q = new URLSearchParams(location.search), set = q.get('set') ?? 'r', from = +(q.get('from') ?? 0), cols = +(q.get('cols') ?? 10), rows = +(q.get('rows') ?? 7);
await loadAssets(() => {});
const r = new THREE.WebGLRenderer({ antialias: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; document.body.append(r.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xdfe8ea); scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture; scene.environmentIntensity = .45;
const sun = new THREE.DirectionalLight(0xfff1d8, 2.4); sun.position.set(3, 8, 5); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xc9a98a, .9));
const cw = innerWidth / cols, ch = innerHeight / rows, cam = new THREE.OrthographicCamera(0, cols, 0, -rows * ch / cw, -100, 100);
if (set === 'chars') { const { Crowd, randomLook } = await import('./gfx/characters'); const k = new Crowd(), c2 = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, .1, 100); c2.position.set(5, 7, 12); c2.lookAt(0, .6, 0); k.begin(); const A = ['idle', 'walk', 'sit', 'eat', 'work', 'cheer', 'sad'] as const, H = ['cap', 'baker', 'visor', 'beret', 'chef', 'straw', 'headset', 'top', 'crown']; for (let i = 0; i < 27; i++) { const l = randomLook(i * 7919 + 3); if (i >= 18) { l.hat = H[i - 18]; l.hatColor = ['#e8483f', '#fff', '#37874a', '#2f8f88', '#fff', '#f4d08a', '#7ff0c0', '#22304f', '#ffc63a'][i - 18]; l.apron = i % 2 ? '#e8483f' : '#2fb0a5'; l.shirt = '#fff8ee'; } k.draw(l, { x: (i % 9 - 4) * 1.05, y: 0, z: (Math.floor(i / 9) - 1) * 1.9, yaw: .5, scale: 1, squash: 0, anim: i < 18 ? A[i % 7] : 'idle', phase: i * .9, t: i * .37, carry: i % 9 === 8 ? 3 : 0, run: 1, blink: 0, mood: i % 3 - 1, lean: 0, bag: i === 15, broom: i === 11 }); } k.end(); const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f2dcc0' })); fl.receiveShadow = true; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(k.group, fl); r.render(scene, c2); document.title = 'ready'; throw 0; }
if (set === 'wear') {
  const { Crowd, lookOf } = await import('./gfx/characters'), { WEAR, newLook, tryOn, setSex, HAIRCUTS } = await import('./data/wardrobe'); const k = new Crowd(40), c2 = new THREE.PerspectiveCamera(24, innerWidth / innerHeight, .1, 100); k.begin();
  const list = q.get('hair') ? HAIRCUTS.flatMap(h => (['m', 'f'] as const).map(s => ({ n: h.name, l: { ...setSex(newLook(), s), hair: h.id, hairC: s === 'f' ? 4 : 1, beard: s === 'f' ? 0 : 1 } }))) : WEAR.filter(w => !q.get('cat') || q.get('cat')!.split(',').includes(w.cat)).flatMap(w => (w.only ? ['m'] : ['m', 'f'] as const).map(s => ({ n: w.name, l: tryOn(setSex(newLook(), s as 'm'), w.id, s === 'f' ? 1 : 0) })));
  const back = q.get('back') ? Math.PI : 0, gx = 1.15, gz = 2.3; list.slice(from, from + cols * rows).forEach((e, i) => k.draw(lookOf(e.l, !!q.get('apron')), { x: (i % cols - (cols - 1) / 2) * gx, y: 0, z: (Math.floor(i / cols) - (rows - 1) / 2) * gz, yaw: back + (e.l.sex === 'f' ? .45 : -.3), scale: 1, squash: 0, anim: 'idle', phase: i, t: i * .37, carry: 0, run: 1, blink: 0, mood: 1, lean: 0 }));
  k.end(); scene.add(k.group); const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf0dcbc })); scene.add(f); const D = cols * gx / 2 / Math.tan(12 * Math.PI / 180) / c2.aspect * .92 + 2; c2.position.set(0, D * .5, D * .87); c2.lookAt(0, .5, 0); r.render(scene, c2); document.title = 'ready'; throw 'done';
}
const entries: [string, THREE.BufferGeometry][] = [];
if ('rfcbk'.includes(set)) for (const n of kitNames().filter(n => n[0] === set).sort()) entries.push([n, kit(n)]);
else { const m = await import('./gfx/models'); for (const [n, g] of m.gallery(set)) entries.push([n, g]); }
entries.slice(from, from + cols * rows).forEach(([n, g], i) => {
  const mesh = new THREE.Mesh(g, uber), b = g.boundingBox!, s = new THREE.Vector3(); b.getSize(s); const k = .74 / Math.max(s.x * .75 + s.z * .6, s.y * .8 + (s.x + s.z) * .3, .01), grp = new THREE.Group();
  mesh.position.copy(b.getCenter(new THREE.Vector3())).negate(); const spin = new THREE.Group(); spin.add(mesh); spin.rotation.set(.62, +(q.get('yaw') ?? .6), 0, 'XYZ'); grp.add(spin); grp.scale.setScalar(k);
  grp.position.set(i % cols + .5, -(Math.floor(i / cols) + .45) * ch / cw, 0); scene.add(grp);
  const l = document.createElement('div'); l.className = 'l'; l.textContent = n; l.style.left = (i % cols + .5) * cw + 'px'; l.style.top = (Math.floor(i / cols) + .88) * ch + 'px'; document.body.append(l);
});
r.render(scene, cam); document.title = 'ready ' + entries.length;
