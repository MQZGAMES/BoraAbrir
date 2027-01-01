/** The clothing shop: every piece is data. `fx` says how the piece is drawn; '@' stands for the colour the player picked. */
export type Sex = 'm' | 'f';
export type Slot = 'top' | 'bottom' | 'full' | 'shoes' | 'hat' | 'glasses' | 'ear' | 'neck' | 'wrist' | 'arm' | 'back' | 'apron';
/** t torso · h head · a both arms · l left arm · r right arm · g both legs */
export type Anchor = 't' | 'h' | 'a' | 'l' | 'r' | 'g';
export type PartUse = [part: string, anchor: Anchor, color: string];
export interface Fx {
  /** colour of the torso; 'skin' for bare */ body?: string;
  sleeves?: 'short' | 'long' | 'none'; /** colour of the sleeves when not the body colour */ arm?: string;
  legs?: 'long' | 'short' | 'bare'; /** colour of the trousers */ leg?: string;
  shoe?: string; hat?: string; parts?: PartUse[];
}
export interface Wear { id: string; slot: Slot; cat: string; name: string; price: number; colors: string[]; fx: Fx; only?: Sex; /** style of the cut: it only decides what comes first in the racks, anyone can wear it */ cut?: Sex; }
export const CATS: { id: string; name: string; icon: string }[] = [
  { id: 'body', name: 'Corpo', icon: 'user' }, { id: 'tops', name: 'Camisas', icon: 'style' }, { id: 'bottoms', name: 'Calças e saias', icon: 'pants' }, { id: 'suits', name: 'Ternos', icon: 'tie' }, { id: 'dresses', name: 'Vestidos', icon: 'dress' },
  { id: 'beach', name: 'Moda praia', icon: 'sun' }, { id: 'shoes', name: 'Calçados', icon: 'shoe' }, { id: 'hats', name: 'Chapéus', icon: 'hat' }, { id: 'glasses', name: 'Óculos', icon: 'glasses' },
  { id: 'ears', name: 'Brincos', icon: 'ear' }, { id: 'jewels', name: 'Joias', icon: 'gem' }, { id: 'watches', name: 'Relógios', icon: 'watch' }, { id: 'extras', name: 'Extras', icon: 'bag' },
];
const SOBER = ['#22304f', '#2b2d38', '#5a606e', '#4a3429', '#3e4a3d', '#8a7355'], TIES = ['#8f2330', '#22304f', '#2b2d38', '#1f5a4e', '#8a7355'], CHECK = ['#a8332e', '#2f5d8f', '#3f6b4a', '#6b5440', '#5a606e'], STEEL = ['#c9d1dc', '#ffc83d', '#4a4e5c'], TONES = ['#ffcb3d', '#ffffff', '#e8483f', '#ff8f5a', '#ff8fb5', '#8a63d2', '#3d7fe0', '#2fb0a5', '#58b368', '#2c3348'], DENIM = ['#35508f', '#5b86c9', '#22304f', '#3b3f4d', '#8a6a4f', '#f2e2c6', '#ffffff'], FINE = ['#22304f', '#2b2d38', '#7a7f8f', '#5b2150', '#8f2330', '#1f5a4e', '#f4f1ea', '#c8a46a'], GOLD = ['#ffc83d', '#dfe5f0', '#f2a58e'], LENS = ['#2b2d3a', '#7a4a2b', '#3d7fe0', '#e8483f', '#8a63d2', '#ff8fb5'], GEMS = ['#8fe8ff', '#ff5f7e', '#55d98f', '#a98bf0', '#ffffff'], W = '#ffffff';
const S = (t: string): PartUse => ['skirt', 't', t];
export const WEAR: Wear[] = [
  /* tops */
  { id: 'tee', slot: 'top', cat: 'tops', name: 'Camiseta básica', price: 0, colors: TONES, fx: { body: '@', sleeves: 'short' } },
  { id: 'stripe', slot: 'top', cat: 'tops', name: 'Camiseta listrada', price: 90, colors: TONES, fx: { body: W, sleeves: 'short', arm: '@', parts: [['stripes', 't', '@']] } },
  { id: 'heart', slot: 'top', cat: 'tops', name: 'Camiseta coração', price: 140, cut: 'f', colors: ['#ffffff', '#ffd6e4', '#2c3348', '#ffcb3d'], fx: { body: '@', sleeves: 'short', parts: [['t_heart', 't', '#f2486a']] } },
  { id: 'tank', slot: 'top', cat: 'tops', name: 'Regata', price: 120, colors: TONES, fx: { body: '@', sleeves: 'none' } },
  { id: 'polo', slot: 'top', cat: 'tops', name: 'Polo', price: 260, colors: TONES, fx: { body: '@', sleeves: 'short', parts: [['collar', 't', W], ['placket', 't', W]] } },
  { id: 'social', slot: 'top', cat: 'tops', name: 'Camisa social', price: 480, colors: ['#ffffff', '#cfe3fb', '#ffd6e4', '#2c3348', '#e9dcf8'], fx: { body: '@', sleeves: 'long', parts: [['collar', 't', '@'], ['buttons', 't', '#8b93a8']] } },
  { id: 'hoodie', slot: 'top', cat: 'tops', name: 'Moletom', price: 620, colors: TONES, fx: { body: '@', sleeves: 'long', parts: [['hood', 't', '@'], ['pocket', 't', '@']] } },
  { id: 'vest', slot: 'top', cat: 'tops', name: 'Camisa com colete', price: 1400, cut: 'm', colors: FINE, fx: { body: W, sleeves: 'long', parts: [['jacket', 't', '@'], ['buttons', 't', '#c9a45a'], ['tie', 't', '#8f2330']] } },
  { id: 'denimj', slot: 'top', cat: 'tops', name: 'Jaqueta jeans', price: 2200, colors: DENIM, fx: { body: W, sleeves: 'long', arm: '@', parts: [['jacket', 't', '@'], ['collar', 't', '@']] } },
  { id: 'leather', slot: 'top', cat: 'tops', name: 'Jaqueta de couro', price: 9500, cut: 'm', colors: ['#2b2d38', '#6b3d27', '#8f2330'], fx: { body: W, sleeves: 'long', arm: '@', parts: [['jacket', 't', '@'], ['lapel', 't', '#4a4d5c'], ['belt', 't', '#3b3f4d']] } },
  { id: 'henley', slot: 'top', cat: 'tops', name: 'Camiseta com botões', price: 220, cut: 'm', colors: ['#5a606e', '#f2ece0', '#22304f', '#5f2a2a', '#3e4a3d'], fx: { body: '@', sleeves: 'long', parts: [['henley', 't', '@']] } },
  { id: 'flannel', slot: 'top', cat: 'tops', name: 'Camisa xadrez', price: 380, cut: 'm', colors: CHECK, fx: { body: '@', sleeves: 'long', parts: [['plaid', 't', '#23242d'], ['plaidline', 't', '#e9dcc4'], ['plaidarm', 'a', '#23242d'], ['collar', 't', '@'], ['buttons', 't', '#e9dcc4']] } },
  { id: 'turtle', slot: 'top', cat: 'tops', name: 'Gola alta', price: 560, cut: 'm', colors: ['#2b2d38', '#5a606e', '#22304f', '#f2ece0', '#4a3429'], fx: { body: '@', sleeves: 'long', parts: [['turtle', 't', '@']] } },
  { id: 'tieshirt', slot: 'top', cat: 'tops', name: 'Camisa com gravata', price: 850, cut: 'm', colors: TIES, fx: { body: W, sleeves: 'long', parts: [['collar', 't', W], ['longtie', 't', '@']] } },
  { id: 'bomber', slot: 'top', cat: 'tops', name: 'Jaqueta bomber', price: 2900, cut: 'm', colors: ['#3e4a3d', '#2b2d38', '#22304f', '#6b3d27', '#5f2a2a'], fx: { body: '@', sleeves: 'long', parts: [['zipped', 't', '@'], ['ribs', 't', '@']] } },
  { id: 'puffer', slot: 'top', cat: 'tops', name: 'Jaqueta de frio', price: 4600, cut: 'm', colors: ['#2b2d38', '#22304f', '#3e4a3d', '#a8332e', '#c8763a'], fx: { body: '@', sleeves: 'long', parts: [['puffer', 't', '@'], ['puffarm', 'a', '@']] } },
  { id: 'blazer', slot: 'top', cat: 'tops', name: 'Blazer com gola alta', price: 6800, cut: 'm', colors: ['#5a606e', '#22304f', '#8a7355', '#4a3429', '#2b2d38'], fx: { body: '#1f2129', sleeves: 'long', arm: '@', parts: [['turtle', 't', '#1f2129'], ['vjacket', 't', '@'], ['vlapel', 't', '@'], ['twobtn', 't', '#2a2018']] } },
  { id: 'overcoat', slot: 'top', cat: 'tops', name: 'Sobretudo', price: 19000, cut: 'm', colors: ['#8a7355', '#2b2d38', '#22304f', '#5a606e'], fx: { body: '#2b2d38', sleeves: 'long', arm: '@', parts: [['turtle', 't', '#2b2d38'], ['coat', 't', '@'], ['coatlapel', 't', '@']] } },
  /* bottoms */
  { id: 'jeans', slot: 'bottom', cat: 'bottoms', name: 'Calça jeans', price: 0, colors: DENIM, fx: { legs: 'long', leg: '@' } },
  { id: 'shorts', slot: 'bottom', cat: 'bottoms', name: 'Bermuda', price: 110, colors: [...DENIM, '#58b368', '#e8483f'], fx: { legs: 'short', leg: '@' } },
  { id: 'miniskirt', slot: 'bottom', cat: 'bottoms', name: 'Saia rodada', price: 180, cut: 'f', colors: TONES, fx: { legs: 'bare', parts: [S('@')] } },
  { id: 'pleated', slot: 'bottom', cat: 'bottoms', name: 'Saia midi', price: 420, cut: 'f', colors: [...FINE, '#ff8fb5'], fx: { legs: 'bare', parts: [['midi', 't', '@']] } },
  { id: 'overall', slot: 'bottom', cat: 'bottoms', name: 'Jardineira', price: 540, colors: DENIM, fx: { legs: 'long', leg: '@', parts: [['bib', 't', '@']] } },
  { id: 'slacks', slot: 'bottom', cat: 'bottoms', name: 'Calça social', price: 700, colors: FINE, fx: { legs: 'long', leg: '@', parts: [['belt', 't', '#3b2a22']] } },
  { id: 'jogger', slot: 'bottom', cat: 'bottoms', name: 'Calça de treino', price: 240, cut: 'm', colors: ['#2b2d38', '#5a606e', '#22304f', '#a8332e'], fx: { legs: 'long', leg: '@', parts: [['legstripe', 'g', W], ['waist', 't', W]] } },
  { id: 'cargo', slot: 'bottom', cat: 'bottoms', name: 'Calça cargo', price: 360, cut: 'm', colors: ['#5d6247', '#8a7355', '#2b2d38', '#5a606e', '#4a3429'], fx: { legs: 'long', leg: '@', parts: [['cargo', 'g', '@'], ['belt', 't', '#3b2a22']] } },
  { id: 'tailored', slot: 'bottom', cat: 'bottoms', name: 'Calça de alfaiataria', price: 1700, cut: 'm', colors: SOBER, fx: { legs: 'long', leg: '@', parts: [['crease', 'g', '@'], ['belt', 't', '#1f1a18']] } },
  /* suits */
  { id: 'suit', slot: 'full', cat: 'suits', name: 'Terno clássico', price: 4200, colors: FINE, fx: { body: W, sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['jacket', 't', '@'], ['lapel', 't', '@'], ['collar', 't', W], ['tie', 't', '#c9302c']] } },
  { id: 'pantsuit', slot: 'full', cat: 'suits', name: 'Terninho', price: 5800, cut: 'f', colors: ['#ff8fb5', '#f4f1ea', ...FINE], fx: { body: '#fff6e8', sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['jacket', 't', '@'], ['lapel', 't', '@'], ['belt', 't', '#c9a45a']] } },
  { id: 'exec', slot: 'full', cat: 'suits', name: 'Terno executivo', price: 8500, cut: 'm', colors: ['#2b2d38', '#22304f', '#5a606e', '#4a3429'], fx: { body: W, sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['collar', 't', W], ['vtie', 't', '#22262f'], ['vjacket', 't', '@'], ['vlapel', 't', '@'], ['twobtn', 't', '#15161c'], ['hanky', 't', W], ['crease', 'g', '@']] } },
  { id: 'threepiece', slot: 'full', cat: 'suits', name: 'Terno com colete', price: 15000, cut: 'm', colors: ['#22304f', '#5a606e', '#4a3429', '#2b2d38', '#3e4a3d'], fx: { body: W, sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['collar', 't', W], ['vtie', 't', '#7a2430'], ['waistcoat', 't', '@'], ['jacket', 't', '@'], ['lapel', 't', '@'], ['hanky', 't', W], ['crease', 'g', '@']] } },
  { id: 'pinstripe', slot: 'full', cat: 'suits', name: 'Terno risca de giz', price: 24000, cut: 'm', colors: ['#22304f', '#2b2d38', '#5a606e'], fx: { body: W, sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['collar', 't', W], ['vtie', 't', '#7a2430'], ['vjacket', 't', '@'], ['pins', 't', '#aab4c8'], ['pinarm', 'a', '#aab4c8'], ['pinleg', 'g', '#aab4c8'], ['peak', 't', '@'], ['twobtn', 't', '#15161c'], ['hanky', 't', W]] } },
  { id: 'double', slot: 'full', cat: 'suits', name: 'Terno transpassado', price: 62000, cut: 'm', colors: ['#22304f', '#5a606e', '#2b2d38', '#8a7355'], fx: { body: W, sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['collar', 't', W], ['vtie', 't', '#22262f'], ['vjacket', 't', '@'], ['peak', 't', '@'], ['sixbtn', 't', '#ffd36b'], ['hanky', 't', W], ['crease', 'g', '@']] } },
  { id: 'coatsuit', slot: 'full', cat: 'suits', name: 'Terno com sobretudo', price: 140000, cut: 'm', colors: ['#8a7355', '#2b2d38', '#22304f', '#5a606e'], fx: { body: W, sleeves: 'long', arm: '@', legs: 'long', leg: '#23252f', parts: [['collar', 't', W], ['vtie', 't', '#7a2430'], ['vjacket', 't', '#23252f'], ['coat', 't', '@'], ['coatlapel', 't', '@'], ['twobtn', 't', '#15161c']] } },
  { id: 'tux', slot: 'full', cat: 'suits', name: 'Smoking', price: 38000, colors: ['#2b2d38', '#f4f1ea', '#8f2330', '#22304f'], fx: { body: W, sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['jacket', 't', '@'], ['lapel', 't', '#1b1c24'], ['bowtie', 't', '#1b1c24'], ['buttons', 't', '#1b1c24']] } },
  { id: 'goldsuit', slot: 'full', cat: 'suits', name: 'Terno de gala', price: 900000, colors: ['#e9b637', '#cfd6e4', '#8a63d2', '#1f8f77'], fx: { body: '#2b2d38', sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['jacket', 't', '@'], ['lapel', 't', '#fff1c2'], ['bowtie', 't', '#fff1c2'], ['sparkle', 't', W]] } },
  /* dresses */
  { id: 'sundress', slot: 'full', cat: 'dresses', name: 'Vestido de verão', price: 380, cut: 'f', colors: TONES, fx: { body: '@', sleeves: 'none', legs: 'bare', parts: [S('@'), ['flowers', 't', W]] } },
  { id: 'dotdress', slot: 'full', cat: 'dresses', name: 'Vestido de bolinhas', price: 1300, cut: 'f', colors: ['#e8483f', '#2c3348', '#ff8fb5', '#2fb0a5', '#ffcb3d'], fx: { body: '@', sleeves: 'short', legs: 'bare', parts: [S('@'), ['dots', 't', W], ['belt', 't', W]] } },
  { id: 'cocktail', slot: 'full', cat: 'dresses', name: 'Vestido de festa', price: 12000, cut: 'f', colors: ['#8f2330', '#2b2d38', '#8a63d2', '#1f8f77', '#ff8fb5'], fx: { body: '@', sleeves: 'none', legs: 'bare', parts: [['midi', 't', '@'], ['belt', 't', '#ffc83d']] } },
  { id: 'gown', slot: 'full', cat: 'dresses', name: 'Vestido de gala', price: 260000, cut: 'f', colors: ['#c9302c', '#3d7fe0', '#e9b637', '#8a63d2', '#f4f1ea', '#1f8f77'], fx: { body: '@', sleeves: 'none', legs: 'bare', parts: [['gown', 't', '@'], ['sparkle', 't', W], ['glitter', 't', W], ['belt', 't', '#ffe08a']] } },
  /* beach */
  { id: 'surf', slot: 'bottom', cat: 'beach', name: 'Bermuda de surfe', price: 160, colors: ['#3d7fe0', '#ff8f5a', '#2fb0a5', '#ff5f8f', '#ffcb3d'], fx: { legs: 'short', leg: '@', parts: [['waist', 't', W]] } },
  { id: 'bare', slot: 'top', cat: 'beach', name: 'Sem camisa', price: 0, colors: ['#e9ae80'], only: 'm', fx: { body: 'skin', sleeves: 'none' } },
  { id: 'hawaii', slot: 'top', cat: 'beach', name: 'Camisa florida', price: 340, colors: ['#2fb0a5', '#e8483f', '#3d7fe0', '#ff8fb5', '#2c3348'], fx: { body: '@', sleeves: 'short', parts: [['flowers', 't', '#fff3b8'], ['collar', 't', '@']] } },
  { id: 'lycra', slot: 'top', cat: 'beach', name: 'Camisa de lycra', price: 420, colors: ['#3d7fe0', '#2c3348', '#ff8f5a', '#2fb0a5', '#ff5f8f'], fx: { body: '@', sleeves: 'long', parts: [['tee', 't', W]] } },
  { id: 'swimsuit', slot: 'full', cat: 'beach', name: 'Maiô com saidinha', price: 450, cut: 'f', colors: ['#e8483f', '#2c3348', '#2fb0a5', '#ff8fb5', '#ffcb3d'], fx: { body: '@', sleeves: 'none', legs: 'bare', parts: [['stripes', 't', W], ['sarong', 't', '@']] } },
  { id: 'kaftan', slot: 'full', cat: 'beach', name: 'Saída de praia', price: 1600, cut: 'f', colors: ['#ffffff', '#ffd6a8', '#a8e2dc', '#ffc2d8'], fx: { body: '@', sleeves: 'long', legs: 'bare', parts: [['midi', 't', '@'], ['flowers', 't', '#ff8f5a']] } },
  /* shoes */
  { id: 'sneakers', slot: 'shoes', cat: 'shoes', name: 'Tênis', price: 0, colors: ['#ffffff', '#e8483f', '#3b3f4d', '#3d7fe0', '#ffcb3d', '#ff8fb5'], fx: { shoe: 'shoe' } },
  { id: 'flipflop', slot: 'shoes', cat: 'shoes', name: 'Chinelo', price: 60, colors: ['#3d7fe0', '#ffcb3d', '#58b368', '#ff5f8f', '#ffffff'], fx: { shoe: 'flipflop' } },
  { id: 'boots', slot: 'shoes', cat: 'shoes', name: 'Botas', price: 900, colors: ['#6b3d27', '#2b2d38', '#c8a46a', '#8f2330'], fx: { shoe: 'boot' } },
  { id: 'dressshoe', slot: 'shoes', cat: 'shoes', name: 'Sapato social', price: 1500, colors: ['#2b2230', '#6b3d27', '#f4f1ea'], fx: { shoe: 'dressshoe' } },
  { id: 'combat', slot: 'shoes', cat: 'shoes', name: 'Coturno', price: 1300, cut: 'm', colors: ['#2b2d38', '#6b3d27', '#8a7355'], fx: { shoe: 'combat' } },
  { id: 'loafer', slot: 'shoes', cat: 'shoes', name: 'Mocassim', price: 2000, cut: 'm', colors: ['#6b3d27', '#2b2230', '#22304f', '#8a7355'], fx: { shoe: 'loafer' } },
  { id: 'oxford', slot: 'shoes', cat: 'shoes', name: 'Sapato oxford', price: 3400, cut: 'm', colors: ['#2b2230', '#5a3120', '#7a4a2b'], fx: { shoe: 'oxford' } },
  { id: 'heels', slot: 'shoes', cat: 'shoes', name: 'Salto alto', price: 2400, cut: 'f', colors: ['#e8483f', '#2b2d38', '#ffc83d', '#ff8fb5', '#dfe5f0'], fx: { shoe: 'heel' } },
  { id: 'goldsneak', slot: 'shoes', cat: 'shoes', name: 'Tênis dourado', price: 85000, colors: GOLD, fx: { shoe: 'shoe' } },
  /* hats */
  { id: 'cap', slot: 'hat', cat: 'hats', name: 'Boné', price: 80, colors: TONES, fx: { hat: 'cap' } },
  { id: 'bow', slot: 'hat', cat: 'hats', name: 'Laço', price: 130, cut: 'f', colors: ['#ff5f8f', '#e8483f', '#8a63d2', '#ffffff', '#ffcb3d'], fx: { parts: [['bow', 'h', '@']] } },
  { id: 'flower', slot: 'hat', cat: 'hats', name: 'Flor no cabelo', price: 150, cut: 'f', colors: ['#ff8fb5', '#ffcb3d', '#ffffff', '#e8483f'], fx: { parts: [['flower', 'h', '@']] } },
  { id: 'beanie', slot: 'hat', cat: 'hats', name: 'Gorro', price: 240, colors: TONES, fx: { hat: 'beanie' } },
  { id: 'straw', slot: 'hat', cat: 'hats', name: 'Chapéu de palha', price: 300, colors: ['#f4d08a', '#ffffff', '#e2a65d'], fx: { hat: 'straw' } },
  { id: 'beret', slot: 'hat', cat: 'hats', name: 'Boina', price: 520, colors: ['#c9302c', '#2c3348', '#8a6a4f', '#ff8fb5'], fx: { hat: 'beret' } },
  { id: 'headset', slot: 'hat', cat: 'hats', name: 'Fone de ouvido', price: 1200, colors: ['#7ff0c0', '#ff5fa2', '#ffcb3d', '#3d7fe0'], fx: { hat: 'headset' } },
  { id: 'flatcap', slot: 'hat', cat: 'hats', name: 'Boina italiana', price: 640, cut: 'm', colors: ['#5a606e', '#4a3429', '#2b2d38', '#8a7355'], fx: { hat: 'flatcap' } },
  { id: 'fedora', slot: 'hat', cat: 'hats', name: 'Chapéu fedora', price: 4200, cut: 'm', colors: ['#2b2d38', '#5a606e', '#4a3429', '#8a7355', '#22304f'], fx: { hat: 'fedora' } },
  { id: 'cowboy', slot: 'hat', cat: 'hats', name: 'Chapéu de boiadeiro', price: 2600, colors: ['#8a5a37', '#2b2d38', '#f2e2c6'], fx: { hat: 'cowboy' } },
  { id: 'chef', slot: 'hat', cat: 'hats', name: 'Chapéu de chef', price: 3200, colors: ['#ffffff', '#2b2d38'], fx: { hat: 'chef' } },
  { id: 'tophat', slot: 'hat', cat: 'hats', name: 'Cartola', price: 24000, colors: ['#22304f', '#2b2d38', '#8f2330'], fx: { hat: 'top' } },
  { id: 'tiara', slot: 'hat', cat: 'hats', name: 'Tiara de brilhantes', price: 480000, cut: 'f', colors: GOLD, fx: { parts: [['tiara', 'h', '@']] } },
  { id: 'crown', slot: 'hat', cat: 'hats', name: 'Coroa', price: 8e6, colors: GOLD, fx: { hat: 'crown' } },
  /* glasses */
  { id: 'gread', slot: 'glasses', cat: 'glasses', name: 'Óculos de grau', price: 100, colors: ['#2f3140', '#e8483f', '#8a5a37', '#3d7fe0'], fx: { parts: [['g_round', 'h', '@']] } },
  { id: 'gsun', slot: 'glasses', cat: 'glasses', name: 'Óculos de sol', price: 280, colors: LENS, fx: { parts: [['g_sun', 'h', '@']] } },
  { id: 'grect', slot: 'glasses', cat: 'glasses', name: 'Armação retangular', price: 320, cut: 'm', colors: ['#2b2d3a', '#4a3429', '#22304f', '#8b93a8'], fx: { parts: [['g_rect', 'h', '@']] } },
  { id: 'gclub', slot: 'glasses', cat: 'glasses', name: 'Armação clássica', price: 980, cut: 'm', colors: ['#2b2d3a', '#5a3120', '#22304f'], fx: { parts: [['g_club', 'h', '@']] } },
  { id: 'gcat', slot: 'glasses', cat: 'glasses', name: 'Óculos gatinho', price: 750, cut: 'f', colors: ['#e8483f', '#2b2d3a', '#ff8fb5', '#8a63d2'], fx: { parts: [['g_cat', 'h', '@']] } },
  { id: 'gheart', slot: 'glasses', cat: 'glasses', name: 'Óculos de coração', price: 1100, cut: 'f', colors: ['#ff5f7e', '#8a63d2', '#ffcb3d'], fx: { parts: [['g_heart', 'h', '@']] } },
  { id: 'gavi', slot: 'glasses', cat: 'glasses', name: 'Aviador', price: 7500, colors: ['#3a3f52', '#7a4a2b', '#2f7f73'], fx: { parts: [['g_avi', 'h', '@'], ['g_frame', 'h', '#ffc83d']] } },
  { id: 'ggold', slot: 'glasses', cat: 'glasses', name: 'Máscara de grife', price: 340000, colors: ['#ffc83d', '#dfe5f0', '#2b2d3a'], fx: { parts: [['g_mask', 'h', '@']] } },
  /* earrings */
  { id: 'studs', slot: 'ear', cat: 'ears', name: 'Brinco de bolinha', price: 200, colors: GOLD, fx: { parts: [['e_stud', 'h', '@']] } },
  { id: 'hoops', slot: 'ear', cat: 'ears', name: 'Argolas', price: 850, cut: 'f', colors: GOLD, fx: { parts: [['e_hoop', 'h', '@']] } },
  { id: 'pearlear', slot: 'ear', cat: 'ears', name: 'Brinco de pérola', price: 6400, cut: 'f', colors: ['#fff6ec', '#ffd8e2', '#4c5066'], fx: { parts: [['e_drop', 'h', '@']] } },
  { id: 'gemear', slot: 'ear', cat: 'ears', name: 'Brinco de pedra', price: 150000, colors: GEMS, fx: { parts: [['e_gem', 'h', '@'], ['e_stud', 'h', '#ffc83d']] } },
  /* jewels */
  { id: 'bracelet', slot: 'arm', cat: 'jewels', name: 'Pulseira', price: 350, colors: GOLD, fx: { parts: [['bracelet', 'r', '@']] } },
  { id: 'leatherb', slot: 'arm', cat: 'jewels', name: 'Pulseira de couro', price: 280, cut: 'm', colors: ['#4a3429', '#2b2d38', '#8a5a37'], fx: { parts: [['br_lea', 'r', '@']] } },
  { id: 'tag', slot: 'neck', cat: 'jewels', name: 'Plaquinha de aço', price: 750, cut: 'm', colors: STEEL, fx: { parts: [['n_tag', 't', '@']] } },
  { id: 'cuban', slot: 'neck', cat: 'jewels', name: 'Corrente grossa', price: 12000, cut: 'm', colors: ['#ffc83d', '#c9d1dc', '#4a4e5c'], fx: { parts: [['n_cuban', 't', '@']] } },
  { id: 'chain', slot: 'neck', cat: 'jewels', name: 'Corrente', price: 1800, colors: GOLD, fx: { parts: [['n_chain', 't', '@']] } },
  { id: 'pearls', slot: 'neck', cat: 'jewels', name: 'Colar de pérolas', price: 18000, cut: 'f', colors: ['#fff6ec', '#ffd8e2', '#4c5066'], fx: { parts: [['n_pearls', 't', '@']] } },
  { id: 'pendant', slot: 'neck', cat: 'jewels', name: 'Colar de pedra', price: 220000, colors: GEMS, fx: { parts: [['n_chain', 't', '#ffc83d'], ['n_gem', 't', '@']] } },
  { id: 'diamond', slot: 'neck', cat: 'jewels', name: 'Colar de diamantes', price: 5e6, cut: 'f', colors: ['#d8f6ff', '#ffe6ef', '#fff2c4'], fx: { parts: [['n_diamond', 't', '@']] } },
  /* watches */
  { id: 'digital', slot: 'wrist', cat: 'watches', name: 'Relógio digital', price: 180, colors: ['#2b2d3a', '#ff5f8f', '#3d7fe0', '#58b368', '#ffcb3d'], fx: { parts: [['w_digital', 'l', '@']] } },
  { id: 'classic', slot: 'wrist', cat: 'watches', name: 'Relógio de couro', price: 3600, colors: ['#6b3d27', '#2b2d3a', '#8f2330'], fx: { parts: [['w_classic', 'l', '@']] } },
  { id: 'steel', slot: 'wrist', cat: 'watches', name: 'Relógio de aço', price: 9800, cut: 'm', colors: STEEL, fx: { parts: [['w_steel', 'l', '@']] } },
  { id: 'chrono', slot: 'wrist', cat: 'watches', name: 'Cronógrafo', price: 46000, cut: 'm', colors: ['#c9d1dc', '#ffc83d', '#4a4e5c'], fx: { parts: [['w_chrono', 'l', '@']] } },
  { id: 'goldwatch', slot: 'wrist', cat: 'watches', name: 'Relógio de ouro', price: 420000, colors: GOLD, fx: { parts: [['w_gold', 'l', '@']] } },
  /* extras */
  { id: 'apron', slot: 'apron', cat: 'extras', name: 'Avental de trabalho', price: 0, colors: ['#3d6fd6', '#e8483f', '#ffffff', '#2c3e68', '#2fb0a5', '#ff5fa2', '#ffc63a'], fx: { parts: [['apron', 't', '@']] } },
  { id: 'scarf', slot: 'neck', cat: 'extras', name: 'Cachecol', price: 300, colors: TONES, fx: { parts: [['scarf', 't', '@']] } },
  { id: 'backpack', slot: 'back', cat: 'extras', name: 'Mochila', price: 680, colors: TONES, fx: { parts: [['backpack', 't', '@']] } },
  { id: 'briefcase', slot: 'back', cat: 'extras', name: 'Maleta executiva', price: 7400, cut: 'm', colors: ['#4a3429', '#2b2d38', '#7a4a2b'], fx: { parts: [['briefcase', 'r', '@']] } },
  { id: 'purse', slot: 'back', cat: 'extras', name: 'Bolsa', price: 5200, cut: 'f', colors: ['#8f2330', '#2b2d38', '#c8a46a', '#ff8fb5', '#f4f1ea'], fx: { parts: [['purse', 't', '@']] } },
  { id: 'cape', slot: 'back', cat: 'extras', name: 'Capa', price: 60000, colors: ['#c9302c', '#5b2150', '#22304f', '#1f8f77'], fx: { parts: [['cape', 't', '@']] } },
];
export const wearById = (id: string) => WEAR.find(w => w.id === id);
/** Body options: free for everyone. */
export const SKINTONES = ['#ffe0c8', '#f8c9a2', '#f2bd93', '#dfa172', '#c68a5b', '#a86d45', '#7f4e33', '#5f3a28'];
export const HAIRTONES = ['#2c211f', '#5a3825', '#8a5230', '#c98442', '#e9bd5c', '#a33f28', '#8a8f9c', '#f0ece6', '#ff7fae', '#6fa8ff', '#8f6be0', '#54c08f'];
export const HAIRCUTS: { id: string; name: string; cut?: Sex }[] = [
  { id: 'h_short', name: 'Curto' }, { id: 'h_side', name: 'Social', cut: 'm' }, { id: 'h_slick', name: 'Para trás', cut: 'm' }, { id: 'h_quiff', name: 'Topete', cut: 'm' }, { id: 'h_fade', name: 'Degradê', cut: 'm' }, { id: 'h_buzz', name: 'Militar', cut: 'm' }, { id: 'h_wavy', name: 'Médio' }, { id: 'h_manbun', name: 'Samurai', cut: 'm' }, { id: 'h_receding', name: 'Entradas', cut: 'm' }, { id: 'h_spike', name: 'Arrepiado' }, { id: 'h_curly', name: 'Cacheado' }, { id: 'h_bob', name: 'Chanel', cut: 'f' }, { id: 'h_long', name: 'Comprido', cut: 'f' }, { id: 'h_pony', name: 'Rabo de cavalo', cut: 'f' }, { id: 'h_bun', name: 'Coque', cut: 'f' }, { id: 'h_braids', name: 'Tranças', cut: 'f' }, { id: 'h_afro', name: 'Black power' }, { id: 'h_bald', name: 'Careca' },
];
/** Saved by position: new ones go at the end. */
export const BEARDS: { name: string; part?: string }[] = [{ name: 'Sem barba' }, { name: 'Barba curta', part: 'b_short' }, { name: 'Bigode', part: 'moustache' }, { name: 'Por fazer', part: 'b_stub' }, { name: 'Cavanhaque', part: 'b_goat' }, { name: 'Barba cheia', part: 'b_full' }, { name: 'Barba desenhada', part: 'b_strap' }, { name: 'Bigodão', part: 'b_walrus' }];
/** Faces; how each one is drawn is in gfx/faces.ts. */
export const FACES: { id: string; name: string }[] = [{ id: 'smile', name: 'Simpático' }, { id: 'serious', name: 'Sério' }, { id: 'square', name: 'Queixo forte' }, { id: 'charm', name: 'Galã' }, { id: 'mature', name: 'Maduro' }, { id: 'tough', name: 'Durão' }, { id: 'slim', name: 'Fino' }, { id: 'calm', name: 'Tranquilo' }];
/** What suits the body of the player comes first; nothing is hidden. */
export const sorted = <T extends { cut?: Sex }>(list: T[], sex: Sex) => { const r = (x: T) => x.cut ? x.cut === sex ? 0 : 2 : 1; return [...list].sort((a, b) => r(a) - r(b)); };

export interface LookSave { sex: Sex; skin: number; hair: string; hairC: number; face: string; beard: number; wear: Partial<Record<Slot, [id: string, color: number]>>; }
export const FREE = WEAR.filter(w => !w.price).map(w => w.id);
export const newLook = (): LookSave => ({ sex: 'm', skin: 2, hair: 'h_short', hairC: 1, face: 'smile', beard: 0, wear: { top: ['tee', 0], bottom: ['jeans', 0], shoes: ['sneakers', 0], apron: ['apron', 0] } });
/** Outfits sold for stars in version 1, turned into pieces of the new wardrobe. */
export const LEGACY: Record<string, [Slot, string, number][]> = {
  sun: [['top', 'hawaii', 0], ['bottom', 'shorts', 5], ['hat', 'straw', 0]], chef: [['top', 'social', 0], ['hat', 'chef', 0], ['apron', 'apron', 3]], neon: [['top', 'tee', 5], ['bottom', 'jeans', 3], ['hat', 'headset', 0], ['apron', 'apron', 5]],
  boss: [['full', 'suit', 0], ['hat', 'tophat', 0]], royal: [['full', 'suit', 4], ['hat', 'crown', 0], ['back', 'cape', 0]],
};
const SLOTS: Slot[] = ['top', 'bottom', 'full', 'shoes', 'hat', 'glasses', 'ear', 'neck', 'wrist', 'arm', 'back', 'apron'];
export function readLook(raw: unknown, owned: string[]): LookSave {
  const d = newLook(), s = (raw && typeof raw === 'object' ? raw : {}) as Partial<LookSave>, int = (n: unknown, max: number, f: number) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < max ? n as number : f;
  const out: LookSave = { sex: s.sex === 'f' ? 'f' : 'm', skin: int(s.skin, SKINTONES.length, d.skin), hair: HAIRCUTS.some(h => h.id === s.hair) ? s.hair! : d.hair, hairC: int(s.hairC, HAIRTONES.length, d.hairC), face: FACES.some(f => f.id === s.face) ? s.face! : d.face, beard: int(s.beard, BEARDS.length, 0), wear: {} };
  for (const k of SLOTS) { const v = s.wear?.[k]; if (!Array.isArray(v)) continue; const w = wearById(v[0]); if (w && w.slot === k && owned.includes(w.id) && (!w.only || w.only === out.sex)) out.wear[k] = [w.id, int(v[1], w.colors.length, 0)]; }
  return dressed(out, s.wear ? undefined : d.wear);
}
/** Nobody leaves without clothes: fills what is missing with the basics. */
export function dressed(l: LookSave, extra?: LookSave['wear']): LookSave { const w = l.wear; if (extra) Object.assign(w, { ...extra, ...w }); if (!w.full) { w.top ??= ['tee', 0]; w.bottom ??= ['jeans', 0]; } w.shoes ??= ['sneakers', 0]; return l; }
/** Puts a piece on (or takes it off) a copy of the look. */
export function tryOn(l: LookSave, id: string, color = 0): LookSave {
  const n: LookSave = { ...l, wear: { ...l.wear } }, w = wearById(id)!; n.wear[w.slot] = [id, color]; if (w.slot === 'full') { delete n.wear.top; delete n.wear.bottom; if (w.cat !== 'dresses') delete n.wear.apron; } if (w.slot === 'top' || w.slot === 'bottom') delete n.wear.full; if (w.cat === 'beach' || w.id === 'overall') delete n.wear.apron; return dressed(n);
}
export function takeOff(l: LookSave, slot: Slot): LookSave { const n: LookSave = { ...l, wear: { ...l.wear } }; delete n.wear[slot]; return dressed(n); }
/** Changing sex keeps every piece that suits both and swaps the face and hair when they are still the default ones. */
export function setSex(l: LookSave, sex: Sex): LookSave { const n: LookSave = { ...l, sex, wear: { ...l.wear } }; if (sex === 'f') { n.beard = 0; if (l.hair === 'h_short') n.hair = 'h_pony'; } else if (l.hair === 'h_pony') n.hair = 'h_short'; for (const k of SLOTS) { const w = n.wear[k] && wearById(n.wear[k]![0]); if (w?.only && w.only !== sex) delete n.wear[k]; } return dressed(n); }
