import { Deserto } from '../../mundo/Deserto';
import { PocoMeioDia } from '../../mundo/PocoMeioDia';
import type { CodigoDaRegiao } from '../Carga';
import { HistoriaDoDeserto } from './historia';

/** O Deserto e o poço do meio-dia (a arena da Acídia). */
export const montar: CodigoDaRegiao['montar'] = (ctx) => ({
  areas: [
    new Deserto({
      sussurro: (t) => ctx.historias.deserto.aoSussurro(t),
      miragemDesfeita: (porCiencia) => ctx.historias.deserto.aoDesfazerMiragem(porCiencia),
    }),
    new PocoMeioDia({ lutaComecou: () => ctx.historias.deserto.lutaMeioDiaComecou() }),
  ],
  criarModulo: () => new HistoriaDoDeserto(ctx),
});
