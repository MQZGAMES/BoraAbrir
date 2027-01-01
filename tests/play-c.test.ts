import { BUSINESSES } from '../src/data/businesses';
import { shops } from './shops';
// Any business added later is tested here automatically.
shops(BUSINESSES.map(b => b.id).filter(id => !['cart', 'burger', 'cafe', 'bakery', 'restaurant'].includes(id)));
