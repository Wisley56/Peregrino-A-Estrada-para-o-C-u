import { Creta } from '../../mundo/Creta';
import type { CodigoDaRegiao } from '../Carga';
import { HistoriaDeCreta } from './historia';

/** O Mar da Tempestade, primeira parte: a costa sul de Creta, em Bons Portos (At 27,8). */
export const montar: CodigoDaRegiao['montar'] = (ctx) => ({
  areas: [new Creta()],
  criarModulo: () => new HistoriaDeCreta(ctx),
});
