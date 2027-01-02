import type { BusinessDef, StationDef } from '../types';
const table = (id: string, x: number, z: number): StationDef => ({ id, kind: 'table', model: 'table', x, z, seats: 2 });
const table4 = (id: string, x: number, z: number): StationDef => ({ id, kind: 'table', model: 'table4', x, z, seats: 4 });
const esp = (id: string, x: number): StationDef => ({ id, kind: 'producer', model: 'espresso', x, z: .9, make: { in: { beans: 1 }, out: 'coffee', n: 2, time: 2.6, cap: 6, inCap: 5 } });
export const cafe: BusinessDef = {
  id: 'cafe', name: 'Café Aroma', kind: 'Cafeteria', emoji: '☕', tagline: 'Conversa boa pede café', challenge: 'Serviço de mesa: cada pedido vai à cadeira certa', mode: 'table', scale: 85, open: 300000,
  width: 12, depth: 13, door: 6, spawn: 3.4, dirty: 'mugdirty',
  theme: { floorA: '#b97c50', floorB: '#a66a41', floor: 'herring', kitchenA: '#e7f3f0', kitchenB: '#bfe0da', kitchenZ: 3, wall: '#f6e7d3', wallLow: '#2fb0a5', trim: '#6d4630', accent: '#2fb0a5', accent2: '#ffb27a', sky: '#ffc9a3', ground: '#9ccc70', uniform: '#2f8f88', hat: 'beret', counter: '#2fb0a5', lamp: 'lampwood', set: 'wood', tempo: 76, key: 3 },
  roles: { waiter: 'Garçom', cook: 'Barista', cleaner: 'Auxiliar de limpeza', manager: 'Gerente', runner: 'Auxiliar de estoque' },
  start: [
    { id: 'grind', kind: 'producer', model: 'grinder', x: 1.9, z: .9, make: { out: 'beans', time: 1.6, cap: 6 } }, esp('esp1', 4.4),
    { id: 'sink', kind: 'producer', model: 'sink', x: 1, z: 4.3, rot: 1, make: { in: { mugdirty: 1 }, time: .8, inCap: 10 } }, table('t1', 5.2, 6.2), table('t2', 8.6, 6.2), { id: 'bin', kind: 'bin', model: 'bin', x: .7, z: 6.4 },
  ],
  unlocks: [
    { id: 't3', label: 'Mesa', cost: 80, x: 10.9, z: 6.2, add: table('t3', 10.9, 6.2) },
    { id: 'cakes', label: 'Vitrine de bolos', cost: 160, x: 6.9, z: .9, after: ['t3'], add: { id: 'cakes', kind: 'producer', model: 'cakefridge', x: 6.9, z: .9, make: { out: 'cakeslice', time: 2.2, cap: 6 } } },
    { id: 'hw1', label: 'Garçom', cost: 260, x: 7, z: 3.5, after: ['cakes'], hire: { role: 'waiter' } },
    { id: 't4', label: 'Mesa', cost: 260, x: 2.6, z: 10.3, after: ['cakes'], add: table('t4', 2.6, 10.3) },
    { id: 'hbar', label: 'Barista', cost: 450, x: 3.4, z: 2.7, after: ['hw1'], hire: { role: 'cook', at: 'esp1' } },
    { id: 'waf1', label: 'Waffles', cost: 600, x: 9.4, z: .9, after: ['hw1', 't4'], add: { id: 'waf1', kind: 'producer', model: 'wafflestation', x: 9.4, z: .9, make: { out: 'waffle', time: 3, cap: 5 } } },
    { id: 't5', label: 'Mesa', cost: 520, x: 9.8, z: 10.4, after: ['waf1'], add: table('t5', 9.8, 10.4) },
    { id: 'w18', label: 'Ampliar café', cost: 500, x: 11.1, z: 3.2, after: ['hbar', 't5'], grow: 18 },
    { id: 't6', label: 'Mesa grande', cost: 500, x: 14.6, z: 6.4, after: ['w18'], add: table4('t6', 14.6, 6.4) },
    { id: 'hclean', label: 'Auxiliar', cost: 550, x: 2.6, z: 7.4, after: ['w18'], hire: { role: 'cleaner' } },
    { id: 'esp2', label: 'Espresso 2', cost: 700, x: 12, z: .9, after: ['t6', 'hclean'], add: esp('esp2', 12) },
    { id: 'hw2', label: 'Garçom', cost: 750, x: 12.3, z: 3.5, after: ['esp2'], hire: { role: 'waiter' } },
    { id: 'fra1', label: 'Frappé', cost: 1000, x: 14.6, z: .9, after: ['hw2'], add: { id: 'fra1', kind: 'producer', model: 'frappestation', x: 14.6, z: .9, make: { in: { beans: 1 }, out: 'frappe', n: 1, time: 2.4, cap: 6, inCap: 5 } } },
    { id: 't7', label: 'Mesa grande', cost: 1000, x: 14, z: 10.6, after: ['fra1'], add: table4('t7', 14, 10.6) },
    { id: 'mgr', label: 'Gerente', cost: 400, x: 10.6, z: 3.5, after: ['hw1'], hire: { role: 'manager' } },
    { id: 'desk', label: 'Escritório', cost: 900, x: 17, z: 1.2, after: ['t7', 'mgr'], add: { id: 'desk', kind: 'decor', model: 'managerdesk', x: 17, z: 1.2 } },
    { id: 'w24', label: 'Jardim de inverno', cost: 1900, x: 17.2, z: 4.6, after: ['desk'], grow: 24 },
    { id: 't8', label: 'Mesa grande', cost: 1600, x: 19, z: 6, after: ['w24'], add: table4('t8', 19, 6) },
    { id: 'hw3', label: 'Garçom', cost: 1800, x: 17.1, z: 8.5, after: ['t8'], hire: { role: 'waiter' } },
    { id: 't9', label: 'Mesa grande', cost: 2100, x: 19, z: 10.4, after: ['t8'], add: table4('t9', 19, 10.4) },
    { id: 'cakes2', label: 'Vitrine de bolos', cost: 2100, x: 20, z: .9, after: ['hw3'], add: { id: 'cakes2', kind: 'producer', model: 'cakefridge', x: 20, z: .9, make: { out: 'cakeslice', time: 2.2, cap: 6 } } },
    { id: 't10', label: 'Mesa', cost: 2500, x: 22.6, z: 6, after: ['t9', 'cakes2'], add: table('t10', 22.6, 6) },
    { id: 't11', label: 'Mesa', cost: 2700, x: 22.6, z: 10.4, after: ['t10'], add: table('t11', 22.6, 10.4) },
    { id: 'hw4', label: 'Garçom', cost: 3300, x: 21, z: 3.4, after: ['t10'], hire: { role: 'waiter' } },
  ],
  decor: [
    { model: 'plantbig', x: .7, z: 12.2 }, { model: 'menuboard', x: 4.2, z: 12.3, rot: -.2 }, { model: 'lampwood', x: 5.2, y: 2.4, z: 6.2 }, { model: 'lampwood', x: 8.6, y: 2.4, z: 6.2 }, { model: 'lampwood', x: 10.9, y: 2.4, z: 6.2 }, { model: 'lampwood', x: 14.6, y: 2.5, z: 6.4, w: 18 }, { model: 'lampwood', x: 19, y: 2.5, z: 6, w: 24 },
    { model: 'plantbush', x: 11.4, z: 12.3 }, { model: 'plantbig', x: 16.9, z: 12.2, w: 18 }, { model: 'plantbig', x: 23.3, z: 1, w: 24 }, { model: 'plantbush', x: 23.3, z: 12.3, w: 24 }, { model: 'k:wall_shelf_kitchen_hooks_decorated', x: 4.4, y: 2.05, z: .1 },
  ],
};
