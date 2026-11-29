import { peca } from '../personagem/catalogo';
import { identidadeDoFigurino } from '../personagem/Figurino';
import type { Encaixe, Identidade } from '../personagem/tipos';
import type { DefNpc } from './Npc';

const VERMELHO = 0xa8262a;
const PRATA = 0xc8ccd2;
const COURO = 0x6a4428;
const PELES = [0xd6a47e, 0xc89a74, 0xc28a62, 0xb07a52];
const CABELOS = [0x2a1e16, 0x3a2a1e, 0x231a17];

export type Posto = 'centuriao' | 'soldado';

/**
 * Um romano no sistema do personagem: barbeado e de cabelo curto, a túnica vermelha curta, a cota de malha com as
 * ptérigas e o cinturão (o gládio na bainha), as cáligas e o elmo. O centurião leva a crista transversa, a vara de
 * videira, as fáleras no peito, as grevas de prata e a capa vermelha; o soldado, o pilo e o escudo grande e curvo.
 */
export function identidadeRomana(posto: Posto, semente = 0): Identidade {
  const centuriao = posto === 'centuriao';
  const id = identidadeDoFigurino({
    genero: 'm',
    idade: centuriao ? 'adulto' : semente % 3 === 0 ? 'jovem' : 'adulto',
    pele: PELES[semente % PELES.length],
    penteado: 'curto',
    corCabelo: CABELOS[semente % CABELOS.length],
    traje: 'tunica',
    cor: VERMELHO,
  });
  id.corpo.compleicao = centuriao || semente % 2 ? 'forte' : 'medio';
  id.pecas = {};
  const vestir = (e: Encaixe, idPeca: string, ...cores: number[]) => {
    const def = peca(idPeca)!;
    id.pecas[e] = { id: idPeca, cores: def.cores.map((c, i) => cores[i] ?? c.padrao) };
  };
  vestir('tronco', 'tunica_curta');
  vestir('porCima', centuriao ? 'lorica_centuriao' : 'lorica_hamata');
  vestir('pes', 'caligas', COURO, centuriao ? PRATA : COURO);
  vestir('cabeca', centuriao ? 'galea_crista' : 'galea');
  if (centuriao) {
    vestir('costas', 'capa_militar');
    vestir('maoD', 'vara_videira');
  } else {
    vestir('maoD', 'pilo');
    vestir('maoE', 'escudo');
  }
  return id;
}

/** Júlio, centurião da coorte Augusta, que leva Paulo preso a Roma e o trata com humanidade (At 27,1.3.43). */
export const JULIO: DefNpc = {
  id: 'julio',
  falante: 'julio',
  no: 'creta_julio',
  rotulo: 'F: falar com o centurião Júlio',
  visual: identidadeRomana('centuriao', 1),
};

/** Um soldado da escolta dos presos (At 27,31.42). */
export function soldado(n: number): DefNpc {
  return { id: `soldado_${n}`, falante: 'soldado', no: 'creta_soldado', rotulo: 'F: falar com o soldado', visual: identidadeRomana('soldado', n + 2) };
}
