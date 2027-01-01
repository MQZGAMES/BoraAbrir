import type { BusinessDef, StationDef } from '../types';
const stays = { item: 'kit', lasts: 4 }, family = { item: 'kit', lasts: 8 };
const shade = (id: string, x: number, z: number): StationDef => ({ id, kind: 'table', model: 'beachset', x, z, setup: stays });
const shade4 = (id: string, x: number, z: number): StationDef => ({ id, kind: 'table', model: 'beachset4', x, z, setup: family });
const coco = (id: string, x: number): StationDef => ({ id, kind: 'producer', model: 'cococart', x, z: .9, make: { out: 'coco', time: 1.8, cap: 6 } });
export const beach: BusinessDef = {
  id: 'beach', name: 'Barraca Pé na Areia', kind: 'Barraca de praia', emoji: '🏖️', tagline: 'Sombra, água de coco e porção quentinha', challenge: 'Monte cadeiras e guarda-sol, sirva na areia e receba também o aluguel', mode: 'table', scale: 8, open: 15000,
  width: 14, depth: 13, door: 7, spawn: 3.3, dirty: 'trash', outdoor: 'beach', again: .3,
  theme: { floorA: '#f7dfa9', floorB: '#efcf93', floor: 'sand', kitchenA: '#c98f5a', kitchenB: '#b97f4c', kitchenZ: 2.7, wall: '#fff3dc', wallLow: '#19a7b8', trim: '#8a5a36', accent: '#12a5b8', accent2: '#ffc63a', sky: '#9fe0f7', ground: '#f4dba6', uniform: '#ff7a3d', hat: 'straw', counter: '#12a5b8', lamp: 'lampwood', set: 'wood', tempo: 92, key: 7 },
  roles: { waiter: 'Garçom', cook: 'Cozinheiro', cleaner: 'Gari da praia', manager: 'Gerente', runner: 'Ajudante' },
  start: [
    { id: 'kits', kind: 'producer', model: 'kitrack', x: 1.4, z: .9, make: { out: 'kit', time: 1.2, cap: 6 } }, coco('coco1', 3.9),
    { id: 'fry1', kind: 'producer', model: 'beachfryer', x: 6.3, z: .9, make: { out: 'pfries', time: 2.6, cap: 5 } },
    shade('s1', 2.9, 5.9), shade('s2', 11.1, 5.9), { id: 'bin', kind: 'bin', model: 'bin', x: .6, z: 7.9 },
  ],
  unlocks: [
    { id: 's3', label: 'Guarda-sol', cost: 80, x: 7, z: 5.9, add: shade('s3', 7, 5.9) },
    { id: 'pic1', label: 'Picolé', cost: 150, x: 12.8, z: .9, after: ['s3'], add: { id: 'pic1', kind: 'producer', model: 'picolecart', x: 12.8, z: .9, make: { out: 'picole', time: 1.9, cap: 6 } } },
    { id: 'hr1', label: 'Ajudante', cost: 240, x: 4.9, z: 3.4, after: ['pic1'], hire: { role: 'runner' } },
    { id: 's4', label: 'Guarda-sol', cost: 260, x: 2.9, z: 10.3, after: ['pic1'], add: shade('s4', 2.9, 10.3) },
    { id: 'hw1', label: 'Garçom', cost: 430, x: 9, z: 3.4, after: ['hr1'], hire: { role: 'waiter' } },
    { id: 'ice1', label: 'Peixe fresco', cost: 300, x: 8.5, z: .9, after: ['hr1', 's4'], add: { id: 'ice1', kind: 'producer', model: 'icechest', x: 8.5, z: .9, make: { out: 'fish', time: 1.5, cap: 6 } } },
    { id: 'pan1', label: 'Isca de peixe', cost: 450, x: 10.5, z: .9, after: ['ice1'], add: { id: 'pan1', kind: 'producer', model: 'fishpan', x: 10.5, z: .9, make: { in: { fish: 1 }, out: 'pfish', n: 2, time: 3.2, cap: 6, inCap: 5 } } },
    { id: 's5', label: 'Guarda-sol', cost: 500, x: 11.1, z: 10.3, after: ['pan1'], add: shade('s5', 11.1, 10.3) },
    { id: 'hclean', label: 'Gari da praia', cost: 480, x: 4.9, z: 8.1, after: ['s5'], hire: { role: 'cleaner' } },
    { id: 'w20', label: 'Mais areia', cost: 600, x: 13.1, z: 3.4, after: ['hw1', 's5'], grow: 20 },
    { id: 'f1', label: 'Espaço família', cost: 600, x: 16.3, z: 5.9, after: ['w20'], add: shade4('f1', 16.3, 5.9) },
    { id: 'mgr', label: 'Gerente', cost: 450, x: 11, z: 3.4, after: ['hw1'], hire: { role: 'manager' } },
    { id: 'hw2', label: 'Garçom', cost: 800, x: 13.4, z: 3.4, after: ['f1'], hire: { role: 'waiter' } },
    { id: 'ice2', label: 'Camarão fresco', cost: 650, x: 15, z: .9, after: ['f1'], add: { id: 'ice2', kind: 'producer', model: 'icechest', x: 15, z: .9, make: { out: 'shrimp', time: 1.7, cap: 6 } } },
    { id: 'pan2', label: 'Camarão', cost: 1000, x: 17, z: .9, after: ['ice2'], add: { id: 'pan2', kind: 'producer', model: 'shrimppan', x: 17, z: .9, make: { in: { shrimp: 1 }, out: 'pshrimp', n: 2, time: 3.6, cap: 6, inCap: 5 } } },
    { id: 'f2', label: 'Espaço família', cost: 1100, x: 16.3, z: 10.3, after: ['pan2'], add: shade4('f2', 16.3, 10.3) },
    { id: 'hcook', label: 'Cozinheiro', cost: 1000, x: 12.2, z: 2.6, after: ['pan2', 'hw2'], hire: { role: 'cook', at: 'pan1' } },
    { id: 'desk', label: 'Escritório', cost: 1000, x: 19, z: 1.2, after: ['f2', 'mgr'], add: { id: 'desk', kind: 'decor', model: 'managerdesk', x: 19, z: 1.2 } },
    { id: 'w26', label: 'Praia inteira', cost: 2000, x: 19.2, z: 4.4, after: ['desk'], grow: 26 },
    { id: 'f3', label: 'Espaço família', cost: 1700, x: 20.7, z: 5.9, after: ['w26'], add: shade4('f3', 20.7, 5.9) },
    { id: 'hw3', label: 'Garçom', cost: 1900, x: 18.5, z: 3.4, after: ['f3'], hire: { role: 'waiter' } },
    { id: 'bar1', label: 'Bar de sucos', cost: 2000, x: 21.6, z: .9, after: ['f3'], add: { id: 'bar1', kind: 'producer', model: 'juicer', x: 21.6, z: .9, make: { out: 'juice', time: 2, cap: 6 } } },
    { id: 'f4', label: 'Espaço família', cost: 2300, x: 20.7, z: 10.3, after: ['hw3'], add: shade4('f4', 20.7, 10.3) },
    { id: 'coco2', label: 'Carrinho de coco', cost: 2200, x: 24.2, z: .9, after: ['bar1'], add: coco('coco2', 24.2) },
    { id: 's6', label: 'Guarda-sol', cost: 2600, x: 24.4, z: 5.9, after: ['f4'], add: shade('s6', 24.4, 5.9) },
    { id: 'hr2', label: 'Ajudante', cost: 2800, x: 22.9, z: 3.4, after: ['f4', 'coco2'], hire: { role: 'runner' } },
    { id: 's7', label: 'Guarda-sol', cost: 2900, x: 24.4, z: 10.3, after: ['s6'], add: shade('s7', 24.4, 10.3) },
  ],
  decor: [
    { model: 'surfboards', x: -1.1, z: 3.6, rot: 1.2 }, { model: 'lifebuoy', x: 13.6, z: 12.3, rot: -.3 }, { model: 'sandcastle', x: 1, z: 12.3, s: .8 }, { model: 'ball', x: 5, z: 12.2, s: .9 },
  ],
};
