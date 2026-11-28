import { Naufragio } from '../../mundo/Naufragio';
import type { CodigoDaRegiao } from '../Carga';
import { HistoriaDoNaufragio } from './historia';

/** O naufrágio, na enseada de Malta (At 27,39-44): a arena da Ira. */
export const montar: CodigoDaRegiao['montar'] = (ctx) => ({
  areas: [new Naufragio({ lutaComecou: () => ctx.historias.naufragio.lutaDaIraComecou() })],
  criarModulo: () => new HistoriaDoNaufragio(ctx),
});
