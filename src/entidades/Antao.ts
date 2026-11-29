import { identidadeDaFicha } from '../personagem/Npcs';
import type { DefNpc } from './Npc';

/**
 * Santo Antão do Deserto, seguindo a iconografia tradicional (como nos painéis do século XV): ancião magro, calvo no
 * alto, com a coroa de cabelo branco dos lados e a barba branca longa de eremita; o hábito castanho com o cordão e,
 * por cima, a capa escura aberta, com o capuz caído e o tau claro no lado esquerdo do peito; na mão direita o
 * bastão em tau com o sino pendurado, na esquerda o livro; a auréola atrás da cabeça.
 */
export const identidadeDeAntao = () =>
  identidadeDaFicha({
    genero: 'm', idade: 'idoso', pele: 0xd6a27a, compleicao: 'magro',
    rosto: {
      formato: 'fino', olhos: 'sonolentos', sobrancelhas: 'grossas', corSobrancelhas: 0xe8e4da, nariz: 'comprido',
      boca: 'neutra', orelhas: 'pequenas', barba: 'ermitao', bigode: 'cheio',
    },
    cabelo: 'calvo_coroa', corCabelo: 0xf1efe8,
    pecas: {
      tronco: ['habito', 0x8a6440, 0x4a3420, 0x8a6440],
      porCima: ['manto_eremita', 0x2b211c, 0xe8eef6],
      pes: ['sandalia', 0x4a3020],
      maoD: 'cajado_tau',
      maoE: 'livro',
      aureola: 'aureola',
    },
  });

/** Santo Antão, guia do Deserto das Vozes (dom da Ciência). Gesticula com a mão do livro; o cajado fica firme. */
export const ANTAO: DefNpc = {
  id: 'antao',
  falante: 'antao',
  no: 'antao',
  rotulo: 'F: falar com Santo Antão',
  santo: true,
  visual: identidadeDeAntao(),
};
