import { peca } from '../personagem/catalogo';
import { identidadePadrao } from '../personagem/Identidade';
import type { Encaixe, Identidade, Rosto } from '../personagem/tipos';
import type { DefNpc } from './Npc';

/** A ficha de um santo dos tempos apostólicos, de túnica com clavo e himácio (o manto grego), como nos ícones. */
export interface FichaApostolica {
  pele: number;
  /** O cabelo do catálogo (`calvo_frente` é o de Paulo) e a cor dele (a barba segue). */
  cabelo: string;
  corCabelo: number;
  /** Os fios grisalhos (as mechas do cabelo). */
  grisalho?: number;
  idade: 'jovem' | 'adulto' | 'idoso';
  rosto: Partial<Rosto>;
  tunica: number;
  clavo: number;
  himacio: number;
  /** O que cada mão leva (ids do catálogo): na direita (D) a espada, a pena; na esquerda (E) o livro, o rolo. */
  maoD?: string;
  maoE?: string;
  /** Descalço (Paulo, como nos ícones) em vez das sandálias. */
  descalco?: boolean;
  /** A corrente do preso no pulso (At 28,20). */
  grilhao?: boolean;
}

/** Traduz a ficha numa identidade do sistema do personagem, com a auréola. */
export function identidadeApostolica(f: FichaApostolica): Identidade {
  const id = identidadePadrao('m');
  id.nome = '';
  id.idade = f.idade;
  id.pele = f.pele;
  id.corpo = { altura: 0, compleicao: 'medio' };
  id.rosto = { ...id.rosto, orelhas: 'pequenas', bigode: 'cheio', ...f.rosto };
  id.cabelo = { id: f.cabelo, cor: f.corCabelo, mechas: f.grisalho ?? null };
  id.pecas = {};
  const vestir = (e: Encaixe, idPeca: string, ...cores: number[]) => {
    const def = peca(idPeca)!;
    id.pecas[e] = { id: idPeca, cores: def.cores.map((c, i) => cores[i] ?? c.padrao) };
  };
  vestir('tronco', 'tunica_clavo', f.tunica, f.clavo);
  vestir('porCima', 'himacio', f.himacio);
  vestir('pes', f.descalco ? 'descalco' : 'sandalia');
  if (f.grilhao) vestir('pulsoE', 'grilhao');
  if (f.maoD) vestir('maoD', f.maoD);
  if (f.maoE) vestir('maoE', f.maoE);
  vestir('aureola', 'aureola');
  return id;
}

/**
 * São Paulo: calvo na frente, de testa alta e barba comprida castanha, túnica clara e himácio vermelho-terra,
 * descalço, com a corrente no pulso. Em Malta a mão direita fica livre (é nela que a víbora se prende, At 28,3).
 */
export const fichaDePaulo = (maoD?: string): FichaApostolica => ({
  pele: 0xc89470, cabelo: 'calvo_frente', corCabelo: 0x5a3420, grisalho: 0x9a8a7a, idade: 'adulto',
  rosto: { formato: 'fino', nariz: 'comprido', olhos: 'amendoados', sobrancelhas: 'grossas', boca: 'neutra', barba: 'longa' },
  tunica: 0xe4dcc8, clavo: 0x8a3a22, himacio: 0xa04a2a, maoD, maoE: 'livro', descalco: true, grilhao: true,
});

/**
 * São Lucas, o médico amado (Cl 4,14), que escreveu o Evangelho e os Atos e estava no navio ("nós", At 27,1). Nos
 * ícones: jovem, de cabelo cacheado e barba curta castanha, túnica verde e himácio vermelho, com o livro e a pena.
 */
export const LUCAS: DefNpc = {
  id: 'lucas',
  falante: 'lucas',
  no: 'creta_lucas',
  rotulo: 'F: falar com São Lucas',
  santo: true,
  visual: identidadeApostolica({
    pele: 0xc8946a, cabelo: 'cachos_curtos', corCabelo: 0x4a3020, idade: 'jovem',
    rosto: { formato: 'oval', olhos: 'amendoados', sobrancelhas: 'finas', boca: 'neutra', barba: 'curta' },
    tunica: 0x3e6a4a, clavo: 0xc8a050, himacio: 0x9a2e2a, maoD: 'pena', maoE: 'livro',
  }),
};

/**
 * Santo Aristarco, macedônio de Tessalônica (At 27,2), que viajou com Paulo e foi seu "companheiro de prisão"
 * (Cl 4,10). Nos ícones: de barba grisalha, himácio azul-acinzentado sobre a túnica clara, com um rolo na mão.
 */
export const ARISTARCO: DefNpc = {
  id: 'aristarco',
  falante: 'aristarco',
  no: 'creta_aristarco',
  rotulo: 'F: falar com Santo Aristarco',
  santo: true,
  visual: identidadeApostolica({
    pele: 0xc89c76, cabelo: 'social', corCabelo: 0x6a5a4a, grisalho: 0xb8b2a8, idade: 'idoso',
    rosto: { formato: 'quadrado', nariz: 'largo', olhos: 'sonolentos', sobrancelhas: 'grossas', boca: 'fina', barba: 'longa' },
    tunica: 0xd8ccb0, clavo: 0x8a2a24, himacio: 0x5a6a80, maoE: 'rolo',
  }),
};

/**
 * São Paulo Apóstolo, levado preso a Roma (At 27,1), com a espada (do martírio) na mão direita e o livro (as cartas)
 * na esquerda, e a auréola.
 */
export const PAULO: DefNpc = {
  id: 'paulo',
  falante: 'paulo',
  no: 'creta_paulo',
  rotulo: 'F: falar com São Paulo',
  santo: true,
  visual: identidadeApostolica(fichaDePaulo('espada')),
};
