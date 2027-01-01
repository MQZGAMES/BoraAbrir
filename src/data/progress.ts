/** Upgrades, missions, achievements, outfits: all numbers that shape progression outside the businesses. */
export interface UpgradeDef { id: string; name: string; icon: string; desc: string; max: number; base: number; grow: number; fx: (lv: number) => string; }
/** Owner: applies everywhere. Costs in cash. */
export const OWNER: UpgradeDef[] = [
  { id: 'speed', name: 'Tênis novos', icon: 'shoe', desc: 'Você anda mais rápido', max: 12, base: 60, grow: 2.5, fx: l => `+${l * 6}% velocidade` },
  { id: 'carry', name: 'Braço forte', icon: 'box', desc: 'Carrega mais itens de uma vez', max: 12, base: 80, grow: 2.7, fx: l => `${4 + l} itens` },
  { id: 'income', name: 'Marca famosa', icon: 'gem', desc: 'Todos os negócios lucram mais', max: 30, base: 220, grow: 1.95, fx: l => `+${l * 8}% lucro` },
  { id: 'magnet', name: 'Ímã de dinheiro', icon: 'magnet', desc: 'Recolhe o dinheiro de mais longe', max: 6, base: 150, grow: 3.4, fx: l => `${(1.35 + l * .45).toFixed(1).replace('.', ',')} m` },
  { id: 'offline', name: 'Cofre noturno', icon: 'moon', desc: 'Mais horas de lucro com o jogo fechado', max: 6, base: 500, grow: 4.2, fx: l => `até ${2 + l} h` },
];
/** Team: per business, costs multiplied by the business scale. */
export const TEAM: UpgradeDef[] = [
  { id: 'tspeed', name: 'Treino de agilidade', icon: 'bolt', desc: 'Equipe anda e atende mais rápido', max: 8, base: 260, grow: 1.9, fx: l => `+${l * 10}%` },
  { id: 'tcarry', name: 'Bandejas maiores', icon: 'basket', desc: 'Equipe carrega mais itens', max: 6, base: 340, grow: 2.1, fx: l => `${3 + l} itens` },
  { id: 'market', name: 'Divulgação', icon: 'horn', desc: 'Mais clientes aparecem', max: 8, base: 300, grow: 1.9, fx: l => `+${l * 9}% clientes` },
  { id: 'charm', name: 'Atendimento 5 estrelas', icon: 'heart', desc: 'Gorjetas maiores', max: 6, base: 240, grow: 2, fx: l => `+${l * 6}% gorjeta` },
];
export const EQUIP_MAX = 10;
export const equipCost = (lv: number) => 70 * Math.pow(1.95, lv - 1);

/** Perks paid with reputation stars. */
export const PERKS: (UpgradeDef)[] = [
  { id: 'p_gold', name: 'Mão de ouro', icon: 'spark', desc: 'Lucro permanente em tudo', max: 20, base: 3, grow: 1.22, fx: l => `+${l * 5}% lucro` },
  { id: 'p_vip', name: 'Lista VIP', icon: 'crown', desc: 'Clientes VIP vêm com mais frequência', max: 5, base: 5, grow: 1.5, fx: l => `+${l * 20}% VIP` },
  { id: 'p_team', name: 'Equipe motivada', icon: 'team', desc: 'Todas as equipes ficam mais rápidas', max: 10, base: 4, grow: 1.3, fx: l => `+${l * 4}%` },
  { id: 'p_sleep', name: 'Lucro dos sonhos', icon: 'zzz', desc: 'Negócios sem você rendem mais', max: 8, base: 4, grow: 1.35, fx: l => `+${l * 8}%` },
];
export interface SkinDef { id: string; name: string; cost: number; shirt: string; apron: string; pants: string; hat?: string; hatColor: string; }
export const SKINS: SkinDef[] = [
  { id: 'start', name: 'Começo', cost: 0, shirt: '#ffcb3d', apron: '#3d6fd6', pants: '#35508f', hat: undefined, hatColor: '#ffcb3d' },
  { id: 'sun', name: 'Verão', cost: 8, shirt: '#ff8f5a', apron: '#2fb0a5', pants: '#f2e2c6', hat: 'straw', hatColor: '#f4d08a' },
  { id: 'chef', name: 'Chef', cost: 20, shirt: '#ffffff', apron: '#2c3e68', pants: '#3b3f4d', hat: 'chef', hatColor: '#ffffff' },
  { id: 'neon', name: 'Neon', cost: 40, shirt: '#8a63d2', apron: '#ff5fa2', pants: '#262833', hat: 'headset', hatColor: '#7ff0c0' },
  { id: 'boss', name: 'Chefia', cost: 70, shirt: '#2c3e68', apron: '', pants: '#22304f', hat: 'top', hatColor: '#22304f' },
  { id: 'royal', name: 'Imperador', cost: 120, shirt: '#c9302c', apron: '#ffc63a', pants: '#5b2150', hat: 'crown', hatColor: '#ffc63a' },
];
export type Stat = 'served' | 'earned' | 'sold' | 'built' | 'hired' | 'cleaned' | 'upgrades' | 'vip' | 'gifts' | 'tips' | 'delivered' | 'branches' | 'complete' | 'opened' | 'days' | 'missions';
export interface AchDef { id: string; name: string; icon: string; stat: Stat; tiers: number[]; text: string; }
export const ACHIEVEMENTS: AchDef[] = [
  { id: 'a_serve', name: 'Casa cheia', icon: 'team', stat: 'served', tiers: [25, 150, 600, 2000, 8000], text: 'Atenda {n} clientes' },
  { id: 'a_sold', name: 'Saindo do forno', icon: 'food', stat: 'sold', tiers: [50, 400, 2000, 8000, 30000], text: 'Venda {n} produtos' },
  { id: 'a_money', name: 'Primeiro milhão', icon: 'cash', stat: 'earned', tiers: [1e3, 1e5, 1e6, 1e8, 1e10], text: 'Lucre {n} no total' },
  { id: 'a_build', name: 'Mestre de obras', icon: 'hammer', stat: 'built', tiers: [5, 25, 60, 100, 140], text: 'Construa {n} melhorias' },
  { id: 'a_hire', name: 'Carteira assinada', icon: 'clip', stat: 'hired', tiers: [1, 8, 20, 35], text: 'Contrate {n} pessoas' },
  { id: 'a_clean', name: 'Brilhando', icon: 'drop', stat: 'cleaned', tiers: [10, 80, 300], text: 'Você mesmo limpa {n} mesas' },
  { id: 'a_up', name: 'Sempre melhor', icon: 'up', stat: 'upgrades', tiers: [5, 30, 90, 180], text: 'Compre {n} upgrades' },
  { id: 'a_vip', name: 'Tapete vermelho', icon: 'crown', stat: 'vip', tiers: [1, 15, 60], text: 'Atenda {n} clientes VIP' },
  { id: 'a_car', name: 'Pé na estrada', icon: 'car', stat: 'delivered', tiers: [10, 100, 500], text: 'Atenda {n} veículos' },
  { id: 'a_tip', name: 'Sorriso no rosto', icon: 'heart', stat: 'tips', tiers: [1e3, 1e5, 1e7], text: 'Ganhe {n} em gorjetas' },
  { id: 'a_gift', name: 'Olho vivo', icon: 'gift', stat: 'gifts', tiers: [3, 20, 80], text: 'Pegue {n} brindes' },
  { id: 'a_open', name: 'Empreendedor', icon: 'key', stat: 'opened', tiers: [2, 4, 6], text: 'Abra {n} negócios' },
  { id: 'a_full', name: 'Obra completa', icon: 'trophy', stat: 'complete', tiers: [1, 3, 6], text: 'Complete {n} negócios' },
  { id: 'a_branch', name: 'Império', icon: 'city', stat: 'branches', tiers: [1, 10, 30], text: 'Abra {n} filiais' },
  { id: 'a_miss', name: 'Missão dada', icon: 'target', stat: 'missions', tiers: [5, 30, 120], text: 'Conclua {n} missões' },
];
export const levelNeed = (lv: number) => Math.round(14 * Math.pow(1.17, lv - 1) + lv * 4);
export const DAILY = [1, 1, 2, 2, 3, 3, 5];
