/**
 * Os visuais prontos: pontos de partida para a criação. Cada um troca a roupa e os acessórios (e, em alguns, o
 * cabelo); o nome, o corpo, a pele, o rosto e as marcas ficam como o jogador deixou.
 */
import type { Encaixe, Genero, Identidade, PecaVestida } from '../tipos';
import { cabelo as defCabelo, peca } from './index';

export interface VisualPronto {
  id: string;
  nome: string;
  pecas(g: Genero): Partial<Record<Encaixe, string | [string, ...number[]]>>;
  /** O cabelo do visual, por corpo (sem isso, o cabelo fica). */
  cabelo?: Partial<Record<Genero, string>>;
}

const pernas = (g: Genero, m: string, f: string) => (g === 'f' ? f : m);

export const VISUAIS: VisualPronto[] = [
  {
    id: 'classico', nome: 'Peregrino clássico',
    pecas: (g) => ({
      tronco: 'tunica_simples', porCima: 'capa_santiago', pernas: pernas(g, 'calca_linho', 'saia_longa'), pes: 'sandalia',
      cabeca: 'chapeu_peregrino', pescoco: 'cordao_vieira',
    }),
  },
  {
    id: 'romeira', nome: 'Romeira',
    pecas: () => ({ tronco: ['vestido_longo', 0x6a8ab8, 0xeeeae0], pes: 'chinelo', cabeca: 'chapeu_palha', pescoco: 'terco', pulsoE: 'fitinha_e' }),
    cabelo: { f: 'duas_trancas' },
  },
  {
    id: 'franciscano', nome: 'Franciscano',
    pecas: () => ({ tronco: ['veste_capuz', 0x5a3e28, 0xeee8d8], pernas: ['calca_linho', 0x4a3424], pes: 'sandalia', pescoco: 'tau' }),
  },
  {
    id: 'padre', nome: 'Padre',
    pecas: () => ({ tronco: 'batina', pes: ['bota_peregrino', 0x1c1c22, 0x1c1c22], pescoco: 'crucifixo', pulsoD: 'relogio_d' }),
  },
  {
    id: 'estudante', nome: 'Estudante de mochila',
    pecas: (g) => ({ tronco: 'camiseta', pernas: pernas(g, 'jeans', 'saia_midi'), pes: 'tenis', costas: 'mochila', olhos: 'oculos_quadrados', pulsoE: 'relogio_digital_e' }),
  },
  {
    id: 'ciclista', nome: 'Ciclista',
    pecas: () => ({ tronco: 'regata', porCima: 'corta_vento', pernas: 'legging', pes: 'tenis_corrida', cabeca: 'bone', olhos: 'oculos_sol', costas: 'mochila' }),
  },
  {
    id: 'avo', nome: 'Avó da novena',
    pecas: () => ({ tronco: 'cardiga', pernas: 'saia_midi', pes: 'sapatilha', cabeca: 'veu', pescoco: 'terco', olhos: 'oculos_redondos' }),
    cabelo: { f: 'coque_baixo', m: 'social' },
  },
  {
    id: 'sertanejo', nome: 'Sertanejo',
    pecas: () => ({ tronco: 'camisa_xadrez', pernas: 'jeans', pes: 'bota_peregrino', cabeca: 'chapeu_palha', pescoco: 'lenco_pescoco' }),
  },
  {
    id: 'skatista', nome: 'Skatista',
    pecas: () => ({ tronco: 'moletom', pernas: 'bermuda', pes: 'cano_alto', cabeca: 'bone_aba_reta', pulsoD: 'pulseira_micangas_d' }),
  },
  {
    id: 'camponesa', nome: 'Camponesa',
    pecas: () => ({ tronco: 'vestido_campones', porCima: 'xale', pes: 'sandalia', cabeca: 'lenco_cabeca', orelhas: 'argola' }),
  },
];

/** Aplica um visual: troca as peças (todas) e, se o visual tiver, o cabelo. */
export function aplicarVisual(id: Identidade, v: VisualPronto) {
  const pecas: Partial<Record<Encaixe, PecaVestida>> = {};
  for (const [e, x] of Object.entries(v.pecas(id.genero)) as [Encaixe, string | [string, ...number[]]][]) {
    const [pid, ...cores] = typeof x === 'string' ? [x] : x;
    const def = peca(pid);
    if (def) pecas[e] = { id: pid, cores: def.cores.map((c, i) => cores[i] ?? c.padrao) };
  }
  id.pecas = pecas;
  const cab = v.cabelo?.[id.genero];
  if (cab && defCabelo(cab)) id.cabelo.id = cab;
}
