import type { BusinessDef, StationDef } from '../types';
const dog = (id: string, x: number): StationDef => ({ id, kind: 'producer', model: 'dogcart', x, z: 1.4, make: { out: 'hotdog', time: 2.3, cap: 6 } });
const table = (id: string, x: number, z: number): StationDef => ({ id, kind: 'table', model: 'plastictable', x, z, seats: 2, parasol: true });
/** The first business: a snack cart on the square, open air, short and cheap. It teaches the whole loop and pays for the first real shop. */
export const cart: BusinessDef = {
  id: 'cart', name: 'Dogão da Praça', kind: 'Carrinho de lanche', emoji: '🌭', tagline: 'Onde tudo começa', challenge: 'Carrinho, pastel e caldo de cana na calçada', mode: 'counter', scale: .6, open: 0, outdoor: 'street',
  width: 10, depth: 10, door: 5.6, spawn: 4, dirty: 'trash',
  theme: { floorA: '#f3e6cf', floorB: '#e7d3b4', floor: 'tile', kitchenA: '#e2d5c1', kitchenB: '#d3c3a9', kitchenZ: 3.2, wall: '#ffd9a8', wallLow: '#ff8f2e', trim: '#fff8ee', accent: '#ff8f2e', accent2: '#ffcb3d', sky: '#8fd8f7', ground: '#93cf66', uniform: '#ff8f2e', hat: 'cap', counter: '#ff8f2e', lamp: 'lamp', set: 'diner', tempo: 100, key: 2 },
  roles: { cashier: 'Atendente', runner: 'Ajudante', cleaner: 'Gari', cook: 'Chapeiro', manager: 'Gerente' },
  start: [dog('dog1', 2.6), { id: 'c1', kind: 'counter', model: 'cartbar', x: 3.3, z: 4.9, holds: ['hotdog', 'pastel', 'cana'], cap: 8 }, { id: 'bin', kind: 'bin', model: 'bin', x: .7, z: 6.6 }],
  unlocks: [
    { id: 't1', label: 'Mesinha', cost: 20, x: 8.4, z: 7, add: table('t1', 8.4, 7) },
    { id: 'pastel1', label: 'Pastel', cost: 55, x: 5.4, z: 1.4, after: ['t1'], add: { id: 'pastel1', kind: 'producer', model: 'pastelstand', x: 5.4, z: 1.4, make: { out: 'pastel', n: 2, time: 4, cap: 8 } } },
    { id: 'hcash1', label: 'Atendente', cost: 110, x: 5.6, z: 6.4, after: ['pastel1'], hire: { role: 'cashier', at: 'c1' } },
    { id: 'cana1', label: 'Caldo de cana', cost: 170, x: 8.2, z: 1.4, after: ['pastel1'], add: { id: 'cana1', kind: 'producer', model: 'canamill', x: 8.2, z: 1.4, make: { out: 'cana', time: 1.8, cap: 8 } } },
    { id: 'hrun1', label: 'Ajudante', cost: 230, x: 7, z: 3.6, after: ['hcash1'], hire: { role: 'runner' } },
    { id: 'mgr', label: 'Gerente', cost: 300, x: 9, z: 3.9, after: ['hrun1'], hire: { role: 'manager' } },
    { id: 'w14', label: 'Mais calçada', cost: 320, x: 9.1, z: 5, after: ['cana1', 'hrun1'], grow: 14 },
    { id: 't2', label: 'Mesinha', cost: 300, x: 12, z: 7, after: ['w14'], add: table('t2', 12, 7) },
    { id: 'dog2', label: 'Carrinho novo', cost: 420, x: 11.6, z: 1.4, after: ['w14'], add: dog('dog2', 11.6) },
    { id: 'hclean', label: 'Gari', cost: 420, x: 10.2, z: 8.8, after: ['t2'], hire: { role: 'cleaner' } },
    { id: 'hcook', label: 'Chapeiro', cost: 560, x: 3.8, z: 3.1, after: ['dog2'], hire: { role: 'cook', at: 'dog1' } },
    { id: 'hrun2', label: 'Ajudante', cost: 700, x: 10.6, z: 3.9, after: ['dog2'], hire: { role: 'runner' } },
  ],
  decor: [{ model: 'parasol', x: 8.4, z: 7, retired: true }, { model: 'menuboard', x: 7, z: 9.3, rot: .2 }, { model: 'parasol', x: 12, z: 7, w: 14, retired: true }, { model: 'plantbush', x: .7, z: 9.2 }, { model: 'plantbush', x: 13.3, z: 9.2, w: 14 }],
};
