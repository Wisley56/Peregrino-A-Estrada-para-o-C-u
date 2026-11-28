import { BahiaAlta, BahiaBaixa } from '../../mundo/Bahia';
import type { CodigoDaRegiao } from '../Carga';
import { HistoriaDaBahia } from './historia';

/** As Ruas da Bahia: a Cidade Baixa (com Itapagipe) e a Cidade Alta, ligadas pelo Elevador Lacerda. */
export const montar: CodigoDaRegiao['montar'] = (ctx) => ({
  areas: [
    new BahiaBaixa(),
    new BahiaAlta({
      lutaComecou: () => ctx.historias.bahia.lutaDoLargoComecou(),
      socorrido: (n) => ctx.historias.bahia.enfermoDoLargoSocorrido(n),
      petrificou: () => ctx.historias.bahia.enfermoDoLargoPetrificou(),
    }),
  ],
  criarModulo: () => new HistoriaDaBahia(ctx),
});
