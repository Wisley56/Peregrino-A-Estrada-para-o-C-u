import type { Compleicao, Identidade } from './tipos';

/** O voxel do personagem (m): metade do voxel do mundo e dos NPCs, para caber rosto, sardas e relógio. */
export const F = 0.0425;

/** Uma fileira do tronco: de x0 a x1 e de z0 a z1 (inclusive). */
export interface Fileira {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/**
 * As proporções do boneco, em voxels finos (`F`). Cada parte tem as próprias coordenadas, com a frente em +z:
 * - perna: coxa de y = 0 a `coxa` (o quadril no topo) e canela de y = 0 a `canela` (o pé embaixo, de y = 0 a `pe`);
 * - tronco: x de 0 a `tronco.w`, y = 0 no quadril; as fileiras de 0 a `corpo` são o corpo e as de cima, o pescoço
 *   (abaixo de y = 0 só a saia das roupas);
 * - braço: y de 0 (a ponta da mão) a `braco.comp` (o ombro);
 * - cabeça: caixa `cabeca.w × h × d`, o rosto em z = d − 1, o queixo em y = 0.
 */
export interface Medidas {
  feminino: boolean;
  compleicao: Compleicao;
  perna: { w: number; d: number; coxa: number; canela: number; pe: number; peFrente: number };
  /** Distância do centro do corpo ao centro de cada perna. */
  pernaX: number;
  tronco: {
    w: number;
    d: number;
    /** Altura total, com o pescoço. */
    h: number;
    /** Fileiras do corpo (sem o pescoço). */
    corpo: number;
    /** A forma de cada fileira (de 0 a h − 1). */
    fileiras: Fileira[];
    /** As alturas da cintura e do peito (para cintos, decotes e bolsos). */
    cintura: number;
    peito: number;
  };
  braco: { w: number; d: number; comp: number; mao: number };
  /** Distância do centro do corpo ao centro de cada braço, e altura do ombro acima do quadril. */
  bracoX: number;
  bracoY: number;
  cabeca: { w: number; h: number; d: number };
}

/** As larguras do corpo por compleição: ombros, peito, cintura, quadril e a profundidade. */
const PERFIS: Record<'m' | 'f', Record<Compleicao, { ombro: number; peito: number; cintura: number; quadril: number; d: number; braco: number; perna: number }>> = {
  m: {
    magro: { ombro: 14, peito: 14, cintura: 12, quadril: 12, d: 8, braco: 3, perna: 5 },
    medio: { ombro: 16, peito: 16, cintura: 14, quadril: 14, d: 10, braco: 4, perna: 6 },
    forte: { ombro: 18, peito: 18, cintura: 18, quadril: 16, d: 12, braco: 5, perna: 7 },
  },
  f: {
    magro: { ombro: 12, peito: 12, cintura: 10, quadril: 14, d: 8, braco: 3, perna: 5 },
    medio: { ombro: 14, peito: 14, cintura: 12, quadril: 16, d: 8, braco: 3, perna: 6 },
    forte: { ombro: 16, peito: 16, cintura: 16, quadril: 18, d: 10, braco: 4, perna: 7 },
  },
};

/**
 * A criança (só NPCs): uns 70% da altura de um adulto, pernas e tronco curtos e a cabeça do mesmo tamanho (a de
 * criança é grande para o corpo, e o rosto e os cabelos foram desenhados para 12³). Sem busto nem barriga; a altura e
 * a compleição mexem pouco.
 */
function medidasDeCrianca(id: Identidade): Medidas {
  const a = id.corpo.altura;
  const c = id.corpo.compleicao;
  const largo = c === 'forte' ? 2 : c === 'magro' ? -2 : 0;
  const W = 10 + largo, D = 6 + (c === 'forte' ? 2 : 0);
  const pernaTotal = 9 + Math.sign(a);
  const coxa = Math.ceil(pernaTotal / 2);
  const corpo = 9;
  const cintura = Math.round(corpo * 0.3), peito = Math.round(corpo * 0.55);
  const fileiras: Fileira[] = [];
  for (let y = 0; y < corpo + 1; y++) {
    const pescoco = y >= corpo;
    const w = pescoco ? 4 : y === corpo - 1 ? W - 2 : W;
    const d = pescoco ? 4 : D;
    const x0 = Math.round((W - w) / 2), z0 = Math.round((D - d) / 2);
    fileiras.push({ x0, x1: x0 + w - 1, z0, z1: z0 + d - 1 });
  }
  const braco = 3;
  return {
    feminino: false,
    compleicao: c,
    perna: { w: 4, d: 4, coxa, canela: pernaTotal - coxa, pe: 3, peFrente: 2 },
    pernaX: Math.max(2, W / 4 + 0.5),
    tronco: { w: W, d: D, h: corpo + 1, corpo, fileiras, cintura, peito },
    braco: { w: braco, d: braco, comp: 9, mao: 2 },
    bracoX: W / 2 + braco / 2,
    bracoY: corpo - 0.6,
    cabeca: { w: 12, h: 12, d: 12 },
  };
}

export function medidas(id: Identidade): Medidas {
  if (id.idade === 'crianca') return medidasDeCrianca(id);
  const f = id.genero === 'f';
  const a = id.corpo.altura;
  const c = id.corpo.compleicao;
  const pf = PERFIS[f ? 'f' : 'm'][c];

  // pernas: 16 voxels no corpo masculino médio; a altura muda sobretudo as pernas
  const pernaTotal = 16 + a - (f ? 1 : 0);
  const coxa = Math.ceil(pernaTotal / 2);
  const corpo = 16 + (a >= 2 ? 1 : 0) - (a <= -2 ? 1 : 0);
  const pescoco = 2;
  const W = Math.max(pf.ombro, pf.quadril, pf.cintura);
  const D = pf.d;

  // o tronco, fileira por fileira: quadril embaixo, a cintura, o peito e os ombros (a de cima mais estreita)
  const cintura = Math.round(corpo * 0.3);
  const peito = Math.round(corpo * 0.55);
  const fileiras: Fileira[] = [];
  for (let y = 0; y < corpo + pescoco; y++) {
    let w: number;
    let d = D;
    if (y >= corpo) {
      // o pescoço
      w = f ? 4 : 6;
      d = f ? 4 : 6;
    } else if (y < cintura) w = pf.quadril;
    else if (y < peito) w = pf.cintura;
    else if (y < corpo - 1) w = pf.peito;
    else w = pf.ombro - 2;
    const x0 = Math.round((W - w) / 2);
    const z0 = Math.round((D - d) / 2);
    let z1 = z0 + d - 1;
    // o busto: um voxel a mais na frente, discreto, em duas ou três fileiras do peito
    if (f && y >= peito && y < peito + (c === 'magro' ? 2 : 3)) z1 += 1;
    // a barriga do corpo forte masculino
    if (!f && c === 'forte' && y >= 2 && y < peito) z1 += 1;
    fileiras.push({ x0, x1: x0 + w - 1, z0, z1 });
  }

  const comp = 13 + (a >= 2 ? 1 : 0) - (a <= -2 ? 1 : 0);
  return {
    feminino: f,
    compleicao: c,
    perna: { w: pf.perna, d: pf.perna, coxa, canela: pernaTotal - coxa, pe: 3, peFrente: 2 },
    pernaX: Math.max(pf.perna / 2, pf.quadril / 4 + 0.5),
    tronco: { w: W, d: D, h: corpo + pescoco, corpo, fileiras, cintura, peito },
    braco: { w: pf.braco, d: pf.braco, comp, mao: 3 },
    bracoX: pf.ombro / 2 + pf.braco / 2,
    bracoY: corpo - 0.6,
    cabeca: { w: 12, h: 12, d: 12 },
  };
}

/** Altura do quadril acima do chão (voxels). */
export const alturaQuadril = (m: Medidas) => m.perna.coxa + m.perna.canela;
