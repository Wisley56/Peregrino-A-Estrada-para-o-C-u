import { Tempestade } from '../../mundo/Tempestade';
import type { CodigoDaRegiao } from '../Carga';
import { HistoriaDoNavio } from './historia';

/** O navio na tempestade (At 27,13-38): um lugar à parte, fora do mapa. */
export const montar: CodigoDaRegiao['montar'] = (ctx) => ({
  areas: [new Tempestade()],
  criarModulo: () => new HistoriaDoNavio(ctx),
});
