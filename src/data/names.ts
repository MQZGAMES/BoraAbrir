import { SHAPES } from './shapes';
export const stationName = (model: string) => SHAPES[model]?.label ?? 'Móvel';
const FEM = /^(Chapa|Fritadeira|Batedeira|Confeitaria|Máquina|Estação|Estante|Bancada|Montagem|Embalagem|Janela|Vitrine|Pia|Geladeira|Gôndola|Prateleira|Banca|Mesa|Mesinha|Moenda|Lixeira|Chapeira|Cozinha|Cafeteira|Caixa de gelo)\b/;
/** "para a fritadeira" / "para o balcão" */
export const toStation = (model: string) => { const n = stationName(model); return `para ${FEM.test(n) ? 'a' : 'o'} ${n.toLowerCase()}`; };
