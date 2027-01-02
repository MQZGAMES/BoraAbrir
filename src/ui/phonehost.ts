import type { Sound } from '../audio';
import type { Icons } from '../gfx/icons';
import type { Role } from '../data/types';
import type { Game } from '../sim/game';

export type AppId = 'casa' | 'banco' | 'gestao' | 'loja' | 'imoveis' | 'negocios' | 'mapa';
/** What the phone needs from the running game. Everything else it reads from and does on `game`. */
export interface PhoneHost {
  game: Game; icons: Icons; sound: Sound;
  /** business where the player is, '' when elsewhere */ at(): string;
  /** home where the player is, '' when elsewhere */ home(): string;
  /** picture of a home and its floor plan as an <svg> string */ photo(id: string): string; plan(id: string): string;
  /** Real travel: closes the phone and takes the player inside the business or home (to the door when it is not theirs). */
  goBiz(id: string): void; goHome(id: string): void; /** tour of a home that is for sale */ visit(id: string): void; /** spot of the town: 'lot:burger', 'home:praia', 'beach'… */ goTown(spot: string): void;
  /** Opens a business that is for sale: charges, builds, celebrates. False when it is not possible. */ buyBiz(id: string): boolean;
  hireManager(id: string): boolean;
  recruit(id: string, role: Role): boolean;
  /** Starts build mode holding this item, where the player is (their home or business). */ place(item: string, color: number): void; canPlace(item: string): string;
  /** Draws the town map with its pins inside `el`. */ map(el: HTMLElement): void;
  toast(icon: string, title: string, text: string, cls?: string): void; buzz(ms: number): void; /** keeps the save and the numbers on screen up to date */ changed(): void;
}
