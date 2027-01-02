import type { Style } from './catalog';

/** Floors and wall finishes for shops and homes. Price per square metre of floor. */
export type Pattern = 'check' | 'wood' | 'tile' | 'herring' | 'sand' | 'marble' | 'carpet' | 'concrete' | 'hex' | 'grass' | 'deck' | 'stone';
export interface Floor { id: string; name: string; pat: Pattern; a: string; b: string; m2: number; style: Style; /** outdoors */ out?: true; }
export const FLOORS: Floor[] = [
  { id: 'pine', name: 'Pinho claro', pat: 'wood', a: '#e9c290', b: '#deb27c', m2: 6, style: 'basico' },
  { id: 'oak', name: 'Carvalho', pat: 'wood', a: '#c68c56', b: '#b87c48', m2: 9, style: 'rustico' },
  { id: 'walnut', name: 'Nogueira', pat: 'wood', a: '#8f5d3d', b: '#805034', m2: 22, style: 'classico' },
  { id: 'ash', name: 'Freixo acinzentado', pat: 'wood', a: '#d5cabd', b: '#c8bcae', m2: 16, style: 'minimal' },
  { id: 'herring', name: 'Espinha de peixe', pat: 'herring', a: '#d9a368', b: '#c78f55', m2: 45, style: 'classico' },
  { id: 'herringd', name: 'Espinha escura', pat: 'herring', a: '#6f4a36', b: '#5f3e2d', m2: 70, style: 'luxo' },
  { id: 'white', name: 'Porcelanato branco', pat: 'tile', a: '#f6f4f0', b: '#eceae6', m2: 14, style: 'moderno' },
  { id: 'mint', name: 'Ladrilho menta', pat: 'check', a: '#f4fbf6', b: '#bfe3d0', m2: 8, style: 'basico' },
  { id: 'chess', name: 'Xadrez preto e branco', pat: 'check', a: '#f8f5ef', b: '#4a4650', m2: 12, style: 'classico' },
  { id: 'rosec', name: 'Xadrez rosé', pat: 'check', a: '#fff3ee', b: '#f3c3b8', m2: 10, style: 'basico' },
  { id: 'terra', name: 'Terracota', pat: 'hex', a: '#d98a5f', b: '#c97a50', m2: 11, style: 'rustico' },
  { id: 'hexb', name: 'Hexagonal azul', pat: 'hex', a: '#dcebf2', b: '#a9cddd', m2: 18, style: 'moderno' },
  { id: 'cement', name: 'Cimento queimado', pat: 'concrete', a: '#c3c1c0', b: '#b3b1b1', m2: 13, style: 'industrial' },
  { id: 'graph', name: 'Grafite', pat: 'concrete', a: '#6d6f79', b: '#5f616b', m2: 20, style: 'industrial' },
  { id: 'carpetb', name: 'Carpete azul', pat: 'carpet', a: '#7f9fc9', b: '#7594bf', m2: 12, style: 'basico' },
  { id: 'carpetw', name: 'Carpete creme', pat: 'carpet', a: '#efe3cf', b: '#e6d8c1', m2: 24, style: 'minimal' },
  { id: 'marble', name: 'Mármore branco', pat: 'marble', a: '#f8f6f2', b: '#d9d4cd', m2: 190, style: 'luxo' },
  { id: 'marblek', name: 'Mármore negro', pat: 'marble', a: '#3a3c46', b: '#8d8a80', m2: 260, style: 'luxo' },
  { id: 'grass', name: 'Gramado', pat: 'grass', a: '#93cf66', b: '#84c25a', m2: 4, style: 'basico', out: true },
  { id: 'deckw', name: 'Deque de madeira', pat: 'deck', a: '#c89362', b: '#b88253', m2: 18, style: 'tropical', out: true },
  { id: 'deckg', name: 'Deque cinza', pat: 'deck', a: '#b9b0a8', b: '#a89f97', m2: 30, style: 'moderno', out: true },
  { id: 'slabs', name: 'Pedra clara', pat: 'stone', a: '#eee4d4', b: '#e0d4c1', m2: 15, style: 'basico', out: true },
  { id: 'slabg', name: 'Pedra cinza', pat: 'stone', a: '#cfd2d6', b: '#bfc3c8', m2: 24, style: 'minimal', out: true },
  { id: 'sand', name: 'Areia', pat: 'sand', a: '#f8dfa4', b: '#f0d291', m2: 3, style: 'tropical', out: true },
];
export interface Paint { id: string; name: string; c: string; /** skirting and lower band */ low: string; pat?: 'stripe' | 'brick' | 'panel' | 'tile' | 'leaf'; m2: number; style: Style; }
export const PAINTS: Paint[] = [
  { id: 'cream', name: 'Creme', c: '#fbeed8', low: '#e9d6b8', m2: 3, style: 'basico' },
  { id: 'snow', name: 'Branco neve', c: '#f7f6f3', low: '#e2e0dc', m2: 3, style: 'minimal' },
  { id: 'sky', name: 'Azul céu', c: '#cfe6f3', low: '#a9cfe4', m2: 4, style: 'basico' },
  { id: 'sage', name: 'Verde sálvia', c: '#cfdcc2', low: '#a9be97', m2: 4, style: 'rustico' },
  { id: 'peach', name: 'Pêssego', c: '#ffd9c0', low: '#f4b795', m2: 4, style: 'basico' },
  { id: 'rose', name: 'Rosa antigo', c: '#f0cdd0', low: '#dba6ac', m2: 4, style: 'classico' },
  { id: 'lilac', name: 'Lavanda', c: '#dcd3f0', low: '#b9abdc', m2: 4, style: 'basico' },
  { id: 'sun', name: 'Amarelo sol', c: '#ffe7a6', low: '#f4cc6c', m2: 4, style: 'tropical' },
  { id: 'navy', name: 'Azul noite', c: '#4a5f86', low: '#384a6d', m2: 9, style: 'classico' },
  { id: 'forest', name: 'Verde floresta', c: '#5d7f6a', low: '#46644f', m2: 9, style: 'classico' },
  { id: 'greys', name: 'Cinza urbano', c: '#c9ccd2', low: '#a4a9b3', m2: 5, style: 'industrial' },
  { id: 'stripes', name: 'Listras clássicas', c: '#f6ead6', low: '#c99f6a', pat: 'stripe', m2: 14, style: 'classico' },
  { id: 'bricks', name: 'Tijolinho', c: '#d08a6a', low: '#b06a4c', pat: 'brick', m2: 12, style: 'industrial' },
  { id: 'brickw', name: 'Tijolo branco', c: '#f1ece6', low: '#d5cdc4', pat: 'brick', m2: 16, style: 'moderno' },
  { id: 'wood', name: 'Ripado de madeira', c: '#c99463', low: '#a87546', pat: 'panel', m2: 30, style: 'tropical' },
  { id: 'boiser', name: 'Boiserie', c: '#eee7dc', low: '#d8cdbb', pat: 'panel', m2: 60, style: 'luxo' },
  { id: 'azul', name: 'Azulejo', c: '#eaf4f7', low: '#8fc1d6', pat: 'tile', m2: 11, style: 'moderno' },
  { id: 'jungle', name: 'Papel folhagem', c: '#dfead2', low: '#6f9d6a', pat: 'leaf', m2: 26, style: 'tropical' },
];
export const floorOf = (id: string | undefined, d: string) => FLOORS.find(f => f.id === id) ?? FLOORS.find(f => f.id === d)!;
export const paintOf = (id: string | undefined, d: string) => PAINTS.find(f => f.id === id) ?? PAINTS.find(f => f.id === d)!;
