/**
 * Homes the player can buy. A plan is a list of rooms; walls, doors, windows, railings and the floor plan of the
 * brochure are derived from it. Rooms that share an id are one space. Metres; the back wall is z = 0, the exit is at z = D.
 */
import { STARTERS, type Start } from './starters';
export interface RoomDef { id: string; name: string; /** x0, z0, x1, z1 */ r: [number, number, number, number]; floor: string; wall?: string; out?: true; }
/** Item, x, z, eighths of a turn, colour. */
export type { Start } from './starters';
export interface HomeDef {
  id: string; name: string; kind: string; price: number; W: number; D: number; /** x of the exit */ door: number; /** building in the town */ at: string; /** storeys above the street; 0 stands on the ground */ up: number;
  blurb: string; tags: string[]; rooms: RoomDef[]; /** openings in the walls: x, z, width */ doors: [number, number, number][]; /** rooms without windows */ blind?: string[]; /** swimming pools: x0, z0, x1, z1 */ pools?: [number, number, number, number][];
  /** look of the outer walls, railings and trims */ skin: { outer: string; trim: string; rail: 'glass' | 'iron' | 'picket' | 'hedge' | 'wood' | 'stone'; view: 'city' | 'green' | 'sea' }; start: Start[];
}
const R = (id: string, name: string, x0: number, z0: number, x1: number, z1: number, floor: string, wall?: string): RoomDef => ({ id, name, r: [x0, z0, x1, z1], floor, wall });
const O = (id: string, name: string, x0: number, z0: number, x1: number, z1: number, floor: string): RoomDef => ({ id, name, r: [x0, z0, x1, z1], floor, out: true });

export const HOMES: HomeDef[] = [
  {
    id: 'flat', name: 'Flat Ipê', kind: 'Flat compacto', price: 0, W: 7, D: 6, door: 5.6, at: 'ipe', up: 2, blurb: 'Tudo à mão em um estúdio aconchegante, a poucos passos do seu primeiro carrinho.', tags: ['Estúdio', '1 banheiro'],
    rooms: [R('sala', 'Estúdio', 0, 0, 4.5, 6, 'pine', 'cream'), R('sala', 'Estúdio', 4.5, 2.5, 7, 6, 'pine', 'cream'), R('banho', 'Banheiro', 4.5, 0, 7, 2.5, 'mint', 'azul')], doors: [[5.25, 2.5, 1.2], [5.6, 6, 1.5]], blind: ['banho'],
    skin: { outer: '#f0b98c', trim: '#fff6e8', rail: 'iron', view: 'city' }, start: STARTERS.flat,
  },
  {
    id: 'conv', name: 'Apartamento Ipê 32', kind: 'Apartamento convencional', price: 9000, W: 10, D: 8, door: 2, at: 'ipe', up: 3, blurb: 'Quarto de verdade, cozinha separada e um cantinho para o escritório.', tags: ['1 quarto', 'Escritório', '1 banheiro'],
    rooms: [R('sala', 'Sala', 0, 3.5, 6, 8, 'oak', 'cream'), R('sala', 'Sala', 4, 2.5, 6, 3.5, 'oak', 'cream'), R('cozinha', 'Cozinha', 0, 0, 4, 3.5, 'chess', 'sage'), R('banho', 'Banheiro', 4, 0, 6, 2.5, 'hexb', 'azul'), R('quarto', 'Quarto', 6, 0, 10, 4, 'oak', 'sky'), R('escr', 'Escritório', 6, 4, 10, 8, 'oak', 'peach')],
    doors: [[2, 3.5, 2.2], [5, 2.5, 1.2], [6, 3.1, 1.2], [6, 5.8, 1.2], [2, 8, 1.5]], blind: ['banho'], skin: { outer: '#f0b98c', trim: '#fff6e8', rail: 'iron', view: 'city' }, start: STARTERS.conv,
  },
  {
    id: 'varanda', name: 'Ipê com varanda', kind: 'Apartamento com varanda', price: 45000, W: 12, D: 9.5, door: 1.25, at: 'ipe', up: 4, blurb: 'Uma varanda larga para o café da manhã, a rede e as plantas.', tags: ['2 quartos', 'Varanda', '1 banheiro'],
    rooms: [R('sala', 'Sala', 0, 3.5, 7.5, 7, 'ash', 'snow'), R('sala', 'Sala', 4.5, 2.25, 7.5, 3.5, 'ash', 'snow'), R('sala', 'Entrada', 0, 7, 2.5, 9.5, 'ash', 'snow'), R('cozinha', 'Cozinha', 0, 0, 4.5, 3.5, 'white', 'sage'), R('banho', 'Banheiro', 4.5, 0, 7.5, 2.25, 'hexb', 'azul'), R('quarto', 'Quarto', 7.5, 0, 12, 3.5, 'ash', 'sky'), R('hobby', 'Quarto de hobby', 7.5, 3.5, 12, 7, 'ash', 'sun'), O('varanda', 'Varanda', 2.5, 7, 12, 9.5, 'deckw')],
    doors: [[2.25, 3.5, 2.6], [5.25, 2.25, 1.2], [7.5, 2.88, 1.1], [7.5, 5, 1.2], [5, 7, 2.6], [10, 7, 1.6], [1.25, 9.5, 1.5]], blind: ['banho'], skin: { outer: '#f0b98c', trim: '#fff6e8', rail: 'glass', view: 'city' }, start: STARTERS.varanda,
  },
  {
    id: 'pequena', name: 'Casa da Ladeira', kind: 'Casa pequena', price: 120000, W: 13, D: 11.5, door: 3, at: 'pequena', up: 0, blurb: 'Cerquinha branca, janela florida e espaço para uma horta.', tags: ['2 quartos', 'Jardim', '1 banheiro'],
    rooms: [R('sala', 'Sala', 0, 3.5, 5.5, 7.5, 'oak', 'peach'), R('sala', 'Sala', 3.5, 2.25, 5.5, 3.5, 'oak', 'peach'), R('cozinha', 'Cozinha', 0, 0, 3.5, 3.5, 'terra', 'sun'), R('banho', 'Banheiro', 3.5, 0, 5.5, 2.25, 'mint', 'azul'), R('quarto', 'Quarto', 5.5, 0, 9.5, 3.5, 'oak', 'rose'), R('escr', 'Ateliê', 5.5, 3.5, 9.5, 7.5, 'oak', 'lilac'), O('jardim', 'Jardim', 0, 7.5, 13, 11.5, 'grass'), O('jardim', 'Quintal', 9.5, 0, 13, 7.5, 'grass')],
    doors: [[1.75, 3.5, 1.9], [4.5, 2.25, 1.2], [5.5, 2.88, 1.1], [5.5, 5.5, 1.2], [3, 7.5, 1.5], [9.5, 5.5, 1.4], [3, 11.5, 1.6]], blind: ['banho'], skin: { outer: '#ffd9a0', trim: '#ffffff', rail: 'picket', view: 'green' }, start: STARTERS.pequena,
  },
  {
    id: 'alto', name: 'Mirante 14', kind: 'Apartamento de alto padrão', price: 450000, W: 16, D: 12, door: 10.75, at: 'torre', up: 9, blurb: 'Pé-direito de respeito, suíte completa e varanda gourmet com vista para a cidade.', tags: ['Suíte', 'Escritório', 'Varanda gourmet', '2 banheiros'],
    rooms: [R('sala', 'Sala de estar', 0, 4.5, 9, 9, 'herring', 'snow'), R('sala', 'Sala de jantar', 5, 0, 9, 4.5, 'herring', 'snow'), R('cozinha', 'Cozinha', 0, 0, 5, 4.5, 'marble', 'greys'), R('suite', 'Suíte', 9, 0, 12.5, 5, 'carpetw', 'sage'), R('suite', 'Suíte', 12.5, 3, 16, 5, 'carpetw', 'sage'), R('banho', 'Banheiro da suíte', 12.5, 0, 16, 3, 'marble', 'azul'), R('escr', 'Escritório', 9, 5, 12.5, 9, 'herring', 'navy'), R('hobby', 'Sala de lazer', 12.5, 5, 16, 12, 'walnut', 'bricks'), R('hall', 'Hall', 9, 9, 12.5, 12, 'marble', 'boiser'), O('varanda', 'Varanda gourmet', 0, 9, 9, 12, 'deckg')],
    doors: [[2.5, 4.5, 2.8], [9, 2.25, 1.3], [14, 3, 1.3], [9, 7, 1.4], [12.5, 10.5, 1.5], [9, 10.5, 1.4], [5, 9, 3.4], [10.75, 9, 1.6], [10.75, 12, 1.6]], blind: ['banho'], skin: { outer: '#dfe4ea', trim: '#ffffff', rail: 'glass', view: 'city' }, start: STARTERS.alto,
  },
  {
    id: 'jardim', name: 'Casa das Flores', kind: 'Casa com jardim', price: 900000, W: 19, D: 15, door: 6, at: 'jardim', up: 0, blurb: 'Jardim de verdade: árvores, lago, horta e um balanço para as tardes sem pressa.', tags: ['2 quartos', 'Jardim de inverno', 'Jardim amplo', '2 banheiros'],
    rooms: [R('sala', 'Sala', 0, 4, 8, 8.5, 'oak', 'sage'), R('sala', 'Sala', 5, 2.5, 8, 4, 'oak', 'sage'), R('cozinha', 'Cozinha', 0, 0, 5, 4, 'terra', 'cream'), R('banho', 'Banheiro', 5, 0, 8, 2.5, 'hexb', 'azul'), R('quarto', 'Quarto principal', 8, 0, 13, 4.5, 'oak', 'jungle'), R('inverno', 'Jardim de inverno', 8, 4.5, 13, 8.5, 'slabs', 'brickw'), O('jardim', 'Jardim', 0, 8.5, 19, 15, 'grass'), O('jardim', 'Pomar', 13, 0, 19, 8.5, 'grass')],
    doors: [[2.5, 4, 2.4], [6.5, 2.5, 1.2], [8, 3.4, 1.2], [8, 6.5, 2], [6, 8.5, 1.8], [13, 6.5, 2.4], [6, 15, 1.8]], blind: ['banho'], skin: { outer: '#cfe0b8', trim: '#fffaf0', rail: 'hedge', view: 'green' }, start: STARTERS.jardim,
  },
  {
    id: 'piscina', name: 'Casa Azul', kind: 'Casa com piscina', price: 3000000, W: 21, D: 15, door: 4, at: 'piscina', up: 0, blurb: 'Sala que se abre para a piscina, deque para as espreguiçadeiras e churrasqueira.', tags: ['Suíte', 'Piscina', 'Churrasqueira', '2 banheiros'], pools: [[14, 2, 19.5, 6.5]],
    rooms: [R('sala', 'Sala', 0, 4.5, 11.5, 9, 'white', 'snow'), R('cozinha', 'Cozinha', 0, 0, 4.5, 4.5, 'white', 'sky'), R('banho', 'Banheiro', 4.5, 0, 7, 3, 'hexb', 'azul'), R('sala', 'Corredor', 4.5, 3, 7, 4.5, 'white', 'snow'), R('suite', 'Suíte', 7, 0, 11.5, 4.5, 'pine', 'sky'), O('deque', 'Deque da piscina', 11.5, 0, 21, 9, 'deckw'), O('jardim', 'Jardim', 0, 9, 21, 15, 'grass')],
    doors: [[2.25, 4.5, 2.6], [5.75, 3, 1.2], [7, 3.75, 1.2], [11.5, 6.75, 3.2], [4, 9, 1.8], [4, 15, 1.8]], blind: ['banho'], skin: { outer: '#a9d3ea', trim: '#ffffff', rail: 'wood', view: 'green' }, start: STARTERS.piscina,
  },
  {
    id: 'praia', name: 'Refúgio do Mar', kind: 'Casa de praia', price: 8000000, W: 20, D: 16, door: 10, at: 'praia', up: 0, blurb: 'Pé na areia: varanda de madeira em volta da casa, rede, ducha e o mar logo ali.', tags: ['Suíte', 'Varanda em volta', 'Pé na areia', '1 banheiro'], pools: [[15.5, 1.5, 18.5, 6]],
    rooms: [R('sala', 'Sala aberta', 2.5, 3.5, 9.5, 8, 'pine', 'brickw'), R('cozinha', 'Cozinha', 2.5, 0, 7, 3.5, 'slabs', 'sun'), R('banho', 'Banheiro', 7, 0, 9.5, 3.5, 'mint', 'azul'), R('suite', 'Suíte do mar', 9.5, 0, 14, 8, 'pine', 'wood'), O('varanda', 'Varanda', 0, 0, 2.5, 11, 'deckw'), O('varanda', 'Varanda', 2.5, 8, 20, 11, 'deckw'), O('varanda', 'Deque', 14, 0, 20, 8, 'deckw'), O('areia', 'Areia', 0, 11, 20, 16, 'sand')],
    doors: [[4.75, 3.5, 2.6], [8.25, 3.5, 1.2], [9.5, 6, 1.3], [5, 8, 3.2], [12, 8, 1.8], [2.5, 6, 1.6], [14, 5, 1.6], [10, 16, 2]], blind: ['banho'], skin: { outer: '#e2c08f', trim: '#fff8ea', rail: 'wood', view: 'sea' }, start: STARTERS.praia,
  },
  {
    id: 'cobertura', name: 'Cobertura Mirante', kind: 'Cobertura com terraço', price: 25000000, W: 22, D: 15, door: 19.5, at: 'torre', up: 14, blurb: 'O topo da cidade: terraço com piscina, bar e pôr do sol particular.', tags: ['2 suítes', 'Terraço', 'Piscina', '2 banheiros'], pools: [[2, 10.5, 8, 13.5]],
    rooms: [R('sala', 'Living', 0, 0, 10, 8, 'marble', 'snow'), R('cozinha', 'Cozinha gourmet', 10, 0, 15, 4, 'marblek', 'greys'), R('escr', 'Escritório', 10, 4, 15, 8, 'walnut', 'forest'), R('banho', 'Sala de banho', 15, 0, 18.5, 3.5, 'marble', 'azul'), R('suite', 'Suíte master', 18.5, 0, 22, 8, 'carpetw', 'navy'), R('suite', 'Suíte master', 15, 3.5, 18.5, 8, 'carpetw', 'navy'), R('hall', 'Hall', 17, 8, 22, 15, 'marble', 'boiser'), O('terraco', 'Terraço', 0, 8, 17, 15, 'deckg')],
    doors: [[10, 2, 2.4], [10, 6, 1.5], [18.5, 1.75, 1.3], [15, 6, 1.4], [5, 8, 4.4], [12.5, 8, 2], [17, 11.5, 2], [19.5, 8, 1.5], [19.5, 15, 1.8]], blind: ['banho'], skin: { outer: '#dfe4ea', trim: '#f6e7c4', rail: 'glass', view: 'city' }, start: STARTERS.cobertura,
  },
  {
    id: 'luxo', name: 'Villa Horizonte', kind: 'Casa de luxo', price: 80000000, W: 26, D: 18, door: 9.5, at: 'luxo', up: 0, blurb: 'Linhas modernas, garagem para a coleção, cinema em casa e piscina de borda infinita.', tags: ['Suíte master', 'Cinema', 'Garagem', 'Piscina', '2 banheiros'], pools: [[17, 9.5, 24.5, 13.5]],
    rooms: [R('sala', 'Living', 6, 5, 16, 11, 'marble', 'snow'), R('jantar', 'Sala de jantar', 0, 0, 6, 5, 'herringd', 'forest'), R('cozinha', 'Cozinha', 6, 0, 11, 5, 'marblek', 'snow'), R('cinema', 'Cinema', 11, 0, 16, 5, 'carpetb', 'navy'), R('garagem', 'Garagem', 0, 5, 6, 11, 'graph', 'greys'), R('suite', 'Suíte master', 16, 0, 22, 7.5, 'herringd', 'boiser'), R('banho', 'Sala de banho', 22, 0, 26, 4, 'marble', 'azul'), R('closet', 'Closet', 22, 4, 26, 7.5, 'carpetw', 'rose'), O('terraco', 'Terraço da piscina', 16, 7.5, 26, 18, 'slabg'), O('jardim', 'Jardim', 0, 11, 16, 18, 'grass')],
    doors: [[6, 2.5, 2], [8.5, 5, 3], [13.5, 5, 1.5], [6, 8, 1.5], [16, 6.25, 1.4], [22, 2, 1.3], [22, 5.75, 1.3], [16, 9.25, 2.8], [19, 7.5, 2.4], [9.5, 11, 2.6], [3, 11, 3.6], [9.5, 18, 2.4]], blind: ['banho', 'closet', 'cinema'], skin: { outer: '#f2f0ec', trim: '#3b3f4d', rail: 'glass', view: 'green' }, start: STARTERS.luxo,
  },
  {
    id: 'mansao', name: 'Mansão Imperial', kind: 'Mansão', price: 300000000, W: 32, D: 22, door: 16, at: 'mansao', up: 0, blurb: 'Salão de baile, biblioteca, spa, sala de jogos e jardins com chafariz. O fim de uma jornada que começou em um carrinho.', blind: ['banho'], tags: ['Salão', 'Biblioteca', 'Spa', 'Sala de jogos', 'Jardins', 'Piscina'], pools: [[21, 16, 29, 20]],
    rooms: [R('hall', 'Salão nobre', 11, 0, 21, 13, 'marble', 'boiser'), R('biblio', 'Biblioteca', 0, 0, 6, 6.5, 'herringd', 'forest'), R('jantar', 'Sala de banquetes', 6, 0, 11, 6.5, 'herringd', 'stripes'), R('cozinha', 'Cozinha', 6, 6.5, 11, 13, 'chess', 'cream'), R('jogos', 'Sala de jogos', 0, 6.5, 6, 13, 'walnut', 'navy'), R('suite', 'Suíte imperial', 21, 0, 27, 6.5, 'carpetw', 'rose'), R('banho', 'Spa', 27, 0, 32, 6.5, 'marblek', 'azul'), R('escr', 'Gabinete', 21, 6.5, 26, 13, 'walnut', 'wood'), R('hosp', 'Suíte de hóspedes', 26, 6.5, 32, 13, 'herring', 'sage'), O('jardim', 'Jardins', 0, 13, 32, 22, 'grass')],
    doors: [[6, 3.25, 1.6], [11, 3.25, 2], [11, 9.75, 1.8], [6, 9.75, 1.6], [8.5, 6.5, 1.6], [3, 6.5, 1.6], [21, 3.25, 1.8], [21, 9.75, 1.8], [27, 3.25, 1.4], [26, 9.75, 1.4], [16, 13, 3.2], [16, 22, 3]], skin: { outer: '#f3e6cf', trim: '#ffffff', rail: 'stone', view: 'green' }, start: STARTERS.mansao,
  },
];
export const homeById = (id: string) => HOMES.find(h => h.id === id)!;
/** Floor area indoors and outdoors, in square metres. */
export const areaOf = (h: HomeDef, out = false) => Math.round(h.rooms.filter(r => !!r.out === out).reduce((a, { r }) => a + (r[2] - r[0]) * (r[3] - r[1]), 0));
/** Room under a point. */
export const roomAt = (h: HomeDef, x: number, z: number) => h.rooms.find(({ r }) => x >= r[0] && x < r[2] && z >= r[1] && z < r[3]);
