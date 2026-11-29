import type { Encaixe } from '../tipos';
import { ACESSORIOS } from './acessorios';
import { CABELOS } from './cabelos';
import { ROUPAS } from './roupas';
import * as R from './rosto';
import type { DefCabelo, DefPeca, OpcaoRosto } from './tipos';

export * from './tipos';
export { CABELOS } from './cabelos';

/** Todas as peças (roupas e acessórios), na ordem do seletor. */
export const PECAS: DefPeca[] = [...ROUPAS, ...ACESSORIOS];

const porId = new Map(PECAS.map((p) => [p.id, p]));
const cabeloPorId = new Map(CABELOS.map((c) => [c.id, c]));

export const peca = (id: string | undefined): DefPeca | undefined => (id ? porId.get(id) : undefined);
export const cabelo = (id: string | undefined): DefCabelo | undefined => (id ? cabeloPorId.get(id) : undefined);
export const pecasDo = (e: Encaixe) => PECAS.filter((p) => p.encaixe === e);
/**
 * O que o peregrino pode vestir: nada `soNpc`, e nada na mão direita (é a do cajado). Vale para a criação, o
 * sorteio, o `normalizar` do save e a gente do povo sorteada.
 */
export const doJogador = (p: DefPeca) => !p.soNpc && p.encaixe !== 'maoD';
export const pecasDoJogador = (e: Encaixe) => pecasDo(e).filter(doJogador);

/** Os traços do rosto, por campo da `Rosto`. */
export const TRACOS = {
  formato: R.FORMATOS,
  olhos: R.OLHOS,
  sobrancelhas: R.SOBRANCELHAS,
  nariz: R.NARIZES,
  boca: R.BOCAS,
  orelhas: R.ORELHAS,
  barba: R.BARBAS,
  bigode: R.BIGODES,
} satisfies Record<string, OpcaoRosto[]>;
export type Traco = keyof typeof TRACOS;

export const traco = (t: Traco, id: string) => TRACOS[t].find((o) => o.id === id) ?? TRACOS[t][0];

/** A ordem em que as peças são pintadas: as de baixo primeiro. */
export const ORDEM_ENCAIXES: Encaixe[] = ['pernas', 'pes', 'tronco', 'porCima', 'pescoco', 'pulsoE', 'pulsoD', 'costas', 'maoE', 'maoD', 'olhos', 'orelhas', 'cabeca'];
