/** Physical size of each station model and where products sit on it (local space, front = +z, origin on the floor). */
export interface Pile { x: number; y: number; z: number; nx?: number; nz?: number; dx?: number; dz?: number; s?: number; }
export interface Shape { foot: [number, number]; h: number; out?: Pile; in?: Pile[]; shelf?: { nx: number; rows: [number, number, number][]; w: number }; side?: boolean; label: string; /** where people sit, when it is not one on each side */ seats?: [number, number, number][]; /** centre and height of the table top, when it is not in the middle at .96 */ board?: [number, number, number]; }
const PI = Math.PI;
const top = (x: number, z = -.25, nz = 2, s = 1): Pile => ({ x, y: 1, z, nz, dz: .5, s });
const pal: Pile = { x: -.45, y: .18, z: -.3, nx: 3, nz: 2, dx: .46, dz: .58 };
const cook = (label: string, d = 1.6): Shape => ({ foot: [2, d], h: 1.5, out: top(.62), in: [{ x: .22, y: 1, z: .42, nx: 1, s: .8 }, { x: -.25, y: 1, z: .5, nx: 1, s: .8 }], label });
const big = (label: string, h = 2.1): Shape => ({ foot: [3.1, 1.6], h, side: true, in: [{ x: .78, y: .9, z: -.3, nz: 2, dz: .55, s: .9 }], out: { x: 1.25, y: .9, z: -.3, nz: 2, dz: .55 }, label });
const counter = (label: string, d = 1.2): Shape => ({ foot: [3.2, d], h: 1.1, label });
export const SHAPES: Record<string, Shape> = {
  grill: cook('Chapa'), fryer: cook('Fritadeira'), sodamachine: cook('Refrigerador de bebidas'), frappestation: cook('Liquidificador', 1.4),
  dogcart: { ...cook('Carrinho de lanche', 1.4), foot: [2.2, 1.4], out: top(.66, -.1) }, pastelstand: cook('Tacho de pastel', 1.4), canamill: cook('Moenda de cana', 1.4), cartbar: { foot: [2.8, 1.1], h: 1.1, label: 'Balcão' }, plastictable: { foot: [1.3, 2.9], h: 1, label: 'Mesinha' },
  kitrack: { foot: [2.1, 1.5], h: 1.9, out: { x: -.46, y: .42, z: .1, nx: 2, dx: .92 }, label: 'Depósito de praia' }, cococart: { ...cook('Carrinho de coco', 1.4), h: 2.2, out: top(.62, -.1) }, beachfryer: { ...cook('Fritadeira de porções'), h: 2.2 }, icechest: { foot: [1.6, 1.3], h: 1, out: { x: -.36, y: .74, z: -.2, nx: 2, nz: 2, dx: .72, dz: .5, s: .9 }, label: 'Caixa de gelo' },
  fishpan: { ...cook('Tacho de peixe'), h: 2.2 }, shrimppan: { ...cook('Tacho de camarão'), h: 2.2 }, picolecart: { ...cook('Carrinho de picolé', 1.4), h: 1.9, out: top(.55, -.1) },
  beachset: { foot: [2.7, 1.8], h: 2.3, board: [0, .58, .05], seats: [[-.84, -.05, 0], [.84, -.05, 0]], label: 'Guarda-sol' }, beachset4: { foot: [3.4, 2.9], h: 2.6, board: [0, .58, .62], seats: [[-.62, -.5, 0], [.62, -.5, 0], [-1.28, .72, PI / 2], [1.28, .72, -PI / 2]], label: 'Guarda-sol família' },
  pallet: { foot: [1.6, 1.5], h: .8, out: pal, label: 'Estoque' },
  mixer: { ...cook('Batedeira'), in: [{ x: .28, y: 1, z: -.4, nz: 1, s: .8 }], out: { x: .7, y: 1, z: .1, nz: 2, dz: .5, s: .9 } },
  cakestation: { ...cook('Confeitaria'), in: [{ x: .25, y: 1, z: .35, s: .75 }], out: { x: .68, y: 1, z: -.02, nz: 1, s: .9 } },
  donutfryer: { ...cook('Fritador de rosquinhas'), in: [{ x: .45, y: 1, z: .48, s: .7 }], out: { x: .72, y: 1, z: -.2, s: 1 } },
  bakeoven: big('Forno de padaria'), pizzaoven: { ...big('Forno a lenha', 2), foot: [3.1, 1.8] }, cheesefridge: { ...big('Geladeira de queijos'), out: { x: 1, y: .9, z: -.3, nz: 2, dz: .55 } }, roastoven: { ...big('Forno de assados', 1.8), in: [{ x: .72, y: .9, z: -.5, s: .75 }, { x: .72, y: .9, z: 0, s: .75 }, { x: .72, y: .9, z: .5, s: .8 }], out: { x: 1.25, y: .9, z: -.2, nz: 2, dz: .6, s: .95 } },
  grinder: cook('Moedor', 1.4), espresso: { ...cook('Máquina de espresso', 1.4), in: [{ x: .62, y: 1, z: -.38, s: .8 }], out: { x: .7, y: 1, z: .28, nz: 1 } }, wafflestation: { ...cook('Chapa de waffle', 1.4), out: { x: .5, y: 1, z: .1 , nx: 1, nz: 1 } },
  cakefridge: { foot: [2, 1.2], h: 2, out: { x: -.5, y: .72, z: .1, nx: 3, dx: .5 }, label: 'Vitrine de bolos' },
  doughtable: cook('Bancada de massa'), toppingtable: { ...cook('Montagem'), in: [{ x: .25, y: 1.02, z: .48, s: .7 }, { x: .76, y: 1.02, z: .48, s: .7 }], out: { x: .7, y: 1.12, z: -.2 } },
  boxtable: { ...cook('Embalagem', 1.4), in: [{ x: -.55, y: 1.25, z: -.2, s: .9 }], out: { x: .66, y: 1, z: .25 } },
  prepcounter: { ...cook('Preparo de legumes'), out: top(.62, -.2) }, juicer: cook('Bar de sucos'),
  chefstove: { foot: [3.1, 1.6], h: 1.3, side: true, in: [{ x: .76, y: .9, z: -.4, s: .85 }, { x: .76, y: .9, z: .25, s: .8 }], out: { x: 1.25, y: .9, z: -.3, nz: 2, dz: .6, s: .95 }, label: 'Fogão do chef' },
  stewstove: { foot: [3.1, 1.6], h: 1.3, side: true, in: [{ x: .76, y: .9, z: -.4, s: .85 }, { x: .76, y: .9, z: .25, s: .8 }], out: { x: 1.25, y: .9, z: -.3, nz: 2, dz: .6, s: .95 }, label: 'Fogão de ensopados' },
  sink: { foot: [2, 1.6], h: 1.1, in: [{ x: -.75, y: 1, z: .1 }], out: { x: .62, y: 1.12, z: .1 }, label: 'Pia' },
  counter3: counter('Balcão'), window3: counter('Janela de entregas', 1),
  breadshelf: { foot: [2, 1.2], h: 1.7, shelf: { nx: 4, w: 1.6, rows: [[.8, -.05, .2], [.3, .16, .2]] }, label: 'Prateleira' },
  pastrycase: { foot: [2, 1.1], h: 1.4, shelf: { nx: 4, w: 1.55, rows: [[.86, .05, 0], [.52, .2, 0]] }, label: 'Vitrine' },
  cakecase: { foot: [2, 1.2], h: 2, shelf: { nx: 3, w: 1.3, rows: [[1.28, 0, 0], [.72, .05, 0]] }, label: 'Vitrine de bolos' },
  gondola: { foot: [2, 1.1], h: 1.9, shelf: { nx: 5, w: 1.6, rows: [[1.34, -.2, 0], [.84, -.08, 0], [.3, .2, 0]] }, label: 'Gôndola' },
  coolercase: { foot: [2, 1.15], h: 2, shelf: { nx: 5, w: 1.55, rows: [[1.35, -.15, 0], [.87, -.08, 0], [.35, .2, 0]] }, label: 'Refrigerado' },
  producestand: { foot: [2, 1.2], h: 1.9, shelf: { nx: 3, w: 1.25, rows: [[.64, -.25, .12], [.58, .22, .12]] }, label: 'Banca de frutas' },
  checkout: { foot: [2.6, 1.1], h: 1.2, label: 'Caixa' }, selfcheckout: { foot: [.94, .84], h: 1.7, label: 'Autoatendimento' },
  table: { foot: [1.3, 2.9], h: 1, label: 'Mesa' }, table4: { foot: [2.9, 2.9], h: 1, label: 'Mesa grande' },
  bin: { foot: [.8, .8], h: .9, label: 'Lixeira' }, managerdesk: { foot: [1.7, .9], h: 1, label: 'Gerência' },
};
