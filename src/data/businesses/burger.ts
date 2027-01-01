import type { BusinessDef, StationDef } from '../types';
const grill = (id: string, x: number): StationDef => ({ id, kind: 'producer', model: 'grill', x, z: 1, make: { out: 'burger', time: 2.2, cap: 8 } });
const fryer = (id: string, x: number): StationDef => ({ id, kind: 'producer', model: 'fryer', x, z: 1, make: { out: 'fries', n: 2, time: 4.2, cap: 8 } });
const table = (id: string, x: number, z: number): StationDef => ({ id, kind: 'table', model: 'table', x, z, seats: 2 });
const SELL = ['burger', 'fries', 'soda', 'frappe'];
export const burger: BusinessDef = {
  id: 'burger', name: 'Smash da Esquina', kind: 'Hamburgueria', emoji: '🍔', tagline: 'Chapa quente, fila andando', challenge: 'Fila no balcão, mesas para limpar e drive-thru', mode: 'counter', scale: 1, open: 600,
  width: 12, depth: 13, door: 5.5, spawn: 4.2, dirty: 'trash',
  theme: { floorA: '#fff1dc', floorB: '#f4c9a0', floor: 'check', kitchenA: '#e9eef2', kitchenB: '#c9d3dc', kitchenZ: 4.4, wall: '#ffd9a8', wallLow: '#e8483f', trim: '#fff8ee', accent: '#e8483f', accent2: '#ffcb3d', sky: '#9bdcf5', ground: '#9fd66f', uniform: '#e8483f', hat: 'cap', counter: '#e8483f', lamp: 'lamp', set: 'diner', tempo: 104, key: 0 },
  roles: { cashier: 'Caixa', runner: 'Ajudante', cleaner: 'Faxineiro', cook: 'Chapeiro', manager: 'Gerente' },
  start: [grill('grill1', 2.6), { id: 'c1', kind: 'counter', model: 'counter3', x: 3.4, z: 5, holds: SELL, cap: 8 }, { id: 'bin', kind: 'bin', model: 'bin', x: .7, z: 3.2 }],
  unlocks: [
    { id: 't1', label: 'Mesa', cost: 22, x: 10.6, z: 7.2, add: table('t1', 10.6, 7.2) },
    { id: 'grill2', label: 'Chapa nova', cost: 50, x: 5, z: 1, after: ['t1'], add: grill('grill2', 5) },
    { id: 'fryer1', label: 'Fritadeira', cost: 90, x: 7.4, z: 1, after: ['grill2'], add: fryer('fryer1', 7.4) },
    { id: 'hcash1', label: 'Caixa', cost: 180, x: 5.5, z: 6.6, after: ['fryer1'], hire: { role: 'cashier', at: 'c1' } },
    { id: 't2', label: 'Mesa', cost: 200, x: 10.6, z: 11, after: ['fryer1'], add: table('t2', 10.6, 11) },
    { id: 'hrun1', label: 'Ajudante', cost: 320, x: 8.6, z: 3.3, after: ['hcash1'], hire: { role: 'runner' } },
    { id: 'hclean', label: 'Faxineiro', cost: 380, x: 8.4, z: 9.4, after: ['t2'], hire: { role: 'cleaner' } },
    { id: 'soda1', label: 'Bebidas', cost: 520, x: 9.8, z: 1, after: ['hrun1'], add: { id: 'soda1', kind: 'producer', model: 'sodamachine', x: 9.8, z: 1, make: { out: 'soda', time: 1.6, cap: 8 } } },
    { id: 'w18', label: 'Ampliar salão', cost: 560, x: 11, z: 4, after: ['soda1', 'hclean'], grow: 18 },
    { id: 't3', label: 'Mesa', cost: 500, x: 13.3, z: 7.2, after: ['w18'], add: table('t3', 13.3, 7.2) },
    { id: 'c2', label: 'Balcão 2', cost: 680, x: 7.6, z: 5, after: ['w18'], add: { id: 'c2', kind: 'counter', model: 'counter3', x: 7.6, z: 5, holds: SELL, cap: 8 } },
    { id: 'hcash2', label: 'Caixa', cost: 740, x: 9.9, z: 4, after: ['c2'], hire: { role: 'cashier', at: 'c2' } },
    { id: 't4', label: 'Mesa', cost: 740, x: 13.3, z: 11, after: ['t3'], add: table('t4', 13.3, 11) },
    { id: 'hcook', label: 'Chapeiro', cost: 990, x: 3.8, z: 2.9, after: ['hcash2'], hire: { role: 'cook', at: 'grill1' } },
    { id: 'grill3', label: 'Chapa nova', cost: 1200, x: 12.2, z: 1, after: ['hcash2'], add: grill('grill3', 12.2) },
    { id: 'hrun2', label: 'Ajudante', cost: 1350, x: 13.4, z: 3.3, after: ['grill3'], hire: { role: 'runner' } },
    { id: 'shake', label: 'Milk-shake', cost: 1650, x: 14.6, z: 1, after: ['hrun2', 't4'], add: { id: 'shake', kind: 'producer', model: 'frappestation', x: 14.6, z: .9, make: { out: 'frappe', time: 3, cap: 6 } } },
    { id: 'mgr', label: 'Gerente', cost: 450, x: 10.9, z: 3.4, after: ['hrun1'], hire: { role: 'manager' } },
    { id: 'desk', label: 'Escritório', cost: 1400, x: 16.8, z: 4.1, after: ['shake', 'mgr'], add: { id: 'desk', kind: 'decor', model: 'managerdesk', x: 16.8, z: 4.1 } },
    { id: 't5', label: 'Mesa', cost: 1750, x: 15.9, z: 7.6, after: ['shake'], add: table('t5', 15.9, 7.6) },
    { id: 't6', label: 'Mesa', cost: 2000, x: 15.9, z: 11, after: ['t5'], add: table('t6', 15.9, 11) },
    { id: 'w24', label: 'Ala drive-thru', cost: 3200, x: 17.1, z: 2.4, after: ['desk', 't6'], grow: 24 },
    { id: 'drive', label: 'Drive-thru', cost: 3400, x: 21, z: 12.2, after: ['w24'], add: { id: 'drive', kind: 'counter', model: 'window3', x: 21, z: 12.2, vehicle: 'car', auto: true, holds: ['burger', 'fries', 'soda'], cap: 12 } },
    { id: 'fryer2', label: 'Fritadeira', cost: 3600, x: 19.4, z: 1, after: ['drive'], add: fryer('fryer2', 19.4) },
    { id: 'grill4', label: 'Chapa nova', cost: 4000, x: 22, z: 1, after: ['drive'], add: grill('grill4', 22) },
    { id: 'hrun3', label: 'Ajudante', cost: 4700, x: 18.8, z: 8.6, after: ['fryer2'], hire: { role: 'runner' } },
    { id: 't7', label: 'Mesa da família', cost: 5300, x: 21.5, z: 6, after: ['grill4', 'hrun3'], add: { id: 't7', kind: 'table', model: 'table4', x: 21.5, z: 6, seats: 4 } },
  ],
  decor: [
    { model: 'plantbig', x: .6, z: 12.3 }, { model: 'menuboard', x: 8.2, z: 12.4, rot: .2 },
    { model: 'plantbush', x: 17.3, z: 12.3, w: 18 }, { model: 'plantbig', x: 23.3, z: 9, w: 24 }, { model: 'lamp', x: 10.6, y: 2.5, z: 7.2 }, { model: 'lamp', x: 13.3, y: 2.5, z: 7.2, w: 18 }, { model: 'lamp', x: 15.9, y: 2.5, z: 7.6, w: 18 }, { model: 'lamp', x: 21.5, y: 2.5, z: 6, w: 24 },
    { model: 'k:wall_shelf_kitchen_hooks_decorated', x: 7.4, y: 1.95, z: .1 },
  ],
};
