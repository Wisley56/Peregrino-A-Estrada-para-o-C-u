import { Cidade } from '../../mundo/Cidade';
import { Banquete } from '../../mundo/Banquete';
import type { CodigoDaRegiao } from '../Carga';
import { HistoriaDaCidade } from './historia';

/** A Cidade Dourada e o Salão do Banquete, dentro do palácio (a arena da Gula; os pobres da cidade vêm junto). */
export const montar: CodigoDaRegiao['montar'] = (ctx) => {
  const cidade = new Cidade();
  const def = (id: string) => cidade.pobres.find((p) => p.id === id)!.npc.def;
  const banquete = new Banquete(
    {
      lutaComecou: () => ctx.historias.cidade.lutaBanqueteComecou(),
      banqueteServido: (primeira) => ctx.historias.cidade.banqueteServido(primeira),
      travessaCaiu: (restantes) => ctx.historias.cidade.travessaCaiu(restantes),
    },
    { tomas: def('tomas'), rita: def('rita'), beppo: def('beppo'), leproso: cidade.leprosoCurado.def },
  );
  return { areas: [cidade, banquete], criarModulo: () => new HistoriaDaCidade(ctx) };
};
