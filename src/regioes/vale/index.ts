import { Mundo } from '../../mundo/Mundo';
import type { CodigoDaRegiao } from '../Carga';
import { HistoriaDoVale } from './historia';

/** O Vale (a cripta é montada pelo módulo, a partir do progresso). */
export const montar: CodigoDaRegiao['montar'] = (ctx) => ({
  areas: [new Mundo()],
  criarModulo: () => new HistoriaDoVale(ctx),
});
