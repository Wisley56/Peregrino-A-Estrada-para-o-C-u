import { Malta } from '../../mundo/Malta';
import type { CodigoDaRegiao } from '../Carga';
import { HistoriaDeMalta } from './historia';

/** Malta (At 28,1-10): o fogo, a víbora, Públio e a cor que volta. */
export const montar: CodigoDaRegiao['montar'] = (ctx) => ({
  areas: [new Malta()],
  criarModulo: () => new HistoriaDeMalta(ctx),
});
