import type { BusinessDef } from '../types';
import { burger } from './burger'; import { bakery } from './bakery'; import { market } from './market';
import { cafe } from './cafe'; import { pizza } from './pizza'; import { restaurant } from './restaurant';
/** Order = order in which the player opens them. Add a new business here. */
export const BUSINESSES: BusinessDef[] = [burger, bakery, market, cafe, pizza, restaurant];
export const bizById = (id: string) => BUSINESSES.find(b => b.id === id)!;
