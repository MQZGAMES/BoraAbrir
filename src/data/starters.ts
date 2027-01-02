/** Furniture of each home as it is delivered: [item, x, z, turn in eighths, colour]. Checked by HomeSite.audit() (npx vitest run homes). */
export type Start = [item: string, x: number, z: number, r?: number, c?: number];
export const STARTERS: Record<string, Start[]> = {
  flat: [],
  conv: [],
  varanda: [],
  pequena: [],
  alto: [],
  jardim: [],
  piscina: [],
  praia: [],
  cobertura: [],
  luxo: [],
  mansao: [],
};
