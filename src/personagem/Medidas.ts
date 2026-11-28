import type { Identidade } from './tipos';

/** O voxel do personagem (m): metade do voxel do mundo e dos NPCs, para caber rosto, sardas e relógio. */
export const F = 0.0425;

/**
 * As proporções do boneco, em voxels finos (`F`). Cada parte tem as próprias coordenadas, com a frente em +z:
 * - perna: coxa de y = 0 a `coxa` (o quadril no topo) e canela de y = 0 a `canela` (o pé embaixo, de y = 0 a `pe`);
 * - tronco: x de 0 a `tronco.w`, y = 0 no quadril, z de 0 a `tronco.d` (abaixo de y = 0 só a saia das roupas);
 * - braço: y de 0 (a ponta da mão) a `braco.comp` (o ombro);
 * - cabeça: caixa `cabeca.w × h × d`, o rosto em z = d − 1, o queixo em y = 0.
 */
export interface Medidas {
  perna: { w: number; d: number; coxa: number; canela: number; pe: number; peFrente: number };
  /** Distância do centro do corpo ao centro de cada perna. */
  pernaX: number;
  tronco: { w: number; d: number; h: number };
  braco: { w: number; d: number; comp: number; mao: number };
  /** Distância do centro do corpo ao centro de cada braço, e altura do ombro acima do quadril. */
  bracoX: number;
  bracoY: number;
  cabeca: { w: number; h: number; d: number };
}

export function medidas(_id: Identidade): Medidas {
  return {
    perna: { w: 6, d: 6, coxa: 8, canela: 8, pe: 4, peFrente: 2 },
    pernaX: 4,
    tronco: { w: 16, d: 10, h: 18 },
    braco: { w: 4, d: 4, comp: 14, mao: 4 },
    bracoX: 10,
    bracoY: 17.4,
    cabeca: { w: 12, h: 12, d: 12 },
  };
}

/** Altura do quadril acima do chão (voxels). */
export const alturaQuadril = (m: Medidas) => m.perna.coxa + m.perna.canela;
