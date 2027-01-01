import type { ItemDef } from './types';
const L: [string, string, number, boolean?][] = [
  ['burger', 'Hambúrguer', 5], ['fries', 'Batata frita', 4], ['soda', 'Refrigerante', 3], ['frappe', 'Milk-shake', 7],
  ['hotdog', 'Cachorro-quente', 6], ['pastel', 'Pastel', 7], ['cana', 'Caldo de cana', 5],
  ['coco', 'Água de coco', 6], ['pfries', 'Porção de fritas', 9], ['fish', 'Peixe fresco', 0, true], ['pfish', 'Isca de peixe', 13], ['shrimp', 'Camarão fresco', 0, true], ['pshrimp', 'Porção de camarão', 17], ['picole', 'Picolé', 6], ['kit', 'Cadeiras e guarda-sol', 4, true],
  ['flour', 'Farinha', 0, true], ['dough', 'Massa', 0, true], ['bread', 'Pão de forma', 5], ['croissant', 'Croissant', 7], ['cake', 'Bolo de morango', 13], ['donut', 'Rosquinha', 6],
  ['fruit', 'Frutas', 4], ['milk', 'Leite', 4], ['cereal', 'Cereal', 5], ['juice', 'Suco', 5], ['cheese', 'Queijo', 7], ['soap', 'Limpeza', 8],
  ['beans', 'Café moído', 0, true], ['coffee', 'Café', 6], ['cakeslice', 'Fatia de bolo', 8], ['waffle', 'Waffle', 10],
  ['masa', 'Disco de massa', 0, true], ['mozza', 'Muçarela', 0, true], ['pizzaraw', 'Pizza crua', 0, true], ['pizza', 'Pizza', 13], ['pizzabox', 'Pizza na caixa', 16],
  ['veggies', 'Legumes', 0, true], ['meat', 'Carne', 0, true], ['plate', 'Prato limpo', 0, true], ['steakdish', 'Filé da casa', 18], ['stewdish', 'Ensopado', 15], ['dinnerdish', 'Assado especial', 28],
  ['trash', 'Lixo', 0, true], ['mugdirty', 'Caneca suja', 0, true], ['platedirty', 'Prato sujo', 0, true],
];
export const ITEMS: Record<string, ItemDef> = Object.fromEntries(L.map(([id, name, price, raw]) => [id, { id, name, price, raw }]));
