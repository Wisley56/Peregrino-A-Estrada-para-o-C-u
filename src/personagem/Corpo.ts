import type { Medidas } from './Medidas';
import { Grade, Mat } from './Pintura';
import type { Parte } from './tipos';

/**
 * O corpo nu de cada parte, em pele: é sobre ele que as roupas se ajustam (`Pintura.cobrir` pinta só o corpo).
 * Coordenadas de cada parte em `Medidas`.
 */
export function corpoDa(parte: Parte, m: Medidas, pele: number, feminino: boolean): Grade {
  const g = new Grade();
  const caixa = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++) g.pontoCru(i, j, k, pele, Mat.Pele, true);
  };
  const { perna: p, tronco: t, braco: b, cabeca: c } = m;
  switch (parte) {
    case 'coxaE':
    case 'coxaD':
      caixa(0, 0, 0, p.w, p.coxa, p.d);
      break;
    case 'canelaE':
    case 'canelaD':
      caixa(0, p.pe, 0, p.w, p.canela - p.pe, p.d);
      caixa(0, 0, 0, p.w, p.pe, p.d + p.peFrente);
      break;
    case 'tronco':
      caixa(0, 0, 0, t.w, t.h, t.d);
      if (feminino) for (const x of [0, 1, t.w - 2, t.w - 1]) for (let y = 6; y < 12; y++) for (let z = 0; z < t.d; z++) g.apagar(x, y, z); // cintura
      break;
    case 'bracoE':
    case 'bracoD':
      caixa(0, 0, 0, b.w, b.comp, b.d);
      break;
    case 'cabeca':
      caixa(0, 0, 0, c.w, c.h, c.d);
      break;
    case 'chapeu':
      break;
  }
  return g;
}
