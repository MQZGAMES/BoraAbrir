/** Everything a business needs is described with these types; the engine has no business-specific code. */
export type Kind = 'producer' | 'shelf' | 'counter' | 'checkout' | 'table' | 'bin' | 'decor';
export type Mode = 'counter' | 'shelf' | 'table';
export type Role = 'cashier' | 'runner' | 'waiter' | 'cleaner' | 'cook' | 'manager';

/** Floor duties that can be swapped without changing a specialist's contract. */
export const DUTY = { runner: 'Repositor', waiter: 'Garçom', cleaner: 'Limpeza' };
export const isDuty = (r: Role): r is keyof typeof DUTY => Object.hasOwn(DUTY, r);

export interface ItemDef { id: string; name: string; price: number; /** carried by hand, never sold */ raw?: boolean; }

export interface Recipe {
  /** units consumed per cycle; omit for a source */
  in?: Record<string, number>;
  /** item produced; omit for stations that only consume (dishwasher) */
  out?: string;
  /** units per cycle */
  n?: number;
  /** seconds per cycle at level 1 */
  time: number;
  cap?: number; inCap?: number;
  /** filled by the delivery truck instead of by time */
  truck?: boolean;
  /** each finished batch attracts customers for a while */
  aroma?: boolean;
  /** seconds to get one free unit when the station is completely dry (avoids dead ends) */
  regen?: number;
}
export interface StationDef {
  id: string; kind: Kind; model: string; x: number; z: number;
  /** quarter turns; 0 faces the street (+z), 1 faces +x */
  rot?: 0 | 1 | 2 | 3;
  make?: Recipe;
  /** items displayed for sale and capacity of each one */
  holds?: string[]; cap?: number;
  seats?: 2 | 4;
  /** Table with a built-in parasol that the player can fold. */
  parasol?: true;
  /** queue of vehicles on the street instead of people */
  vehicle?: 'car' | 'moto';
  /** Place that only takes customers after this item is brought to it (chairs and parasol on the sand). It is folded after `lasts` customers; each one pays the price of the item as rent. */
  setup?: { item: string; lasts: number };
  /** works without an attendant */
  auto?: boolean;
  /** direction of the queue relative to the customer side */
  line?: 'front' | 'left' | 'right';
}
export interface HireDef { role: Role; at?: string; }
export interface UnlockDef {
  id: string; label: string; /** in units of the business scale */ cost: number; x: number; z: number; after?: string[];
  add?: StationDef; hire?: HireDef; grow?: number;
}
export interface Theme {
  floorA: string; floorB: string; floor: 'check' | 'wood' | 'tile' | 'herring' | 'sand'; kitchenA: string; kitchenB: string; kitchenZ: number;
  wall: string; wallLow: string; trim: string; accent: string; accent2: string; sky: string; ground: string; uniform: string; hat: string; counter: string;
  lamp: 'lamp' | 'lampwood'; /** furniture style */ set: 'diner' | 'wood' | 'tratto' | 'fine'; tempo: number; key: number;
}
export interface DecorDef { model: string; x: number; y?: number; z: number; rot?: number; s?: number; /** old decoration slot kept for save compatibility */ retired?: true; /** appears once the room is at least this wide */ w?: number; }
export interface BusinessDef {
  id: string; name: string; kind: string; tagline: string; emoji: string; mode: Mode;
  /** price and cost multiplier */ scale: number; /** cash to open */ open: number;
  width: number; depth: number; door: number;
  /** seconds between customers at the start */ spawn: number;
  theme: Theme; dirty?: string; truck?: { every: number; x: number };
  roles: Partial<Record<Role, string>>;
  start: StationDef[]; unlocks: UnlockDef[]; decor: DecorDef[];
  challenge: string;
  /** no walls: pavement, trees and the street all around, or the sand with the sea in front */ outdoor?: 'street' | 'beach';
  /** table service: chance that a seated customer orders once more before paying */ again?: number;
}
