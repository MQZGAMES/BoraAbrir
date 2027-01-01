import type { BusinessDef } from '../types';
import { cart } from './cart'; import { burger } from './burger'; import { bakery } from './bakery'; import { market } from './market';
import { beach } from './beach'; import { cafe } from './cafe'; import { pizza } from './pizza'; import { restaurant } from './restaurant';
/** From the cheapest to the most expensive. Only the first one is given; the others can be bought in any order. Add a new business here. */
export const BUSINESSES: BusinessDef[] = [cart, burger, bakery, beach, market, cafe, pizza, restaurant];
export const bizById = (id: string) => BUSINESSES.find(b => b.id === id)!;
