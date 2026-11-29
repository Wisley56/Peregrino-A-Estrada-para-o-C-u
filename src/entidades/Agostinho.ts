import { identidadeDaFicha } from '../personagem/Npcs';
import type { Pose } from '../personagem/Rig';
import type { DefNpc } from './Npc';

/**
 * Santo Agostinho, bispo de Hipona e doutor da Igreja, como nas imagens tradicionais: pele morena de africano do
 * norte (ele era de Tagaste, na Numídia), a barba cheia, castanha e já grisalha; o hábito preto dos agostinianos com
 * o cinto de couro e, por cima, o pluvial de bispo em brocado de ouro, com os galões vermelhos, o capuz de enfeite e
 * o fecho com a pedra; a cruz peitoral, a mitra com as ínfulas e a auréola. Na mão direita, o coração em chamas
 * trespassado pela flecha; na esquerda, o báculo.
 */
export const identidadeDeAgostinho = () =>
  identidadeDaFicha({
    genero: 'm', idade: 'adulto', pele: 0xb07a52,
    rosto: { formato: 'quadrado', olhos: 'amendoados', sobrancelhas: 'grossas', nariz: 'largo', boca: 'fina', barba: 'cheia', bigode: 'cheio' },
    cabelo: 'social', corCabelo: 0x5a4232, mechas: 0x9a9088,
    pecas: {
      tronco: 'habito_cinto',
      porCima: 'pluvial',
      pescoco: 'cruz_peitoral',
      cabeca: 'mitra',
      pes: ['sapatilha', 0x2a2420, 0x2a2420],
      maoD: 'coracao_chamas',
      maoE: 'baculo',
      aureola: 'aureola',
    },
  });

/** O coração mostrado à frente do peito; o báculo um pouco à frente do corpo. */
function mostrarCoracao(pose: Pose) {
  pose.bD = -0.7;
  pose.bDz = -0.12;
  pose.bE = -0.18;
}

/** Santo Agostinho, guia do Vale do Esquecimento: a conversão e o Temor de Deus. Gesticula com a mão do coração. */
export const AGOSTINHO: DefNpc = {
  id: 'agostinho',
  falante: 'agostinho',
  no: 'agostinho',
  rotulo: 'F: falar com Santo Agostinho',
  santo: true,
  visual: identidadeDeAgostinho(),
  pose: mostrarCoracao,
};
