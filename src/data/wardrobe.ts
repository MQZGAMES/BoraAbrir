/** The clothing shop: every piece is data. `fx` says how the piece is drawn; '@' stands for the colour the player picked. */
export type Sex = 'm' | 'f';
export type Slot = 'top' | 'bottom' | 'full' | 'shoes' | 'hat' | 'glasses' | 'ear' | 'neck' | 'wrist' | 'arm' | 'back' | 'apron';
/** t torso · h head · a both arms · l left arm · r right arm */
export type Anchor = 't' | 'h' | 'a' | 'l' | 'r';
export type PartUse = [part: string, anchor: Anchor, color: string];
export interface Fx {
  /** colour of the torso; 'skin' for bare */ body?: string;
  sleeves?: 'short' | 'long' | 'none'; /** colour of the sleeves when not the body colour */ arm?: string;
  legs?: 'long' | 'short' | 'bare'; /** colour of the trousers */ leg?: string;
  shoe?: string; hat?: string; parts?: PartUse[];
}
export interface Wear { id: string; slot: Slot; cat: string; name: string; price: number; colors: string[]; fx: Fx; only?: Sex; }
export const CATS: { id: string; name: string; icon: string }[] = [
  { id: 'body', name: 'Corpo', icon: 'user' }, { id: 'tops', name: 'Camisas', icon: 'style' }, { id: 'bottoms', name: 'Calças e saias', icon: 'pants' }, { id: 'suits', name: 'Ternos', icon: 'tie' }, { id: 'dresses', name: 'Vestidos', icon: 'dress' },
  { id: 'beach', name: 'Moda praia', icon: 'sun' }, { id: 'shoes', name: 'Calçados', icon: 'shoe' }, { id: 'hats', name: 'Chapéus', icon: 'hat' }, { id: 'glasses', name: 'Óculos', icon: 'glasses' },
  { id: 'ears', name: 'Brincos', icon: 'ear' }, { id: 'jewels', name: 'Joias', icon: 'gem' }, { id: 'watches', name: 'Relógios', icon: 'watch' }, { id: 'extras', name: 'Extras', icon: 'bag' },
];
const TONES = ['#ffcb3d', '#ffffff', '#e8483f', '#ff8f5a', '#ff8fb5', '#8a63d2', '#3d7fe0', '#2fb0a5', '#58b368', '#2c3348'], DENIM = ['#35508f', '#5b86c9', '#22304f', '#3b3f4d', '#8a6a4f', '#f2e2c6', '#ffffff'], FINE = ['#22304f', '#2b2d38', '#7a7f8f', '#5b2150', '#8f2330', '#1f5a4e', '#f4f1ea', '#c8a46a'], GOLD = ['#ffc83d', '#dfe5f0', '#f2a58e'], LENS = ['#2b2d3a', '#7a4a2b', '#3d7fe0', '#e8483f', '#8a63d2', '#ff8fb5'], GEMS = ['#8fe8ff', '#ff5f7e', '#55d98f', '#a98bf0', '#ffffff'], W = '#ffffff';
const S = (t: string): PartUse => ['skirt', 't', t];
export const WEAR: Wear[] = [
  /* tops */
  { id: 'tee', slot: 'top', cat: 'tops', name: 'Camiseta básica', price: 0, colors: TONES, fx: { body: '@', sleeves: 'short' } },
  { id: 'stripe', slot: 'top', cat: 'tops', name: 'Camiseta listrada', price: 90, colors: TONES, fx: { body: W, sleeves: 'short', arm: '@', parts: [['stripes', 't', '@']] } },
  { id: 'heart', slot: 'top', cat: 'tops', name: 'Camiseta coração', price: 140, colors: ['#ffffff', '#ffd6e4', '#2c3348', '#ffcb3d'], fx: { body: '@', sleeves: 'short', parts: [['t_heart', 't', '#f2486a']] } },
  { id: 'tank', slot: 'top', cat: 'tops', name: 'Regata', price: 120, colors: TONES, fx: { body: '@', sleeves: 'none' } },
  { id: 'polo', slot: 'top', cat: 'tops', name: 'Polo', price: 260, colors: TONES, fx: { body: '@', sleeves: 'short', parts: [['collar', 't', W], ['placket', 't', W]] } },
  { id: 'social', slot: 'top', cat: 'tops', name: 'Camisa social', price: 480, colors: ['#ffffff', '#cfe3fb', '#ffd6e4', '#2c3348', '#e9dcf8'], fx: { body: '@', sleeves: 'long', parts: [['collar', 't', '@'], ['buttons', 't', '#8b93a8']] } },
  { id: 'hoodie', slot: 'top', cat: 'tops', name: 'Moletom', price: 620, colors: TONES, fx: { body: '@', sleeves: 'long', parts: [['hood', 't', '@'], ['pocket', 't', '@']] } },
  { id: 'vest', slot: 'top', cat: 'tops', name: 'Camisa com colete', price: 1400, colors: FINE, fx: { body: W, sleeves: 'long', parts: [['jacket', 't', '@'], ['buttons', 't', '#c9a45a'], ['tie', 't', '#8f2330']] } },
  { id: 'denimj', slot: 'top', cat: 'tops', name: 'Jaqueta jeans', price: 2200, colors: DENIM, fx: { body: W, sleeves: 'long', arm: '@', parts: [['jacket', 't', '@'], ['collar', 't', '@']] } },
  { id: 'leather', slot: 'top', cat: 'tops', name: 'Jaqueta de couro', price: 9500, colors: ['#2b2d38', '#6b3d27', '#8f2330'], fx: { body: W, sleeves: 'long', arm: '@', parts: [['jacket', 't', '@'], ['lapel', 't', '#4a4d5c'], ['belt', 't', '#3b3f4d']] } },
  /* bottoms */
  { id: 'jeans', slot: 'bottom', cat: 'bottoms', name: 'Calça jeans', price: 0, colors: DENIM, fx: { legs: 'long', leg: '@' } },
  { id: 'shorts', slot: 'bottom', cat: 'bottoms', name: 'Bermuda', price: 110, colors: [...DENIM, '#58b368', '#e8483f'], fx: { legs: 'short', leg: '@' } },
  { id: 'miniskirt', slot: 'bottom', cat: 'bottoms', name: 'Saia rodada', price: 180, colors: TONES, fx: { legs: 'bare', parts: [S('@')] } },
  { id: 'pleated', slot: 'bottom', cat: 'bottoms', name: 'Saia midi', price: 420, colors: [...FINE, '#ff8fb5'], fx: { legs: 'bare', parts: [['midi', 't', '@']] } },
  { id: 'overall', slot: 'bottom', cat: 'bottoms', name: 'Jardineira', price: 540, colors: DENIM, fx: { legs: 'long', leg: '@', parts: [['bib', 't', '@']] } },
  { id: 'slacks', slot: 'bottom', cat: 'bottoms', name: 'Calça social', price: 700, colors: FINE, fx: { legs: 'long', leg: '@', parts: [['belt', 't', '#3b2a22']] } },
  /* suits */
  { id: 'suit', slot: 'full', cat: 'suits', name: 'Terno clássico', price: 4200, colors: FINE, fx: { body: W, sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['jacket', 't', '@'], ['lapel', 't', '@'], ['collar', 't', W], ['tie', 't', '#c9302c']] } },
  { id: 'pantsuit', slot: 'full', cat: 'suits', name: 'Terninho', price: 5800, colors: ['#ff8fb5', '#f4f1ea', ...FINE], fx: { body: '#fff6e8', sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['jacket', 't', '@'], ['lapel', 't', '@'], ['belt', 't', '#c9a45a']] } },
  { id: 'tux', slot: 'full', cat: 'suits', name: 'Smoking', price: 38000, colors: ['#2b2d38', '#f4f1ea', '#8f2330', '#22304f'], fx: { body: W, sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['jacket', 't', '@'], ['lapel', 't', '#1b1c24'], ['bowtie', 't', '#1b1c24'], ['buttons', 't', '#1b1c24']] } },
  { id: 'goldsuit', slot: 'full', cat: 'suits', name: 'Terno de gala', price: 900000, colors: ['#e9b637', '#cfd6e4', '#8a63d2', '#1f8f77'], fx: { body: '#2b2d38', sleeves: 'long', arm: '@', legs: 'long', leg: '@', parts: [['jacket', 't', '@'], ['lapel', 't', '#fff1c2'], ['bowtie', 't', '#fff1c2'], ['sparkle', 't', W]] } },
  /* dresses */
  { id: 'sundress', slot: 'full', cat: 'dresses', name: 'Vestido de verão', price: 380, colors: TONES, fx: { body: '@', sleeves: 'none', legs: 'bare', parts: [S('@'), ['flowers', 't', W]] } },
  { id: 'dotdress', slot: 'full', cat: 'dresses', name: 'Vestido de bolinhas', price: 1300, colors: ['#e8483f', '#2c3348', '#ff8fb5', '#2fb0a5', '#ffcb3d'], fx: { body: '@', sleeves: 'short', legs: 'bare', parts: [S('@'), ['dots', 't', W], ['belt', 't', W]] } },
  { id: 'cocktail', slot: 'full', cat: 'dresses', name: 'Vestido de festa', price: 12000, colors: ['#8f2330', '#2b2d38', '#8a63d2', '#1f8f77', '#ff8fb5'], fx: { body: '@', sleeves: 'none', legs: 'bare', parts: [['midi', 't', '@'], ['belt', 't', '#ffc83d']] } },
  { id: 'gown', slot: 'full', cat: 'dresses', name: 'Vestido de gala', price: 260000, colors: ['#c9302c', '#3d7fe0', '#e9b637', '#8a63d2', '#f4f1ea', '#1f8f77'], fx: { body: '@', sleeves: 'none', legs: 'bare', parts: [['gown', 't', '@'], ['sparkle', 't', W], ['glitter', 't', W], ['belt', 't', '#ffe08a']] } },
  /* beach */
  { id: 'surf', slot: 'bottom', cat: 'beach', name: 'Bermuda de surfe', price: 160, colors: ['#3d7fe0', '#ff8f5a', '#2fb0a5', '#ff5f8f', '#ffcb3d'], fx: { legs: 'short', leg: '@', parts: [['waist', 't', W]] } },
  { id: 'bare', slot: 'top', cat: 'beach', name: 'Sem camisa', price: 0, colors: ['#e9ae80'], only: 'm', fx: { body: 'skin', sleeves: 'none' } },
  { id: 'hawaii', slot: 'top', cat: 'beach', name: 'Camisa florida', price: 340, colors: ['#2fb0a5', '#e8483f', '#3d7fe0', '#ff8fb5', '#2c3348'], fx: { body: '@', sleeves: 'short', parts: [['flowers', 't', '#fff3b8'], ['collar', 't', '@']] } },
  { id: 'lycra', slot: 'top', cat: 'beach', name: 'Camisa de lycra', price: 420, colors: ['#3d7fe0', '#2c3348', '#ff8f5a', '#2fb0a5', '#ff5f8f'], fx: { body: '@', sleeves: 'long', parts: [['tee', 't', W]] } },
  { id: 'swimsuit', slot: 'full', cat: 'beach', name: 'Maiô com saidinha', price: 450, colors: ['#e8483f', '#2c3348', '#2fb0a5', '#ff8fb5', '#ffcb3d'], fx: { body: '@', sleeves: 'none', legs: 'bare', parts: [['stripes', 't', W], ['sarong', 't', '@']] } },
  { id: 'kaftan', slot: 'full', cat: 'beach', name: 'Saída de praia', price: 1600, colors: ['#ffffff', '#ffd6a8', '#a8e2dc', '#ffc2d8'], fx: { body: '@', sleeves: 'long', legs: 'bare', parts: [['midi', 't', '@'], ['flowers', 't', '#ff8f5a']] } },
  /* shoes */
  { id: 'sneakers', slot: 'shoes', cat: 'shoes', name: 'Tênis', price: 0, colors: ['#ffffff', '#e8483f', '#3b3f4d', '#3d7fe0', '#ffcb3d', '#ff8fb5'], fx: { shoe: 'shoe' } },
  { id: 'flipflop', slot: 'shoes', cat: 'shoes', name: 'Chinelo', price: 60, colors: ['#3d7fe0', '#ffcb3d', '#58b368', '#ff5f8f', '#ffffff'], fx: { shoe: 'flipflop' } },
  { id: 'boots', slot: 'shoes', cat: 'shoes', name: 'Botas', price: 900, colors: ['#6b3d27', '#2b2d38', '#c8a46a', '#8f2330'], fx: { shoe: 'boot' } },
  { id: 'dressshoe', slot: 'shoes', cat: 'shoes', name: 'Sapato social', price: 1500, colors: ['#2b2230', '#6b3d27', '#f4f1ea'], fx: { shoe: 'dressshoe' } },
  { id: 'heels', slot: 'shoes', cat: 'shoes', name: 'Salto alto', price: 2400, colors: ['#e8483f', '#2b2d38', '#ffc83d', '#ff8fb5', '#dfe5f0'], fx: { shoe: 'heel' } },
  { id: 'goldsneak', slot: 'shoes', cat: 'shoes', name: 'Tênis dourado', price: 85000, colors: GOLD, fx: { shoe: 'shoe' } },
  /* hats */
  { id: 'cap', slot: 'hat', cat: 'hats', name: 'Boné', price: 80, colors: TONES, fx: { hat: 'cap' } },
  { id: 'bow', slot: 'hat', cat: 'hats', name: 'Laço', price: 130, colors: ['#ff5f8f', '#e8483f', '#8a63d2', '#ffffff', '#ffcb3d'], fx: { parts: [['bow', 'h', '@']] } },
  { id: 'flower', slot: 'hat', cat: 'hats', name: 'Flor no cabelo', price: 150, colors: ['#ff8fb5', '#ffcb3d', '#ffffff', '#e8483f'], fx: { parts: [['flower', 'h', '@']] } },
  { id: 'beanie', slot: 'hat', cat: 'hats', name: 'Gorro', price: 240, colors: TONES, fx: { hat: 'beanie' } },
  { id: 'straw', slot: 'hat', cat: 'hats', name: 'Chapéu de palha', price: 300, colors: ['#f4d08a', '#ffffff', '#e2a65d'], fx: { hat: 'straw' } },
  { id: 'beret', slot: 'hat', cat: 'hats', name: 'Boina', price: 520, colors: ['#c9302c', '#2c3348', '#8a6a4f', '#ff8fb5'], fx: { hat: 'beret' } },
  { id: 'headset', slot: 'hat', cat: 'hats', name: 'Fone de ouvido', price: 1200, colors: ['#7ff0c0', '#ff5fa2', '#ffcb3d', '#3d7fe0'], fx: { hat: 'headset' } },
  { id: 'cowboy', slot: 'hat', cat: 'hats', name: 'Chapéu de boiadeiro', price: 2600, colors: ['#8a5a37', '#2b2d38', '#f2e2c6'], fx: { hat: 'cowboy' } },
  { id: 'chef', slot: 'hat', cat: 'hats', name: 'Chapéu de chef', price: 3200, colors: ['#ffffff', '#2b2d38'], fx: { hat: 'chef' } },
  { id: 'tophat', slot: 'hat', cat: 'hats', name: 'Cartola', price: 24000, colors: ['#22304f', '#2b2d38', '#8f2330'], fx: { hat: 'top' } },
  { id: 'tiara', slot: 'hat', cat: 'hats', name: 'Tiara de brilhantes', price: 480000, colors: GOLD, fx: { parts: [['tiara', 'h', '@']] } },
  { id: 'crown', slot: 'hat', cat: 'hats', name: 'Coroa', price: 8e6, colors: GOLD, fx: { hat: 'crown' } },
  /* glasses */
  { id: 'gread', slot: 'glasses', cat: 'glasses', name: 'Óculos de grau', price: 100, colors: ['#2f3140', '#e8483f', '#8a5a37', '#3d7fe0'], fx: { parts: [['g_round', 'h', '@']] } },
  { id: 'gsun', slot: 'glasses', cat: 'glasses', name: 'Óculos de sol', price: 280, colors: LENS, fx: { parts: [['g_sun', 'h', '@']] } },
  { id: 'gcat', slot: 'glasses', cat: 'glasses', name: 'Óculos gatinho', price: 750, colors: ['#e8483f', '#2b2d3a', '#ff8fb5', '#8a63d2'], fx: { parts: [['g_cat', 'h', '@']] } },
  { id: 'gheart', slot: 'glasses', cat: 'glasses', name: 'Óculos de coração', price: 1100, colors: ['#ff5f7e', '#8a63d2', '#ffcb3d'], fx: { parts: [['g_heart', 'h', '@']] } },
  { id: 'gavi', slot: 'glasses', cat: 'glasses', name: 'Aviador', price: 7500, colors: ['#3a3f52', '#7a4a2b', '#2f7f73'], fx: { parts: [['g_avi', 'h', '@'], ['g_frame', 'h', '#ffc83d']] } },
  { id: 'ggold', slot: 'glasses', cat: 'glasses', name: 'Máscara de grife', price: 340000, colors: ['#ffc83d', '#dfe5f0', '#2b2d3a'], fx: { parts: [['g_mask', 'h', '@']] } },
  /* earrings */
  { id: 'studs', slot: 'ear', cat: 'ears', name: 'Brinco de bolinha', price: 200, colors: GOLD, fx: { parts: [['e_stud', 'h', '@']] } },
  { id: 'hoops', slot: 'ear', cat: 'ears', name: 'Argolas', price: 850, colors: GOLD, fx: { parts: [['e_hoop', 'h', '@']] } },
  { id: 'pearlear', slot: 'ear', cat: 'ears', name: 'Brinco de pérola', price: 6400, colors: ['#fff6ec', '#ffd8e2', '#4c5066'], fx: { parts: [['e_drop', 'h', '@']] } },
  { id: 'gemear', slot: 'ear', cat: 'ears', name: 'Brinco de pedra', price: 150000, colors: GEMS, fx: { parts: [['e_gem', 'h', '@'], ['e_stud', 'h', '#ffc83d']] } },
  /* jewels */
  { id: 'bracelet', slot: 'arm', cat: 'jewels', name: 'Pulseira', price: 350, colors: GOLD, fx: { parts: [['bracelet', 'r', '@']] } },
  { id: 'chain', slot: 'neck', cat: 'jewels', name: 'Corrente', price: 1800, colors: GOLD, fx: { parts: [['n_chain', 't', '@']] } },
  { id: 'pearls', slot: 'neck', cat: 'jewels', name: 'Colar de pérolas', price: 18000, colors: ['#fff6ec', '#ffd8e2', '#4c5066'], fx: { parts: [['n_pearls', 't', '@']] } },
  { id: 'pendant', slot: 'neck', cat: 'jewels', name: 'Colar de pedra', price: 220000, colors: GEMS, fx: { parts: [['n_chain', 't', '#ffc83d'], ['n_gem', 't', '@']] } },
  { id: 'diamond', slot: 'neck', cat: 'jewels', name: 'Colar de diamantes', price: 5e6, colors: ['#d8f6ff', '#ffe6ef', '#fff2c4'], fx: { parts: [['n_diamond', 't', '@']] } },
  /* watches */
  { id: 'digital', slot: 'wrist', cat: 'watches', name: 'Relógio digital', price: 180, colors: ['#2b2d3a', '#ff5f8f', '#3d7fe0', '#58b368', '#ffcb3d'], fx: { parts: [['w_digital', 'l', '@']] } },
  { id: 'classic', slot: 'wrist', cat: 'watches', name: 'Relógio de couro', price: 3600, colors: ['#6b3d27', '#2b2d3a', '#8f2330'], fx: { parts: [['w_classic', 'l', '@']] } },
  { id: 'goldwatch', slot: 'wrist', cat: 'watches', name: 'Relógio de ouro', price: 420000, colors: GOLD, fx: { parts: [['w_gold', 'l', '@']] } },
  /* extras */
  { id: 'apron', slot: 'apron', cat: 'extras', name: 'Avental de trabalho', price: 0, colors: ['#3d6fd6', '#e8483f', '#ffffff', '#2c3e68', '#2fb0a5', '#ff5fa2', '#ffc63a'], fx: { parts: [['apron', 't', '@']] } },
  { id: 'scarf', slot: 'neck', cat: 'extras', name: 'Cachecol', price: 300, colors: TONES, fx: { parts: [['scarf', 't', '@']] } },
  { id: 'backpack', slot: 'back', cat: 'extras', name: 'Mochila', price: 680, colors: TONES, fx: { parts: [['backpack', 't', '@']] } },
  { id: 'purse', slot: 'back', cat: 'extras', name: 'Bolsa', price: 5200, colors: ['#8f2330', '#2b2d38', '#c8a46a', '#ff8fb5', '#f4f1ea'], fx: { parts: [['purse', 't', '@']] } },
  { id: 'cape', slot: 'back', cat: 'extras', name: 'Capa', price: 60000, colors: ['#c9302c', '#5b2150', '#22304f', '#1f8f77'], fx: { parts: [['cape', 't', '@']] } },
];
export const wearById = (id: string) => WEAR.find(w => w.id === id);
/** Body options: free for everyone. */
export const SKINTONES = ['#ffe0c8', '#f8c9a2', '#f2bd93', '#dfa172', '#c68a5b', '#a86d45', '#7f4e33', '#5f3a28'];
export const HAIRTONES = ['#2c211f', '#5a3825', '#8a5230', '#c98442', '#e9bd5c', '#a33f28', '#8a8f9c', '#f0ece6', '#ff7fae', '#6fa8ff', '#8f6be0', '#54c08f'];
export const HAIRCUTS: { id: string; name: string }[] = [
  { id: 'h_short', name: 'Curto' }, { id: 'h_spike', name: 'Arrepiado' }, { id: 'h_curly', name: 'Cacheado' }, { id: 'h_fade', name: 'Degradê' }, { id: 'h_bob', name: 'Chanel' }, { id: 'h_long', name: 'Comprido' }, { id: 'h_pony', name: 'Rabo de cavalo' }, { id: 'h_bun', name: 'Coque' }, { id: 'h_braids', name: 'Tranças' }, { id: 'h_afro', name: 'Black power' }, { id: 'h_bald', name: 'Careca' },
];
export const BEARDS = ['Sem barba', 'Barba', 'Bigode'];

export interface LookSave { sex: Sex; skin: number; hair: string; hairC: number; beard: number; wear: Partial<Record<Slot, [id: string, color: number]>>; }
export const FREE = WEAR.filter(w => !w.price).map(w => w.id);
export const newLook = (): LookSave => ({ sex: 'm', skin: 2, hair: 'h_short', hairC: 1, beard: 0, wear: { top: ['tee', 0], bottom: ['jeans', 0], shoes: ['sneakers', 0], apron: ['apron', 0] } });
/** Outfits sold for stars in version 1, turned into pieces of the new wardrobe. */
export const LEGACY: Record<string, [Slot, string, number][]> = {
  sun: [['top', 'hawaii', 0], ['bottom', 'shorts', 5], ['hat', 'straw', 0]], chef: [['top', 'social', 0], ['hat', 'chef', 0], ['apron', 'apron', 3]], neon: [['top', 'tee', 5], ['bottom', 'jeans', 3], ['hat', 'headset', 0], ['apron', 'apron', 5]],
  boss: [['full', 'suit', 0], ['hat', 'tophat', 0]], royal: [['full', 'suit', 4], ['hat', 'crown', 0], ['back', 'cape', 0]],
};
const SLOTS: Slot[] = ['top', 'bottom', 'full', 'shoes', 'hat', 'glasses', 'ear', 'neck', 'wrist', 'arm', 'back', 'apron'];
export function readLook(raw: unknown, owned: string[]): LookSave {
  const d = newLook(), s = (raw && typeof raw === 'object' ? raw : {}) as Partial<LookSave>, int = (n: unknown, max: number, f: number) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < max ? n as number : f;
  const out: LookSave = { sex: s.sex === 'f' ? 'f' : 'm', skin: int(s.skin, SKINTONES.length, d.skin), hair: HAIRCUTS.some(h => h.id === s.hair) ? s.hair! : d.hair, hairC: int(s.hairC, HAIRTONES.length, d.hairC), beard: int(s.beard, BEARDS.length, 0), wear: {} };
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
