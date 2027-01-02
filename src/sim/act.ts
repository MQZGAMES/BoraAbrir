import type { Use } from '../data/catalog';
import type { Anim } from './sim';

/** What a person does with a piece of furniture. Homes, shops and the town read the same table. */
export interface Act {
  label: string; icon: string; anim: Anim;
  /** it is a switch: label while it is on */ off?: string;
  /** seconds it takes; without it the person stays until the joystick moves */ dur?: number; /** said when it ends or begins */ say?: string;
  /** counts as a pleasant moment */ rest?: true; sfx?: string;
}
export const ACTS: Record<Use | 'pool', Act> = {
  sit: { label: 'Sentar', icon: 'sofa', anim: 'sit', sfx: 'soft' },
  sleep: { label: 'Dormir', icon: 'zzz', anim: 'sleep', sfx: 'soft' },
  lounge: { label: 'Deitar', icon: 'sun', anim: 'lounge', rest: true, sfx: 'soft' },
  tv: { label: 'Ligar TV', off: 'Desligar TV', icon: 'tv', anim: 'idle', sfx: 'click' },
  pc: { label: 'Usar computador', icon: 'pc', anim: 'type', sfx: 'click' },
  lamp: { label: 'Acender', off: 'Apagar', icon: 'lamp', anim: 'idle', sfx: 'click' },
  parasol: { label: 'Abrir guarda-sol', off: 'Fechar guarda-sol', icon: 'parasol', anim: 'work', sfx: 'cloth' },
  cook: { label: 'Cozinhar', icon: 'hammer', anim: 'work', dur: 4, say: 'Comida caseira!', rest: true, sfx: 'sizzle' },
  grill: { label: 'Fazer churrasco', icon: 'fire', anim: 'work', dur: 5, say: 'No ponto!', rest: true, sfx: 'sizzle' },
  fridge: { label: 'Pegar um lanche', icon: 'food', anim: 'eat', dur: 2.6, say: 'Que delícia', sfx: 'click' },
  wash: { label: 'Lavar', icon: 'drop', anim: 'work', dur: 2.4, say: 'Tudo limpo', sfx: 'water' },
  bath: { label: 'Tomar banho', icon: 'drop', anim: 'soak', dur: 5, say: 'Banho tomado!', rest: true, sfx: 'water' },
  coffee: { label: 'Fazer café', icon: 'food', anim: 'eat', dur: 3, say: 'Café quentinho', rest: true, sfx: 'water' },
  music: { label: 'Tocar música', off: 'Parar música', icon: 'music', anim: 'dance', sfx: 'click' },
  piano: { label: 'Tocar piano', icon: 'music', anim: 'type', rest: true, sfx: 'piano' },
  play: { label: 'Jogar', icon: 'star', anim: 'work', dur: 6, say: 'Vitória!', rest: true, sfx: 'pop' },
  gym: { label: 'Treinar', icon: 'up', anim: 'dance', dur: 7, say: 'Mais disposição!', rest: true, sfx: 'pop' },
  yoga: { label: 'Fazer ioga', icon: 'star', anim: 'yoga', rest: true },
  read: { label: 'Ler um livro', icon: 'key', anim: 'eat', dur: 5, say: 'Boa leitura', rest: true },
  swim: { label: 'Entrar na água', icon: 'drop', anim: 'soak', rest: true, sfx: 'splash' },
  water: { label: 'Regar', icon: 'drop', anim: 'work', dur: 2.6, say: 'Plantas felizes', rest: true, sfx: 'water' },
  fire: { label: 'Acender o fogo', off: 'Apagar o fogo', icon: 'fire', anim: 'idle', sfx: 'sizzle' },
  look: { label: 'Observar', icon: 'eye', anim: 'idle', dur: 4, say: 'Que lindo', rest: true },
  paint: { label: 'Pintar', icon: 'brush', anim: 'work', dur: 6, say: 'Obra de arte!', rest: true },
  pool: { label: 'Nadar', icon: 'drop', anim: 'swim', rest: true, sfx: 'splash' },
};
/** Uses that are on/off switches kept in the save. */
export const isSwitch = (u?: string) => !!u && !!ACTS[u as Use]?.off;
/** Bought and placed with the switch on. */
export const startsOn = (u?: string) => u === 'lamp' || u === 'parasol';
