import type { BusinessDef, StationDef } from '../types';
const table = (id: string, x: number, z: number): StationDef => ({ id, kind: 'table', model: 'table', x, z, seats: 2 });
const oven = (id: string, x: number): StationDef => ({ id, kind: 'producer', model: 'pizzaoven', x, z: 1.1, make: { in: { pizzaraw: 2 }, out: 'pizza', n: 2, time: 4, cap: 8, inCap: 6, aroma: true } });
const masa = (id: string, x: number): StationDef => ({ id, kind: 'producer', model: 'doughtable', x, z: 1, make: { out: 'masa', time: 1.8, cap: 8 } });
const mozza = (id: string, x: number): StationDef => ({ id, kind: 'producer', model: 'cheesefridge', x, z: 1, make: { out: 'mozza', time: 1.6, cap: 8 } });
const mount = (id: string, x: number): StationDef => ({ id, kind: 'producer', model: 'toppingtable', x, z: 1, make: { in: { masa: 1, mozza: 1 }, out: 'pizzaraw', time: 2, cap: 6, inCap: 5 } });
export const pizza: BusinessDef = {
  id: 'pizza', name: 'Forno di Bairro', kind: 'Pizzaria', emoji: '🍕', tagline: 'Lenha acesa e borda crocante', challenge: 'Cadeia de quatro etapas e entregas de moto', mode: 'counter', scale: 420, open: 650000,
  width: 12, depth: 13, door: 5.5, spawn: 4, dirty: 'trash',
  theme: { floorA: '#d9805a', floorB: '#c96d49', floor: 'tile', kitchenA: '#fff7ea', kitchenB: '#e4efdf', kitchenZ: 4.4, wall: '#ffe9c9', wallLow: '#37874a', trim: '#c9302c', accent: '#37874a', accent2: '#e8483f', sky: '#f7b58a', ground: '#a3c96a', uniform: '#37874a', hat: 'chef', counter: '#37874a', lamp: 'lamp', set: 'tratto', tempo: 96, key: 2 },
  roles: { cashier: 'Caixa', runner: 'Ajudante', cleaner: 'Faxineiro', cook: 'Pizzaiolo', manager: 'Gerente' },
  start: [masa('masa1', 1.3), mozza('mozza1', 4.1), mount('mount1', 6.9), oven('oven1', 9.8), { id: 'c1', kind: 'counter', model: 'counter3', x: 7.6, z: 5, holds: ['pizza', 'soda'], cap: 8 }, { id: 'bin', kind: 'bin', model: 'bin', x: .7, z: 3.3 }],
  unlocks: [
    { id: 't1', label: 'Mesa', cost: 90, x: 10.7, z: 7.4, add: table('t1', 10.7, 7.4) },
    { id: 'hcash1', label: 'Caixa', cost: 170, x: 5.2, z: 6.6, after: ['t1'], hire: { role: 'cashier', at: 'c1' } },
    { id: 'hrun1', label: 'Ajudante', cost: 300, x: 3.4, z: 3.4, after: ['hcash1'], hire: { role: 'runner' } },
    { id: 't2', label: 'Mesa', cost: 300, x: 10.7, z: 11, after: ['hcash1'], add: table('t2', 10.7, 11) },
    { id: 'hpizza', label: 'Pizzaiolo', cost: 500, x: 7.4, z: 3, after: ['hrun1'], hire: { role: 'cook', at: 'mount1' } },
    { id: 't3', label: 'Mesa', cost: 480, x: 2.4, z: 7.4, after: ['t2'], add: table('t3', 2.4, 7.4) },
    { id: 'hclean', label: 'Faxineiro', cost: 600, x: 2.4, z: 5, after: ['t3'], hire: { role: 'cleaner' } },
    { id: 'w18', label: 'Ampliar pizzaria', cost: 1000, x: 11.1, z: 3.8, after: ['hpizza', 'hclean'], grow: 18 },
    { id: 'oven2', label: 'Forno 2', cost: 1300, x: 13.4, z: 1.1, after: ['w18'], add: oven('oven2', 13.4) },
    { id: 'soda1', label: 'Bebidas', cost: 1100, x: 16.4, z: 1, after: ['w18'], add: { id: 'soda1', kind: 'producer', model: 'sodamachine', x: 16.4, z: 1, make: { out: 'soda', time: 1.6, cap: 8 } } },
    { id: 'hrun2', label: 'Ajudante', cost: 1600, x: 12, z: 3.8, after: ['oven2'], hire: { role: 'runner' } },
    { id: 't4', label: 'Mesa', cost: 1500, x: 13.5, z: 7.6, after: ['soda1'], add: table('t4', 13.5, 7.6) },
    { id: 'hpizza2', label: 'Forneiro', cost: 1900, x: 9, z: 3.2, after: ['hrun2'], hire: { role: 'cook', at: 'oven1' } },
    { id: 't5', label: 'Mesa', cost: 2100, x: 2.4, z: 11, after: ['t4'], add: table('t5', 2.4, 11) },
    { id: 'mgr', label: 'Gerente', cost: 560, x: 10.8, z: 3.6, after: ['hrun1'], hire: { role: 'manager' } },
    { id: 'desk', label: 'Escritório', cost: 2200, x: 16.8, z: 4.3, after: ['hpizza2', 't5', 'mgr'], add: { id: 'desk', kind: 'decor', model: 'managerdesk', x: 16.8, z: 4.3 } },
    { id: 'w24', label: 'Central de entregas', cost: 5000, x: 17.1, z: 8, after: ['desk'], grow: 24 },
    { id: 'box1', label: 'Embalagem', cost: 3300, x: 21, z: 7, after: ['w24'], add: { id: 'box1', kind: 'producer', model: 'boxtable', x: 21, z: 7, make: { in: { pizza: 1 }, out: 'pizzabox', time: 1.2, cap: 8, inCap: 6 } } },
    { id: 'moto', label: 'Entregas', cost: 4500, x: 20.4, z: 12.2, after: ['box1'], add: { id: 'moto', kind: 'counter', model: 'window3', x: 20.4, z: 12.2, vehicle: 'moto', auto: true, holds: ['pizzabox', 'soda'], cap: 10 } },
    { id: 'masa2', label: 'Bancada 2', cost: 5300, x: 19.2, z: 1, after: ['moto'], add: masa('masa2', 19.2) },
    { id: 'mount2', label: 'Montagem 2', cost: 6000, x: 21.7, z: 1, after: ['masa2'], add: mount('mount2', 21.7) },
    { id: 'hrun3', label: 'Ajudante', cost: 6500, x: 19, z: 4, after: ['masa2'], hire: { role: 'runner' } },
    { id: 't6', label: 'Mesa', cost: 6300, x: 16, z: 8.4, after: ['mount2'], add: table('t6', 16, 8.4) },
    { id: 'hrun4', label: 'Ajudante', cost: 8100, x: 18.6, z: 8.6, after: ['mount2', 'hrun3'], hire: { role: 'runner' } },
  ],
  decor: [
    { model: 'plantbush', x: .6, z: 12.4, s: .8 }, { model: 'menuboard', x: 4, z: 12.4, rot: .2 }, { model: 'lamp', x: 10.7, y: 2.5, z: 7.4 }, { model: 'lamp', x: 2.4, y: 2.5, z: 7.4 }, { model: 'lamp', x: 13.5, y: 2.5, z: 7.6, w: 18 }, { model: 'plantbig', x: 14, z: 12.2, w: 18 }, { model: 'plantbush', x: 23.3, z: 12.2, w: 24 }, { model: 'lamp', x: 20.5, y: 2.6, z: 5, w: 24 },
    { model: 'stringlight', x: 3, y: 3, z: 6.5 }, { model: 'stringlight', x: 9, y: 3, z: 6.5 }, { model: 'stringlight', x: 15, y: 3, z: 6.5, w: 18 },
  ],
};
