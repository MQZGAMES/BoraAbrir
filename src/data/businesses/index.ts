import type { BusinessDef, StationDef } from '../types';
import { cart } from './cart'; import { burger } from './burger'; import { bakery } from './bakery'; import { market } from './market';
import { beach } from './beach'; import { cafe } from './cafe'; import { pizza } from './pizza'; import { restaurant } from './restaurant';
/** From the cheapest to the most expensive. Only the first one is given; the others can be bought in any order. Add a new business here. */
export const BUSINESSES: BusinessDef[] = [cart, burger, bakery, beach, market, cafe, pizza, restaurant];
export const bizById = (id: string) => BUSINESSES.find(b => b.id === id)!;

/** Equipment models that may be ordered without waiting for their original floor marker. */
export const stationModels = (d: BusinessDef): StationDef[] => {
  const models = [...d.start, ...d.unlocks.flatMap(u => u.add ? [u.add] : [])];
  if (d.mode === 'table') models.push({ id: '+till', kind: 'checkout', model: 'checkout', x: 0, z: 0 });
  return models;
};
