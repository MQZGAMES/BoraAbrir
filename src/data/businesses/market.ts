import type { BusinessDef, StationDef } from '../types';
const pallet = (id: string, x: number, item: string): StationDef => ({ id, kind: 'producer', model: 'pallet', x, z: 11.8, make: { out: item, n: 10, time: 1, cap: 14, truck: true } });
const shelf = (id: string, model: string, x: number, item: string, z = .9): StationDef => ({ id, kind: 'shelf', model, x, z, holds: [item], cap: model === 'producestand' ? 9 : 12 });
export const market: BusinessDef = {
  id: 'market', name: 'Mercado da Praça', kind: 'Mercadinho', emoji: '🛒', tagline: 'Gôndola cheia, carrinho cheio', challenge: 'Caminhão de entregas e sete corredores para abastecer', mode: 'shelf', scale: 18, open: 45000,
  width: 12, depth: 13, door: 8.8, spawn: 3.6, truck: { every: 20, x: 4 },
  theme: { floorA: '#f4f8fa', floorB: '#dfe9ee', floor: 'tile', kitchenA: '#d9dde2', kitchenB: '#c6ccd3', kitchenZ: 0, wall: '#dff3e2', wallLow: '#37874a', trim: '#ffffff', accent: '#58b65b', accent2: '#ffcb3d', sky: '#aee4f7', ground: '#9fd66f', uniform: '#37874a', hat: 'visor', counter: '#58b65b', lamp: 'lamp', set: 'diner', tempo: 112, key: 7 },
  roles: { cashier: 'Operador de caixa', runner: 'Repositor', cook: 'Estoquista', manager: 'Gerente' },
  start: [pallet('pfruit', 1.4, 'fruit'), pallet('pmilk', 3.5, 'milk'), shelf('sfruit', 'producestand', 1.6, 'fruit'), shelf('smilk', 'coolercase', 4.2, 'milk'), { id: 'k1', kind: 'checkout', model: 'checkout', x: 9.2, z: 6.6, line: 'left' }, { id: 'bin', kind: 'bin', model: 'bin', x: .7, z: 9.6 }],
  unlocks: [
    { id: 'hcash1', label: 'Operador', cost: 100, x: 7.2, z: 5, hire: { role: 'cashier', at: 'k1' } },
    { id: 'pcereal', label: 'Carga de cereal', cost: 130, x: 5.6, z: 11.8, after: ['hcash1'], add: pallet('pcereal', 5.6, 'cereal') },
    { id: 'scereal', label: 'Gôndola', cost: 130, x: 6.8, z: .9, after: ['pcereal'], add: shelf('scereal', 'gondola', 6.8, 'cereal') },
    { id: 'hrun1', label: 'Repositor', cost: 300, x: 3.4, z: 9.3, after: ['scereal'], hire: { role: 'runner' } },
    { id: 'w18', label: 'Ampliar mercado', cost: 600, x: 11.1, z: 3.6, after: ['hrun1'], grow: 18 },
    { id: 'pjuice', label: 'Carga de sucos', cost: 450, x: 12, z: 11.8, after: ['w18'], add: pallet('pjuice', 12, 'juice') },
    { id: 'sjuice', label: 'Refrigerado', cost: 450, x: 9.4, z: .9, after: ['pjuice'], add: shelf('sjuice', 'coolercase', 9.4, 'juice') },
    { id: 'hrun2', label: 'Repositor', cost: 800, x: 5.6, z: 9.3, after: ['sjuice'], hire: { role: 'runner' } },
    { id: 'pcheese', label: 'Carga de queijos', cost: 900, x: 14.1, z: 11.8, after: ['hrun2'], add: pallet('pcheese', 14.1, 'cheese') },
    { id: 'scheese', label: 'Refrigerado', cost: 800, x: 12, z: .9, after: ['pcheese'], add: shelf('scheese', 'coolercase', 12, 'cheese') },
    { id: 'k2', label: 'Caixa 2', cost: 1300, x: 15.4, z: 6.6, after: ['scheese'], add: { id: 'k2', kind: 'checkout', model: 'checkout', x: 15.4, z: 6.6, line: 'left' } },
    { id: 'hcash2', label: 'Operador', cost: 1300, x: 13.2, z: 5, after: ['k2'], hire: { role: 'cashier', at: 'k2' } },
    { id: 'psoap', label: 'Carga de limpeza', cost: 1600, x: 16.2, z: 11.8, after: ['hcash2'], add: pallet('psoap', 16.2, 'soap') },
    { id: 'ssoap', label: 'Gôndola', cost: 1500, x: 14.6, z: .9, after: ['psoap'], add: shelf('ssoap', 'gondola', 14.6, 'soap') },
    { id: 'mgr', label: 'Gerente', cost: 2500, x: 16.9, z: 3.7, after: ['ssoap'], add: { id: 'desk', kind: 'decor', model: 'managerdesk', x: 16.9, z: 3.7 }, hire: { role: 'manager', at: 'desk' } },
    { id: 'hrun3', label: 'Repositor', cost: 2600, x: 13.4, z: 9.4, after: ['ssoap'], hire: { role: 'runner' } },
    { id: 'w24', label: 'Ala expressa', cost: 4400, x: 17.1, z: 1.6, after: ['mgr', 'hrun3'], grow: 24 },
    { id: 'self1', label: 'Autoatendimento', cost: 3500, x: 19.8, z: 8, after: ['w24'], add: { id: 'self1', kind: 'checkout', model: 'selfcheckout', x: 19.8, z: 8, auto: true } },
    { id: 'self2', label: 'Autoatendimento', cost: 4000, x: 22, z: 8, after: ['self1'], add: { id: 'self2', kind: 'checkout', model: 'selfcheckout', x: 22, z: 8, auto: true } },
    { id: 'pbread', label: 'Carga de pães', cost: 4400, x: 18.3, z: 11.8, after: ['self1'], add: pallet('pbread', 18.3, 'bread') },
    { id: 'sbread', label: 'Cantinho do pão', cost: 4200, x: 19.4, z: .9, after: ['pbread'], add: shelf('sbread', 'breadshelf', 19.4, 'bread') },
    { id: 'sfruit2', label: 'Banca de frutas', cost: 5100, x: 22.2, z: .9, after: ['sbread'], add: shelf('sfruit2', 'producestand', 22.2, 'fruit') },
    { id: 'hrun4', label: 'Repositor', cost: 6100, x: 20.6, z: 9.9, after: ['sfruit2', 'self2'], hire: { role: 'runner' } },
    { id: 'hrun5', label: 'Repositor', cost: 7500, x: 21, z: 4, after: ['hrun4'], hire: { role: 'runner' } },
  ],
  decor: [
    { model: 'cart', x: 10.9, z: 11.9, rot: 1.57 }, { model: 'cart', x: 10.9, z: 11, rot: 1.57 }, { model: 'plantbush', x: 7.3, z: 12.4, s: .8 }, { model: 'plantbig', x: 23.3, z: 12.2, w: 24 },
  ],
};
