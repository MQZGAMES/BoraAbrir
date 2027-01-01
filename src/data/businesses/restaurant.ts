import type { BusinessDef, StationDef } from '../types';
const table = (id: string, x: number, z: number): StationDef => ({ id, kind: 'table', model: 'table', x, z, seats: 2 });
const table4 = (id: string, x: number, z: number): StationDef => ({ id, kind: 'table', model: 'table4', x, z, seats: 4 });
const sink = (id: string, z: number): StationDef => ({ id, kind: 'producer', model: 'sink', x: 1, z, rot: 1, make: { in: { platedirty: 1 }, out: 'plate', time: 1.1, cap: 10, inCap: 10, regen: 1.3 } });
const steak = (id: string, x: number): StationDef => ({ id, kind: 'producer', model: 'chefstove', x, z: 1, make: { in: { meat: 1, plate: 1 }, out: 'steakdish', time: 3, cap: 6, inCap: 7 } });
export const restaurant: BusinessDef = {
  id: 'restaurant', name: 'Bistrô Imperial', kind: 'Restaurante', emoji: '🍽️', tagline: 'Alta cozinha, casa cheia', challenge: 'Pratos que voltam da mesa para a pia e clientes VIP', mode: 'table', scale: 2200, open: 12000000,
  width: 12, depth: 13, door: 6, spawn: 3.4, dirty: 'platedirty',
  theme: { floorA: '#6c3f4b', floorB: '#7d4a56', floor: 'herring', kitchenA: '#eef1f6', kitchenB: '#c9d1e0', kitchenZ: 3.4, wall: '#f2e2c6', wallLow: '#2c3e68', trim: '#ffc63a', accent: '#2c3e68', accent2: '#ffc63a', sky: '#8f8fd8', ground: '#7fb673', uniform: '#2c3e68', hat: 'chef', counter: '#2c3e68', lamp: 'lampwood', set: 'fine', tempo: 70, key: 9 },
  roles: { waiter: 'Garçom', runner: 'Ajudante de cozinha', cook: 'Chef', cleaner: 'Auxiliar', manager: 'Maître' },
  start: [
    sink('sink1', 4.6), { id: 'meat1', kind: 'producer', model: 'pallet', x: 1.2, z: 1.1, make: { out: 'meat', time: 1.4, cap: 10 } }, steak('steak1', 4),
    table('t1', 5.2, 6.4), table('t2', 8.2, 6.4), { id: 'bin', kind: 'bin', model: 'bin', x: .7, z: 6.6 },
  ],
  unlocks: [
    { id: 't3', label: 'Mesa', cost: 90, x: 10.8, z: 6.4, add: table('t3', 10.8, 6.4) },
    { id: 'hw1', label: 'Garçom', cost: 180, x: 7, z: 3.7, after: ['t3'], hire: { role: 'waiter' } },
    { id: 'prep1', label: 'Legumes', cost: 200, x: 6.9, z: 1, after: ['hw1'], add: { id: 'prep1', kind: 'producer', model: 'prepcounter', x: 6.9, z: 1, make: { out: 'veggies', time: 1.6, cap: 6 } } },
    { id: 'stew1', label: 'Ensopado', cost: 320, x: 9.8, z: 1, after: ['prep1'], add: { id: 'stew1', kind: 'producer', model: 'stewstove', x: 9.8, z: 1, make: { in: { veggies: 1, plate: 1 }, out: 'stewdish', n: 1, time: 2.4, cap: 6, inCap: 7 } } },
    { id: 'hrun1', label: 'Ajudante', cost: 480, x: 3.2, z: 3.4, after: ['stew1'], hire: { role: 'runner' } },
    { id: 't4', label: 'Mesa', cost: 480, x: 2.8, z: 10.4, after: ['stew1'], add: table('t4', 2.8, 10.4) },
    { id: 'hchef1', label: 'Chef', cost: 700, x: 4.8, z: 3, after: ['hrun1'], hire: { role: 'cook', at: 'steak1' } },
    { id: 't5', label: 'Mesa', cost: 700, x: 9.6, z: 10.4, after: ['t4'], add: table('t5', 9.6, 10.4) },
    { id: 'w18', label: 'Ampliar salão', cost: 800, x: 11.1, z: 3.6, after: ['hchef1', 't5'], grow: 18 },
    { id: 'roast1', label: 'Assados', cost: 1050, x: 13.4, z: 1, after: ['w18'], add: { id: 'roast1', kind: 'producer', model: 'roastoven', x: 13.4, z: 1, make: { in: { meat: 1, veggies: 1, plate: 1 }, out: 'dinnerdish', time: 4, cap: 6, inCap: 7 } } },
    { id: 't6', label: 'Mesa grande', cost: 950, x: 14.8, z: 6.4, after: ['w18'], add: table4('t6', 14.8, 6.4) },
    { id: 'hw2', label: 'Garçom', cost: 1200, x: 12.6, z: 3.8, after: ['roast1'], hire: { role: 'waiter' } },
    { id: 'hclean', label: 'Auxiliar', cost: 1200, x: 3, z: 7.6, after: ['t6'], hire: { role: 'cleaner' } },
    { id: 'meat2', label: 'Câmara fria', cost: 1250, x: 16.6, z: 1.1, after: ['hw2'], add: { id: 'meat2', kind: 'producer', model: 'pallet', x: 16.6, z: 1.1, make: { out: 'meat', time: 1.4, cap: 10 } } },
    { id: 't7', label: 'Mesa grande', cost: 1650, x: 14, z: 10.6, after: ['hclean'], add: table4('t7', 14, 10.6) },
    { id: 'hrun2', label: 'Ajudante', cost: 1800, x: 10.6, z: 3.6, after: ['meat2'], hire: { role: 'runner' } },
    { id: 'mgr', label: 'Maître', cost: 560, x: 10.4, z: 3.6, after: ['hrun1'], hire: { role: 'manager' } },
    { id: 'desk', label: 'Escritório', cost: 1600, x: 16.9, z: 3.6, after: ['t7', 'hrun2', 'mgr'], add: { id: 'desk', kind: 'decor', model: 'managerdesk', x: 16.9, z: 3.6 } },
    { id: 'w24', label: 'Salão nobre', cost: 2100, x: 17.1, z: 9, after: ['desk'], grow: 24 },
    { id: 'steak2', label: 'Fogão 2', cost: 2650, x: 19.8, z: 1, after: ['w24'], add: steak('steak2', 19.8) },
    { id: 't8', label: 'Mesa nobre', cost: 2800, x: 19.2, z: 6.2, after: ['w24'], add: table4('t8', 19.2, 6.2) },
    { id: 'sink2', label: 'Pia 2', cost: 2350, x: 1, z: 8.9, after: ['t8'], add: sink('sink2', 8.9) },
    { id: 'hw3', label: 'Garçom', cost: 3550, x: 17, z: 11.4, after: ['t8'], hire: { role: 'waiter' } },
    { id: 't9', label: 'Mesa nobre', cost: 3700, x: 19.2, z: 10.5, after: ['hw3', 'steak2'], add: table4('t9', 19.2, 10.5) },
    { id: 'hchef2', label: 'Chef', cost: 4150, x: 14.6, z: 3, after: ['steak2'], hire: { role: 'cook', at: 'roast1' } },
    { id: 't10', label: 'Mesa', cost: 4150, x: 22.8, z: 6.2, after: ['t9'], add: table('t10', 22.8, 6.2) },
    { id: 't11', label: 'Mesa', cost: 4600, x: 22.8, z: 10.5, after: ['t10'], add: table('t11', 22.8, 10.5) },
    { id: 'hrun3', label: 'Ajudante', cost: 5200, x: 21.4, z: 3.6, after: ['t10', 'hchef2'], hire: { role: 'runner' } },
  ],
  decor: [
    { model: 'plantbig', x: .7, z: 12.3 }, { model: 'plantbig', x: 11.4, z: 12.3 }, { model: 'lampwood', x: 5.2, y: 2.4, z: 6.4 }, { model: 'lampwood', x: 8.2, y: 2.4, z: 6.4 }, { model: 'lampwood', x: 10.8, y: 2.4, z: 6.4 }, { model: 'lampwood', x: 14.8, y: 2.5, z: 6.4, w: 18 }, { model: 'lampwood', x: 19.2, y: 2.5, z: 6.2, w: 24 }, { model: 'plantbush', x: 17.3, z: 12.4, w: 18, s: .8 }, { model: 'plantbig', x: 23.3, z: .8, w: 24 },
  ],
};
