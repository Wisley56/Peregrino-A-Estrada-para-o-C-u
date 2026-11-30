/** Mistura linear de duas cores hexadecimais (t = 0 dá `a`, 1 dá `b`). */
export function misturar(a: number, b: number, t: number) {
  const ca = [(a >> 16) & 255, (a >> 8) & 255, a & 255];
  const cb = [(b >> 16) & 255, (b >> 8) & 255, b & 255];
  // t fora de 0..1 extrapola (clarear com `sombra(c, -t)`): sem limitar, o canal estoura e muda de cor
  const c = ca.map((v, i) => Math.min(255, Math.max(0, Math.round(v + (cb[i] - v) * t))));
  return (c[0] << 16) | (c[1] << 8) | c[2];
}

/** Escurece (t > 0) para o marrom-escuro das sombras da roupa. */
export const sombra = (hex: number, t = 0.3) => misturar(hex, 0x1a1008, t);

export const corValida = (c: unknown): c is number => typeof c === 'number' && Number.isInteger(c) && c >= 0 && c <= 0xffffff;
