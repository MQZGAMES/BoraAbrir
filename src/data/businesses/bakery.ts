import type { BusinessDef, StationDef } from '../types';
const oven = (id: string, x: number, out: string, time: number): StationDef => ({ id, kind: 'producer', model: 'bakeoven', x, z: 1, make: { in: { dough: 4 }, out, n: 4, time, cap: 8, inCap: 8, aroma: true } });
const shelf = (id: string, model: string, x: number, item: string, cap = 8): StationDef => ({ id, kind: 'shelf', model, x, z: 5.2, holds: [item], cap });
const flour = (id: string, x: number, z: number): StationDef => ({ id, kind: 'producer', model: 'pallet', x, z, make: { out: 'flour', n: 1, time: .9, cap: 12 } });
const mixer = (id: string, x: number): StationDef => ({ id, kind: 'producer', model: 'mixer', x, z: 1, make: { in: { flour: 1 }, out: 'dough', n: 2, time: 2.2, cap: 8, inCap: 5 } });
export const bakery: BusinessDef = {
  id: 'bakery', name: 'Pão Quentinho', kind: 'Padaria', emoji: '🥐', tagline: 'Cada fornada perfuma a rua', challenge: 'Cadeia farinha → massa → forno em fornadas', mode: 'shelf', scale: 4, open: 4500,
  width: 12, depth: 13, door: 2.8, spawn: 4.4,
  theme: { floorA: '#e9b983', floorB: '#d89f67', floor: 'wood', kitchenA: '#fff6e8', kitchenB: '#f1dcbf', kitchenZ: 3.6, wall: '#fff0d6', wallLow: '#c98a52', trim: '#8a5a37', accent: '#ff9838', accent2: '#8a5a37', sky: '#ffd9b0', ground: '#a7d36c', uniform: '#ff9838', hat: 'baker', counter: '#c98a52', lamp: 'lampwood', set: 'wood', tempo: 88, key: 5 },
  roles: { cashier: 'Caixa', runner: 'Repositor', cook: 'Padeiro', manager: 'Gerente' },
  start: [flour('flour1', 1.3, 1.1), mixer('mix1', 3.5), oven('oven1', 6.5, 'bread', 5), shelf('sbread', 'breadshelf', 2.2, 'bread'), { id: 'k1', kind: 'checkout', model: 'checkout', x: 9.3, z: 8.9, line: 'left' }, { id: 'bin', kind: 'bin', model: 'bin', x: .7, z: 3.3 }],
  unlocks: [
    { id: 'hcash1', label: 'Caixa', cost: 90, x: 7.2, z: 7.4, hire: { role: 'cashier', at: 'k1' } },
    { id: 'oven2', label: 'Forno de croissant', cost: 180, x: 9.9, z: 1, after: ['hcash1'], add: oven('oven2', 9.9, 'croissant', 6) },
    { id: 'scro', label: 'Vitrine', cost: 120, x: 4.9, z: 5.2, after: ['oven2'], add: shelf('scro', 'pastrycase', 4.9, 'croissant') },
    { id: 'hrun1', label: 'Repositor', cost: 320, x: 8.4, z: 3.3, after: ['scro'], hire: { role: 'runner' } },
    { id: 'w18', label: 'Ampliar padaria', cost: 490, x: 11.1, z: 4.2, after: ['hrun1'], grow: 18 },
    { id: 'cake1', label: 'Confeitaria', cost: 530, x: 13, z: 1, after: ['w18'], add: { id: 'cake1', kind: 'producer', model: 'cakestation', x: 13, z: 1, make: { in: { flour: 2 }, out: 'cake', time: 5, cap: 4, inCap: 6 } } },
    { id: 'scake', label: 'Vitrine de bolos', cost: 340, x: 7.6, z: 5.2, after: ['cake1'], add: shelf('scake', 'cakecase', 7.6, 'cake', 6) },
    { id: 'hbaker', label: 'Padeiro', cost: 680, x: 5.3, z: 3, after: ['scake'], hire: { role: 'cook', at: 'oven1' } },
    { id: 'flour2', label: 'Farinha extra', cost: 600, x: 15.2, z: 1.1, after: ['scake'], add: flour('flour2', 15.2, 1.1) },
    { id: 'hrun2', label: 'Repositor', cost: 900, x: 10.6, z: 3.4, after: ['hbaker', 'flour2'], hire: { role: 'runner' } },
    { id: 'k2', label: 'Caixa 2', cost: 1050, x: 15.4, z: 8.9, after: ['hrun2'], add: { id: 'k2', kind: 'checkout', model: 'checkout', x: 15.4, z: 8.9, line: 'left' } },
    { id: 'hcash2', label: 'Caixa', cost: 1150, x: 13.2, z: 7.4, after: ['k2'], hire: { role: 'cashier', at: 'k2' } },
    { id: 'sbread2', label: 'Prateleira', cost: 1300, x: 10.3, z: 5.2, after: ['k2'], add: shelf('sbread2', 'breadshelf', 10.3, 'bread') },
    { id: 'mgr', label: 'Gerente', cost: 480, x: 10.8, z: 3.4, after: ['hrun1'], hire: { role: 'manager' } },
    { id: 'desk', label: 'Escritório', cost: 1250, x: 16.8, z: 4, after: ['hcash2', 'sbread2', 'mgr'], add: { id: 'desk', kind: 'decor', model: 'managerdesk', x: 16.8, z: 4 } },
    { id: 'w24', label: 'Ala das rosquinhas', cost: 2700, x: 17.1, z: 6.4, after: ['desk'], grow: 24 },
    { id: 'mix2', label: 'Batedeira', cost: 2100, x: 18.6, z: 1, after: ['w24'], add: mixer('mix2', 18.6) },
    { id: 'donut1', label: 'Rosquinhas', cost: 2850, x: 21.2, z: 1, after: ['mix2'], add: { id: 'donut1', kind: 'producer', model: 'donutfryer', x: 21.2, z: 1, make: { in: { dough: 1 }, out: 'donut', n: 2, time: 2.6, cap: 8, inCap: 6 } } },
    { id: 'sdonut', label: 'Vitrine', cost: 1650, x: 20.2, z: 5.2, after: ['donut1'], add: shelf('sdonut', 'pastrycase', 20.2, 'donut', 10) },
    { id: 'hrun3', label: 'Repositor', cost: 3200, x: 19.8, z: 3.2, after: ['sdonut'], hire: { role: 'runner' } },
    { id: 'hconf', label: 'Confeiteiro', cost: 3500, x: 12.4, z: 3, after: ['sdonut'], hire: { role: 'cook', at: 'cake1' } },
    { id: 'scake2', label: 'Vitrine de bolos', cost: 3900, x: 13, z: 5.2, after: ['hrun3', 'hconf'], add: shelf('scake2', 'cakecase', 13, 'cake', 6) },
    { id: 'hrun4', label: 'Repositor', cost: 4500, x: 22.4, z: 7.5, after: ['scake2'], hire: { role: 'runner' } },
  ],
  decor: [
    { model: 'plantbush', x: .7, z: 12.2 }, { model: 'menuboard', x: 5, z: 12.4, rot: .3 },
    { model: 'plantbig', x: 11.3, z: 12.2 }, { model: 'plantbush', x: 17.2, z: 12.2, w: 18 }, { model: 'planter', x: 20.5, z: 11.5, w: 24 }, { model: 'k:wall_shelf_kitchen_hooks_decorated', x: 3.5, y: 1.95, z: .1 }, { model: 'k:wall_shelf_kitchen_hooks_decorated', x: 13, y: 1.95, z: .1, w: 18 },
  ],
};
