/**
 * The universal catalogue: every piece of furniture, appliance, plant and toy that can be placed in a home or in a shop.
 * One line here (plus a model of the same name in gfx/furnish-*.ts) is all a new item needs: shops, homes, the
 * marketplace, build mode and the save read this table. Sizes are in metres, the front of an item faces +z.
 */
export const CATS = {
  moveis: 'Móveis', decor: 'Decoração', luz: 'Iluminação', eletro: 'Eletrodomésticos', eletronico: 'Eletrônicos', escritorio: 'Escritório',
  jardim: 'Jardim', lazer: 'Lazer', comercial: 'Comercial', industrial: 'Industrial', construcao: 'Construção', luxo: 'Luxo',
} as const;
export type Cat = keyof typeof CATS;
export const STYLES = { basico: 'Básico', moderno: 'Moderno', minimal: 'Minimalista', industrial: 'Industrial', rustico: 'Rústico', classico: 'Clássico', tropical: 'Tropical', luxo: 'Luxuoso' } as const;
export type Style = keyof typeof STYLES;
/** Where an item goes: on the floor, flat on it, hung on a wall, on top of a table or from the ceiling. */
export type Spot = 'floor' | 'rug' | 'wall' | 'top' | 'ceil';
/** What the player can do with it. */
export type Use = 'sit' | 'sleep' | 'lounge' | 'tv' | 'pc' | 'lamp' | 'parasol' | 'cook' | 'grill' | 'fridge' | 'wash' | 'bath' | 'coffee' | 'music' | 'piano' | 'play' | 'gym' | 'yoga' | 'read' | 'swim' | 'water' | 'fire' | 'look' | 'paint';
/** Place for a person: x, z, yaw relative to the item (0 looks to +z) and height of the feet. */
export type Place = [x: number, z: number, yaw: number, y?: number];
export interface Item {
  id: string; name: string; cat: Cat; style: Style[]; price: number; /** width, depth, height */ w: number; d: number; h: number;
  on: Spot; /** only inside or only outside; anywhere when missing */ where?: 'in' | 'out'; use?: Use; at?: Place[];
  /** height of a surface that takes small items */ top?: number; /** colours to choose from; the first is the standard one */ tints?: string[];
  /** comfort points */ nice: number; model: string;
}
type O = Partial<Pick<Item, 'on' | 'where' | 'use' | 'at' | 'top' | 'tints' | 'nice' | 'model'>>;
const FAB = ['#e0705c', '#4f7fc4', '#5fa873', '#f0bf4c', '#8f6fd0', '#efe5d6', '#565b70'], WOOD = ['#c98a52', '#8a5636', '#e7bd86', '#f6f0e6', '#4a3a36'], MET = ['#f4f6fa', '#3b3f4d', '#e8645a', '#6fc3c9', '#f2cf63'], LEAT = ['#7a3f2c', '#2f2b33', '#d9c3a0', '#3d6a55'], STONE = ['#f4f1ec', '#3a3d49', '#d8b48a'], POT = ['#d9795a', '#f4f0e8', '#4f8fb0', '#3b3f4d'];
const PI = Math.PI, B = PI, seat: Place[] = [[0, .04, 0]], front = (z: number): Place[] => [[0, z, B]];
export const ITEMS3D: Item[] = [];
const S: Record<string, Style> = { b: 'basico', m: 'moderno', n: 'minimal', i: 'industrial', r: 'rustico', c: 'classico', t: 'tropical', l: 'luxo' };
const A = (cat: Cat, rows: [id: string, name: string, style: string, price: number, w: number, d: number, h: number, o?: O][]) => {
  for (const [id, name, st, price, w, d, h, o = {}] of rows) ITEMS3D.push({ id, name, cat, style: [...st].map(k => S[k]), price, w, d, h, on: 'floor', model: 'i_' + id, nice: Math.max(1, Math.round(Math.log10(price / 12) * 2.6)), ...o });
};

A('moveis', [
  ['sofa2', 'Sofá de 2 lugares', 'bm', 420, 1.5, .85, .85, { use: 'sit', at: [[-.34, .1, 0], [.34, .1, 0]], tints: FAB }],
  ['sofa3', 'Sofá de 3 lugares', 'bm', 760, 2.1, .9, .85, { use: 'sit', at: [[-.6, .1, 0], [0, .1, 0], [.6, .1, 0]], tints: FAB }],
  ['sofal', 'Sofá de canto', 'mn', 2600, 2.4, 1.7, .8, { use: 'sit', at: [[-.75, -.3, 0], [0, -.3, 0], [.78, .45, 0]], tints: FAB }],
  ['chester', 'Sofá Chesterfield', 'cl', 18500, 2.2, .95, .85, { use: 'sit', at: [[-.6, .1, 0], [0, .1, 0], [.6, .1, 0]], tints: LEAT }],
  ['armchair', 'Poltrona', 'bm', 320, .95, .88, .9, { use: 'sit', at: seat, tints: FAB }],
  ['wingchair', 'Poltrona orelha', 'cr', 2100, .85, .88, 1.15, { use: 'sit', at: seat, tints: FAB }],
  ['puff', 'Pufe', 'bnm', 90, .6, .6, .42, { use: 'sit', at: [[0, 0, 0]], tints: FAB }],
  ['chairwood', 'Cadeira de madeira', 'br', 70, .52, .55, .9, { use: 'sit', at: seat, tints: WOOD }],
  ['chairshell', 'Cadeira concha', 'mn', 210, .52, .55, .85, { use: 'sit', at: seat, tints: MET }],
  ['chairrattan', 'Cadeira de palhinha', 'tr', 380, .55, .58, .95, { use: 'sit', at: seat, tints: WOOD }],
  ['chairfine', 'Cadeira medalhão', 'cl', 2400, .55, .58, 1.05, { use: 'sit', at: seat, tints: ['#f2e2c6', '#2c3e68', '#8f2f45', '#3d6a55'] }],
  ['barstool', 'Banqueta alta', 'im', 160, .45, .45, .82, { use: 'sit', at: [[0, .02, 0, .32]], tints: MET }],
  ['sidetable', 'Mesa lateral', 'bn', 85, .5, .5, .52, { top: .52, tints: WOOD }],
  ['coffeetable', 'Mesa de centro', 'br', 180, 1.2, .7, .4, { top: .4, tints: WOOD }],
  ['coffeeglass', 'Mesa de centro de vidro', 'ml', 3200, 1.2, .8, .38, { top: .38, tints: ['#d9b45a', '#c3ccd6', '#3b3f4d'] }],
  ['dining2', 'Mesa para dois', 'bn', 190, .9, .9, .76, { top: .76, tints: WOOD }],
  ['dining4', 'Mesa de jantar', 'br', 480, 1.5, .95, .76, { top: .76, tints: WOOD }],
  ['dininground', 'Mesa redonda', 'mn', 620, 1.2, 1.2, .76, { top: .76, tints: STONE }],
  ['dining6', 'Mesa rústica grande', 'r', 2900, 2.3, 1, .78, { top: .78, tints: WOOD }],
  ['diningmarble', 'Mesa de mármore', 'lc', 46000, 2.4, 1.1, .78, { top: .78, tints: STONE }],
  ['bedsingle', 'Cama de solteiro', 'b', 260, 1.02, 2, .8, { use: 'sleep', at: [[0, 0, 0, .5]], tints: FAB }],
  ['beddouble', 'Cama de casal', 'bm', 890, 1.75, 2.1, .95, { use: 'sleep', at: [[-.4, 0, 0, .52], [.4, 0, 0, .52]], tints: FAB }],
  ['bedrustic', 'Cama de madeira maciça', 'rt', 4200, 1.8, 2.15, 1.1, { use: 'sleep', at: [[-.4, 0, 0, .52], [.4, 0, 0, .52]], tints: FAB }],
  ['bedking', 'Cama king estofada', 'lc', 68000, 2.1, 2.25, 1.35, { use: 'sleep', at: [[-.48, 0, 0, .58], [.48, 0, 0, .58]], tints: ['#efe5d6', '#2c3e68', '#8f2f45', '#565b70'] }],
  ['nightstand', 'Criado-mudo', 'bm', 95, .5, .45, .52, { top: .52, tints: WOOD }],
  ['wardrobe', 'Guarda-roupa', 'b', 540, 1.3, .6, 2, { tints: WOOD }],
  ['wardrobemirror', 'Guarda-roupa com espelho', 'ml', 5400, 1.9, .62, 2.1, { tints: WOOD }],
  ['dresser', 'Cômoda', 'bc', 360, 1.2, .5, .85, { top: .85, tints: WOOD }],
  ['bookshelf', 'Estante de livros', 'bc', 390, 1, .36, 1.9, { use: 'read', at: front(.62), tints: WOOD }],
  ['shelflow', 'Estante baixa', 'mn', 240, 1.3, .36, .8, { top: .8, tints: WOOD }],
  ['shelfpipe', 'Estante industrial', 'i', 980, 1.2, .4, 1.9, { use: 'read', at: front(.62) }],
  ['tvstand', 'Rack', 'bm', 280, 1.7, .42, .5, { top: .5, tints: WOOD }],
  ['sideboard', 'Aparador', 'cm', 1400, 1.6, .45, .82, { top: .82, tints: WOOD }],
  ['kcounter', 'Balcão de cozinha', 'bm', 240, 1, .68, .92, { top: .92, tints: ['#f6f0e6', '#6fb7bd', '#3b4a63', '#d98f6a', '#8a5636'] }],
  ['ksink', 'Pia de cozinha', 'bm', 360, 1, .68, 1.2, { use: 'wash', at: front(.66), tints: ['#f6f0e6', '#6fb7bd', '#3b4a63', '#d98f6a', '#8a5636'] }],
  ['kisland', 'Ilha de cozinha', 'ml', 9800, 1.9, .95, .94, { top: .94, tints: ['#f6f0e6', '#6fb7bd', '#3b4a63', '#d98f6a', '#8a5636'] }],
  ['kcabinet', 'Armário aéreo', 'bm', 190, 1, .38, .7, { on: 'wall', tints: ['#f6f0e6', '#6fb7bd', '#3b4a63', '#d98f6a', '#8a5636'] }],
  ['toilet', 'Vaso sanitário', 'b', 210, .5, .7, .85, { use: 'sit', at: [[0, .1, 0]] }],
  ['basin', 'Lavatório', 'bm', 260, .7, .5, .9, { use: 'wash', at: front(.55), tints: WOOD }],
  ['shower', 'Box de banho', 'bm', 640, 1, 1, 2.1, { use: 'bath', at: [[0, .05, 0, .06]] }],
  ['bathtub', 'Banheira', 'm', 3400, 1.75, .85, .62, { use: 'swim', at: [[-.25, 0, PI / 2, -.1]] }],
  ['clawtub', 'Banheira vitoriana', 'cl', 21000, 1.8, .9, .75, { use: 'swim', at: [[-.25, 0, PI / 2, 0]] }],
]);
A('eletro', [
  ['fridge', 'Geladeira', 'b', 680, .85, .76, 1.8, { use: 'fridge', at: front(.72), tints: MET }],
  ['fridgeretro', 'Geladeira retrô', 'c', 2900, .8, .76, 1.6, { use: 'fridge', at: front(.72), tints: ['#e8645a', '#6fc3c9', '#f2cf63', '#f4f6fa'] }],
  ['fridgeside', 'Geladeira duplex', 'ml', 24000, 1.15, .8, 1.95, { use: 'fridge', at: front(.74) }],
  ['stove', 'Fogão', 'b', 450, .75, .7, .95, { use: 'cook', at: front(.68), tints: MET }],
  ['cooktop', 'Fogão profissional', 'il', 14500, 1.2, .75, .95, { use: 'cook', at: front(.7) }],
  ['microwave', 'Micro-ondas', 'bm', 190, .52, .38, .32, { on: 'top', tints: MET }],
  ['coffeemaker', 'Cafeteira', 'bm', 160, .34, .32, .42, { on: 'top', use: 'coffee', tints: MET }],
  ['toaster', 'Torradeira', 'bc', 75, .36, .24, .26, { on: 'top', tints: MET }],
  ['blender', 'Liquidificador', 'b', 85, .22, .22, .44, { on: 'top', tints: MET }],
  ['washer', 'Lavadora', 'b', 720, .7, .68, .9, { use: 'wash', at: front(.66), top: .9 }],
  ['fan', 'Ventilador', 'b', 110, .5, .5, 1.25, { tints: MET }],
  ['aircon', 'Ar-condicionado', 'bm', 890, .95, .26, .34, { on: 'wall' }],
]);
A('eletronico', [
  ['tvsmall', 'TV compacta', 'b', 380, .95, .28, .62, { on: 'top', use: 'tv' }],
  ['tvwall', 'TV de parede', 'm', 2200, 1.5, .1, .88, { on: 'wall', use: 'tv' }],
  ['tvcinema', 'Home theater', 'ml', 36000, 2.2, .5, 1.45, { use: 'tv' }],
  ['laptop', 'Notebook', 'mn', 950, .44, .34, .32, { on: 'top', use: 'pc' }],
  ['pcdesk', 'Mesa com computador', 'b', 1300, 1.4, 1.3, 1.2, { use: 'pc', at: [[0, .33, B]], tints: WOOD }],
  ['pcgamer', 'Setup gamer', 'm', 12800, 1.6, 1.4, 1.3, { use: 'pc', at: [[0, .32, B]], tints: ['#8f5cff', '#2fd0c0', '#ff5a7a'] }],
  ['arcade', 'Fliperama', 'c', 7600, .78, .85, 1.75, { use: 'play', at: front(.74), tints: ['#3f6fd8', '#e0485a', '#8f5cff'] }],
  ['radio', 'Rádio retrô', 'cr', 140, .42, .2, .3, { on: 'top', use: 'music', tints: WOOD }],
  ['speaker', 'Caixa de som', 'm', 620, .38, .36, 1.05, { use: 'music', at: front(.7) }],
  ['turntable', 'Vitrola com discos', 'rc', 3100, .75, .48, .95, { use: 'music', at: front(.62), tints: WOOD }],
]);
A('escritorio', [
  ['desk', 'Escrivaninha', 'bm', 290, 1.3, .66, .76, { top: .76, tints: WOOD }],
  ['deskexec', 'Mesa executiva', 'cl', 15800, 2, .95, .78, { top: .78, tints: ['#8a5636', '#4a3a36', '#c98a52'] }],
  ['chairoffice', 'Cadeira giratória', 'bm', 240, .6, .6, 1, { use: 'sit', at: seat, tints: ['#3b3f4d', '#4f7fc4', '#e0705c', '#5fa873'] }],
  ['chairboss', 'Cadeira presidente', 'l', 8800, .72, .72, 1.3, { use: 'sit', at: seat, tints: LEAT }],
  ['filecabinet', 'Arquivo de aço', 'i', 260, .5, .58, 1.2, { top: 1.2, tints: ['#9aa6b6', '#3b4a63', '#5fa873', '#e0705c'] }],
  ['whiteboard', 'Quadro branco', 'bm', 180, 1.5, .08, .95, { on: 'wall' }],
  ['printer', 'Impressora', 'b', 330, .5, .42, .3, { on: 'top' }],
  ['safe', 'Cofre', 'i', 4900, .66, .62, .85, { top: .85, tints: ['#4d5666', '#2f5d50'] }],
  ['meeting', 'Mesa de reunião', 'mc', 17500, 2.6, 1.2, .76, { top: .76, tints: WOOD }],
  ['globe', 'Globo terrestre', 'c', 1700, .55, .55, 1.05, { use: 'look', at: front(.6) }],
  ['trophycase', 'Estante de troféus', 'cl', 26000, 1.3, .42, 1.95, { use: 'look', at: front(.66), tints: WOOD }],
]);
A('luz', [
  ['lampfloor', 'Luminária de piso', 'bm', 130, .5, .5, 1.6, { use: 'lamp', tints: FAB }],
  ['lamparc', 'Luminária arco', 'ml', 2700, 1.1, .45, 1.95, { use: 'lamp' }],
  ['lampdesk', 'Abajur', 'bc', 70, .34, .34, .52, { on: 'top', use: 'lamp', tints: FAB }],
  ['lamppend', 'Pendente de tecido', 'mn', 190, .6, .6, .5, { on: 'ceil', use: 'lamp', tints: FAB }],
  ['lampind', 'Pendente industrial', 'ir', 260, .55, .55, .5, { on: 'ceil', use: 'lamp', tints: ['#3b3f4d', '#c07a45', '#4f8f83'] }],
  ['lampbamboo', 'Pendente de bambu', 'tr', 420, .75, .75, .55, { on: 'ceil', use: 'lamp' }],
  ['chandelier', 'Lustre de cristal', 'lc', 58000, 1.3, 1.3, 1, { on: 'ceil', use: 'lamp' }],
  ['sconce', 'Arandela', 'cm', 210, .28, .22, .45, { on: 'wall', use: 'lamp' }],
  ['neon', 'Letreiro neon', 'mi', 850, 1.1, .08, .55, { on: 'wall', use: 'lamp', tints: ['#ff4f8b', '#35d6ff', '#ffc63a', '#7dff8a'] }],
  ['stringlights', 'Varal de luzes', 'rt', 240, 3, .2, .3, { on: 'ceil', use: 'lamp' }],
  ['candles', 'Velas aromáticas', 'rc', 45, .3, .24, .22, { on: 'top', use: 'lamp' }],
  ['gardenlamp', 'Poste de jardim', 'c', 340, .36, .36, 1.9, { where: 'out', use: 'lamp' }],
  ['lantern', 'Lanterna de chão', 'tr', 95, .32, .32, .5, { use: 'lamp', tints: ['#3b3f4d', '#f4f6fa', '#c07a45'] }],
]);
A('decor', [
  ['ruground', 'Tapete redondo', 'bn', 110, 1.8, 1.8, .03, { on: 'rug', tints: FAB }],
  ['rugrect', 'Tapete liso', 'bm', 140, 2.2, 1.5, .03, { on: 'rug', tints: FAB }],
  ['rugstripe', 'Tapete listrado', 'tm', 220, 2.4, 1.6, .03, { on: 'rug', tints: FAB }],
  ['rugfur', 'Tapete felpudo', 'n', 680, 1.7, 1.2, .05, { on: 'rug', tints: ['#f4efe6', '#8a8fa3', '#d9b48a'] }],
  ['rugpersian', 'Tapete persa', 'cl', 16500, 2.8, 1.9, .03, { on: 'rug', tints: ['#9b2f3f', '#2c4a7a', '#2f6a55'] }],
  ['framesmall', 'Quadro pequeno', 'b', 40, .5, .06, .6, { on: 'wall', tints: WOOD }],
  ['frameset', 'Galeria de quadros', 'mn', 310, 1.5, .06, .95, { on: 'wall', tints: WOOD }],
  ['framebig', 'Quadro grande', 'mc', 720, 1.3, .07, .95, { on: 'wall', tints: ['#c98a52', '#3b3f4d', '#d9b45a'] }],
  ['mirrorwall', 'Espelho redondo', 'mn', 170, .8, .06, .8, { on: 'wall', tints: ['#d9b45a', '#3b3f4d', '#c98a52'] }],
  ['mirrorfloor', 'Espelho de chão', 'mc', 540, .72, .42, 1.8, { use: 'look', at: front(.75), tints: ['#d9b45a', '#3b3f4d', '#c98a52'] }],
  ['clockwall', 'Relógio de parede', 'b', 55, .5, .07, .5, { on: 'wall', tints: MET }],
  ['clocktall', 'Relógio de pêndulo', 'c', 6900, .56, .4, 2.05, { tints: ['#8a5636', '#4a3a36'] }],
  ['curtain', 'Cortina', 'bc', 130, 1.7, .14, 1.9, { on: 'wall', tints: FAB }],
  ['vase', 'Vaso de chão', 'mn', 150, .36, .36, .8, { tints: POT }],
  ['vaseflower', 'Vaso com flores', 'bc', 50, .28, .28, .5, { on: 'top', tints: POT }],
  ['books', 'Livros', 'b', 30, .34, .24, .22, { on: 'top' }],
  ['fruitbowl', 'Fruteira', 'tr', 55, .4, .4, .24, { on: 'top' }],
  ['aquarium', 'Aquário', 'mt', 3800, 1.2, .46, 1.3, { use: 'look', at: front(.7) }],
  ['fireplace', 'Lareira', 'rc', 9200, 1.5, .5, 1.25, { use: 'fire', at: front(.85), top: 1.25, where: 'in' }],
  ['foldscreen', 'Biombo', 'tn', 460, 1.5, .32, 1.7, { tints: WOOD }],
  ['shelfwall', 'Prateleira decorada', 'bn', 120, 1.1, .26, .5, { on: 'wall', tints: WOOD }],
  ['surfwall', 'Prancha na parede', 't', 480, .6, .14, 1.8, { on: 'wall', tints: ['#35b6c9', '#ff8a5c', '#ffd25a'] }],
  ['statue', 'Busto clássico', 'c', 5200, .5, .5, 1.5, { tints: ['#f4f1ec', '#3a3d49'] }],
]);
A('jardim', [
  ['plantsmall', 'Suculenta', 'bn', 25, .24, .24, .28, { on: 'top', tints: POT }],
  ['monstera', 'Costela-de-adão', 'tm', 120, .65, .65, 1.15, { tints: POT }],
  ['ficus', 'Figueira em vaso', 'mb', 190, .7, .7, 1.7, { tints: POT }],
  ['cactus', 'Cacto', 'ri', 70, .42, .42, .9, { tints: POT }],
  ['palmpot', 'Palmeira em vaso', 'tl', 480, .8, .8, 2.1, { tints: POT }],
  ['planterbox', 'Jardineira', 'rt', 130, 1.2, .42, .6, { tints: WOOD }],
  ['greenwall', 'Jardim vertical', 'mt', 1900, 1.5, .18, 1.4, { on: 'wall' }],
  ['flowerbed', 'Canteiro de flores', 'bc', 160, 1.6, .7, .45, { where: 'out', tints: ['#ff6f91', '#ffcf4a', '#a77bf0', '#ffffff'] }],
  ['vegbed', 'Horta', 'r', 290, 1.7, .9, .5, { where: 'out', use: 'water', at: front(.8) }],
  ['hedgebox', 'Cerca viva', 'c', 150, 1.6, .5, .9, { where: 'out' }],
  ['topiary', 'Buxo esculpido', 'cl', 980, .6, .6, 1.5, { tints: POT }],
  ['treefruit', 'Laranjeira', 'rt', 760, 1, 1, 2.6, { where: 'out' }],
  ['treepalm', 'Coqueiro', 't', 1800, .8, .8, 3.4, { where: 'out' }],
  ['treeipe', 'Ipê-amarelo', 'tc', 3300, 1, 1, 3.2, { where: 'out' }],
  ['rocks', 'Pedras ornamentais', 'nr', 180, 1.1, .8, .5, { where: 'out' }],
  ['pond', 'Laguinho com carpas', 'nt', 12500, 2.2, 1.6, .4, { where: 'out', use: 'look', at: front(1.1) }],
  ['birdbath', 'Bebedouro de pássaros', 'c', 420, .6, .6, .95, { where: 'out', use: 'water', at: front(.65) }],
  ['fountain', 'Fonte de pedra', 'cl', 48000, 1.9, 1.9, 1.7, { where: 'out', use: 'look', at: front(1.25) }],
  ['gnome', 'Anão de jardim', 'r', 60, .3, .3, .55, { tints: ['#e0485a', '#3f6fd8', '#5fa873'] }],
  ['gardenbench', 'Banco de jardim', 'rc', 260, 1.5, .6, .85, { use: 'sit', at: [[-.36, .04, 0], [.36, .04, 0]], tints: WOOD }],
  ['swing', 'Balanço de jardim', 'rt', 2400, 1.9, 1.05, 1.9, { where: 'out', use: 'sit', at: [[-.34, 0, 0, .06], [.34, 0, 0, .06]], tints: FAB }],
  ['hammock', 'Rede com suporte', 't', 690, 2.5, .95, 1.15, { use: 'lounge', at: [[0, 0, PI / 2, .48]], tints: ['#f0bf4c', '#e0705c', '#4f7fc4', '#5fa873'] }],
]);
A('lazer', [
  ['lounger', 'Espreguiçadeira', 'bt', 280, .75, 1.95, .8, { use: 'lounge', at: [[0, .1, 0, .34]], tints: ['#f4f6fa', '#4f9fd0', '#f0bf4c', '#e0705c'] }],
  ['loungerlux', 'Daybed com dossel', 'lt', 19500, 1.7, 1.9, 2.1, { use: 'lounge', at: [[-.38, .1, 0, .4], [.38, .1, 0, .4]], tints: ['#f4f0e8', '#35708f', '#8f2f45'] }],
  ['umbrella', 'Guarda-sol', 'bt', 190, .5, .5, 2.3, { use: 'parasol', tints: ['#e8645a', '#4f9fd0', '#f0bf4c', '#5fa873', '#f4f0e8'] }],
  ['towel', 'Toalha de praia', 't', 45, .85, 1.75, .03, { on: 'rug', use: 'lounge', at: [[0, 0, 0, .04]], tints: ['#e8645a', '#4f9fd0', '#f0bf4c', '#5fa873'] }],
  ['bbq', 'Churrasqueira', 'br', 590, 1.1, .9, 1.4, { use: 'grill', at: front(.7), where: 'out', tints: ['#3b3f4d', '#e0485a'] }],
  ['bbqbrick', 'Churrasqueira gourmet', 'rl', 22500, 2, .9, 2.2, { use: 'grill', at: [[-.4, .8, B]], where: 'out' }],
  ['firepit', 'Fogueira de pedra', 'r', 880, 1.1, 1.1, .5, { use: 'fire', at: front(.95), where: 'out' }],
  ['hottub', 'Ofurô', 'tl', 32000, 2, 2, .85, { use: 'swim', at: [[-.4, 0, PI / 2, .05], [.4, 0, -PI / 2, .05]] }],
  ['pooltable', 'Mesa de sinuca', 'cl', 11800, 2.4, 1.35, .86, { use: 'play', at: front(.98), tints: ['#2f8a5c', '#3f6fb5', '#9b2f3f'] }],
  ['pingpong', 'Pingue-pongue', 'bm', 980, 2.5, 1.35, .9, { use: 'play', at: [[-1.55, 0, PI / 2]], tints: ['#2f6fb5', '#2f8a5c'] }],
  ['foosball', 'Pebolim', 'bc', 1250, 1.3, .8, .92, { use: 'play', at: front(.74), tints: WOOD }],
  ['treadmill', 'Esteira', 'm', 2800, .85, 1.75, 1.35, { use: 'gym', at: [[0, .15, B, .18]] }],
  ['weights', 'Estação de pesos', 'im', 4600, 1.5, 1.2, 1.25, { use: 'gym', at: [[0, .78, B]] }],
  ['yogamat', 'Tapete de ioga', 'bn', 60, .75, 1.75, .03, { on: 'rug', use: 'yoga', at: [[0, .1, 0, .03]], tints: ['#8f6fd0', '#5fa873', '#e0705c', '#4f9fd0'] }],
  ['dartboard', 'Alvo de dardos', 'bi', 130, .6, .1, .6, { on: 'wall' }],
  ['piano', 'Piano de armário', 'c', 9800, 1.5, 1.26, 1.25, { use: 'piano', at: [[0, .46, B]], tints: ['#8a5636', '#2b2a33', '#f4f0e8'] }],
  ['guitar', 'Violão', 'rb', 320, .45, .38, 1.1, { use: 'music', at: front(.55), tints: WOOD }],
  ['easel', 'Cavalete de pintura', 'rc', 270, .75, .7, 1.6, { use: 'paint', at: front(.78) }],
  ['telescope', 'Telescópio', 'mc', 3600, .8, .8, 1.5, { use: 'look', at: front(.62) }],
]);
A('comercial', [
  ['bistrotable', 'Mesa bistrô', 'cm', 210, .7, .7, .76, { top: .76, tints: STONE }],
  ['bistrochair', 'Cadeira bistrô', 'cr', 120, .48, .52, .88, { use: 'sit', at: seat, tints: ['#3b3f4d', '#e0485a', '#2f8a7c', '#f4f0e8'] }],
  ['booth', 'Sofá de lanchonete', 'bc', 740, 1.5, .7, 1.1, { use: 'sit', at: [[-.36, .1, 0], [.36, .1, 0]], tints: ['#e0485a', '#2fb0a5', '#f0bf4c', '#4f7fc4'] }],
  ['barcounter', 'Balcão de bar', 'ir', 1600, 1.8, .6, 1.08, { top: 1.08, tints: WOOD }],
  ['showcase', 'Vitrine refrigerada', 'mc', 3900, 1.5, .68, 1.3, { tints: WOOD }],
  ['drinkfridge', 'Geladeira de bebidas', 'bm', 2400, .85, .72, 1.95, { use: 'fridge', at: front(.72), tints: ['#e0485a', '#2f6fb5', '#2f8a5c'] }],
  ['vending', 'Máquina de lanches', 'm', 5200, .98, .82, 1.9, { use: 'fridge', at: front(.76), tints: ['#e0485a', '#2f6fb5', '#8f5cff'] }],
  ['snackrack', 'Expositor de guloseimas', 'b', 340, .95, .48, 1.5, { tints: MET }],
  ['signstand', 'Cavalete de promoções', 'br', 90, .62, .5, .95, { tints: WOOD }],
  ['menuboardtv', 'Cardápio digital', 'm', 2600, 1.6, .1, .8, { on: 'wall' }],
  ['chalkmenu', 'Lousa de cardápio', 'r', 160, 1.2, .07, .9, { on: 'wall', tints: WOOD }],
  ['ropepost', 'Organizador de fila', 'cl', 190, 1.5, .32, .95, { tints: ['#a3263a', '#2c3e68', '#3b3f4d'] }],
  ['watercooler', 'Bebedouro', 'b', 280, .4, .4, 1.3, { use: 'coffee', at: front(.55) }],
  ['trash', 'Lixeira', 'b', 60, .44, .44, .7, { tints: ['#5fa873', '#9aa6b6', '#3b3f4d', '#e0705c'] }],
  ['doormat', 'Capacho', 'b', 45, 1.3, .75, .03, { on: 'rug', tints: ['#9a6238', '#3b3f4d', '#a3263a', '#2f8a5c'] }],
  ['bunting', 'Bandeirinhas', 'tr', 70, 3, .15, .4, { on: 'ceil' }],
]);
A('industrial', [
  ['steelshelf', 'Prateleira de aço', 'i', 310, 1.4, .52, 1.9, {}],
  ['steeltable', 'Bancada de inox', 'i', 540, 1.5, .72, .92, { top: .92 }],
  ['crate', 'Caixote', 'ir', 40, .7, .7, .62, { top: .62, tints: WOOD }],
  ['barrel', 'Barril', 'r', 110, .62, .62, .9, { top: .9, tints: WOOD }],
  ['palletbox', 'Palete com caixas', 'i', 130, 1.15, 1, 1.1, {}],
  ['handtruck', 'Carrinho de carga', 'i', 170, .6, .9, 1.15, { tints: ['#e0485a', '#2f6fb5', '#f0bf4c'] }],
  ['locker', 'Armário de vestiário', 'i', 620, 1.1, .5, 1.9, { tints: ['#4f7fc4', '#9aa6b6', '#e0705c', '#5fa873'] }],
  ['extinguisher', 'Extintor', 'i', 70, .32, .2, .8, { on: 'wall' }],
  ['hood', 'Coifa de inox', 'i', 1900, 1.6, .55, .8, { on: 'wall' }],
  ['pipes', 'Tubulação aparente', 'i', 240, 1.8, .2, 1.5, { on: 'wall', tints: ['#c07a45', '#9aa6b6', '#3b3f4d'] }],
]);
A('construcao', [
  ['partition', 'Divisória baixa', 'bm', 90, 1.5, .16, 1.05, { tints: ['#f4f0e8', '#d98f6a', '#6fb7bd', '#3b4a63'] }],
  ['partwood', 'Painel ripado', 'mt', 320, 1.5, .16, 1.75, { tints: WOOD }],
  ['partglass', 'Divisória de vidro', 'im', 680, 1.5, .14, 1.75, { tints: ['#3b3f4d', '#f4f6fa', '#d9b45a'] }],
  ['partplant', 'Divisória com plantas', 'tr', 560, 1.5, .4, 1.3, { tints: WOOD }],
  ['column', 'Coluna', 'mi', 260, .42, .42, 2.5, { tints: ['#f4f0e8', '#c9694b', '#9aa6b6'] }],
  ['columnclassic', 'Coluna grega', 'cl', 3800, .55, .55, 2.5, { tints: STONE }],
  ['picket', 'Cerca de madeira', 'rb', 60, 1.5, .14, .8, { tints: ['#f8f4ec', '#c98a52', '#8a5636'] }],
  ['pergola', 'Pergolado', 'rt', 5200, 3, 2.6, 2.5, { on: 'ceil', where: 'out', tints: WOOD }],
  ['deck', 'Deck de madeira', 'rt', 180, 2, 2, .04, { on: 'rug', tints: WOOD }],
  ['stonepath', 'Piso de pedra', 'rc', 70, 1, 1, .04, { on: 'rug', where: 'out' }],
  ['turf', 'Grama sintética', 'bm', 90, 2, 2, .03, { on: 'rug' }],
]);
A('luxo', [
  ['throne', 'Trono dourado', 'l', 95000, .9, .88, 1.6, { use: 'sit', at: seat, tints: ['#9b2f3f', '#2c3e68', '#5c3a86'] }],
  ['grandpiano', 'Piano de cauda', 'l', 140000, 1.7, 2.6, 1.65, { use: 'piano', at: [[0, .77, B]], tints: ['#1f1e27', '#f8f4ec'] }],
  ['winecellar', 'Adega climatizada', 'l', 42000, 1.1, .62, 2, { use: 'look', at: front(.72), tints: WOOD }],
  ['homebar', 'Bar completo', 'lm', 54000, 2.1, .75, 1.25, { use: 'coffee', at: front(.78), tints: WOOD }],
  ['goldstatue', 'Estátua dourada', 'l', 120000, .7, .7, 1.9, {}],
  ['artmodern', 'Obra de arte moderna', 'lm', 88000, 1.8, .07, 1.15, { on: 'wall' }],
  ['sculpture', 'Escultura abstrata', 'lm', 64000, .8, .8, 1.5, { tints: ['#f4f1ec', '#e0485a', '#d9b45a'] }],
  ['aquawall', 'Aquário panorâmico', 'l', 175000, 2.4, .6, 1.8, { use: 'look', at: front(.85) }],
  ['jukebox', 'Jukebox', 'lc', 27000, .9, .65, 1.55, { use: 'music', at: front(.7) }],
  ['classiccar', 'Carro clássico', 'l', 850000, 1.9, 4, 1.35, { where: 'out', use: 'look', at: [[1.5, 0, -PI / 2]], tints: ['#c9283a', '#2f8fb0', '#1f1e27', '#f2e6c8'] }],
]);
A('comercial', [
  ['shop-menu', 'Placa de cardápio', 'br', 95, .85, .55, 1.3, { model: 'menuboard' }],
  ['shop-cart', 'Carrinho de compras', 'bm', 145, .65, 1.1, 1, { model: 'cart' }],
  ['shop-shelf', 'Prateleira de cozinha', 'br', 230, 1.3, .25, .52, { model: 'k:wall_shelf_kitchen_hooks_decorated', on: 'wall', where: 'in' }],
]);
A('jardim', [
  ['shop-bush', 'Arbusto em vaso', 'bt', 75, .7, .7, .85, { model: 'plantbush' }],
  ['shop-plant', 'Planta alta em vaso', 'bt', 155, .65, .65, 1.65, { model: 'plantbig' }],
  ['shop-planter', 'Floreira', 'brt', 145, 1.25, .55, .85, { model: 'planter' }],
  ['shop-sandcastle', 'Castelo de areia', 'bt', 55, .75, .65, .56, { model: 'sandcastle', where: 'out' }],
]);
A('luz', [
  ['shop-pendant', 'Pendente de metal', 'bi', 125, .7, .7, .5, { model: 'lamp', on: 'ceil', where: 'in', use: 'lamp' }],
  ['shop-pendant-wood', 'Pendente de madeira', 'br', 170, .7, .7, .55, { model: 'lampwood', on: 'ceil', where: 'in', use: 'lamp' }],
  ['shop-stringlight', 'Cordão de luzes', 'bt', 145, 1.5, .25, .3, { model: 'stringlight', on: 'ceil', use: 'lamp' }],
]);
A('lazer', [
  ['shop-surfboards', 'Pranchas de surfe', 'bt', 250, .75, .55, 1.75, { model: 'surfboards', where: 'out' }],
  ['shop-lifebuoy', 'Boia salva-vidas', 'bt', 110, .6, .35, .65, { model: 'lifebuoy', where: 'out' }],
  ['shop-ball', 'Bola de praia', 'bt', 55, .45, .45, .45, { model: 'ball', where: 'out' }],
]);
export const ITEM = new Map(ITEMS3D.map(i => [i.id, i]));
/** Model of an item in one of its colours. */
export const modelOf = (i: Item, c = 0) => i.tints && c ? `${i.model}@${i.tints[c % i.tints.length]}` : i.model;
