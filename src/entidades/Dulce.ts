import * as THREE from 'three';
import { montarFigurino, type Figurino } from '../personagem/Figurino';
import { F, alturaQuadril } from '../personagem/Medidas';
import { identidadeDaFicha, montarNpc, type FichaNpc, type Humano } from '../personagem/Npcs';
import type { Pose } from '../personagem/Rig';
import type { DefNpc } from './Npc';
import { deitado, nasCostas } from './Enfermos';

/** O hábito da congregação de Dulce: túnica branca, escapulário e véu azul-marinho, a gola e a touca brancas. */
const BRANCO = 0xeceae6, MARINHO = 0x1c2a4c, GOLA = 0xfafaf8, SAPATO = 0x2a2420;
/** O aro dos óculos da superiora, de metal claro: escuro, ao lado do véu azul-marinho, ele fechava o rosto. */
const ARO = 0xb4aa98;
const freira = (): FichaNpc['pecas'] => ({
  tronco: ['habito_dulce', BRANCO, MARINHO, GOLA],
  cabeca: ['veu_freira', MARINHO, GOLA],
  pes: ['sapatilha', SAPATO, SAPATO],
});

/**
 * Santa Dulce dos Pobres (Irmã Dulce), a partir da imagem de referência: muito pequena e magra, o rosto claro, os
 * olhos vivos e o sorriso pequeno e cansado; o hábito branco com o escapulário azul-marinho, a gola redonda, o véu
 * com a touca, a medalha de Nossa Senhora (verde e prata) e o crucifixo de madeira escura na mão. Dentro da região
 * ela não tem auréola: é só uma freira. A auréola vem na cena final.
 */
export const identidadeDeDulce = () =>
  identidadeDaFicha({
    genero: 'f', idade: 'adulto', pele: 0xe8c2a2, altura: -2, compleicao: 'magro',
    rosto: { formato: 'oval', olhos: 'amendoados', sobrancelhas: 'finas', corSobrancelhas: 0x6a4a36, nariz: 'pequeno', boca: 'sorriso', orelhas: 'escondidas' },
    cabelo: 'coque_baixo', corCabelo: 0x4a3020,
    pecas: { ...freira(), pescoco: 'medalha', maoD: 'crucifixo_mao' },
  });

/**
 * A madre superiora do Convento de Santo Antônio: o mesmo hábito, mais alta, o rosto mais velho e sério, os óculos
 * redondos de aro fino de metal, as sobrancelhas grisalhas e a boca reta, de quem responde por uma casa inteira.
 */
export const identidadeDaSuperiora = () =>
  identidadeDaFicha({
    genero: 'f', idade: 'idoso', pele: 0xe0b89c,
    rosto: { formato: 'quadrado', olhos: 'simples', sobrancelhas: 'grossas', corSobrancelhas: 0x9a948a, nariz: 'reto', boca: 'fina', orelhas: 'escondidas' },
    cabelo: 'coque_baixo', corCabelo: 0x8a8278,
    pecas: { ...freira(), olhos: ['oculos_redondos', ARO] },
  });

/** As mãos juntas na frente, segurando o crucifixo; a cabeça um pouco curvada. */
function maosJuntas(pose: Pose) {
  pose.bD = pose.bE = -0.42;
  pose.bDz = -0.22;
  pose.bEz = 0.22;
  pose.cabecaRx += 0.08;
}

/** Os dois braços para a frente, carregando o menino; a cabeça curvada, olhando para ele. */
function colo(pose: Pose, t: number) {
  pose.bD = pose.bE = -1.05 + Math.sin(t * 1.6) * 0.015;
  pose.bDz = -0.18;
  pose.bEz = 0.18;
  pose.cabecaRx += 0.32;
  pose.corpoRx -= 0.06;
}

/** O menino doente (o mesmo do colo de Irmã Dulce): pele morena, cabelo preto, a camisa gasta e o calção. */
const MENINO: Figurino = { genero: 'm', idade: 'crianca', pele: 0x8a5a3a, penteado: 'curto', corCabelo: 0x1a1410, traje: 'trapos', cor: 0xcfc6ae, cor2: 0x5a5040 };

/**
 * `costas`: agarrado às costas de quem o carrega, os braços por cima dos ombros e a cabeça caída de lado;
 * `deitado`: de costas numa esteira, a cabeça para −z.
 */
export function menino(pose: 'costas' | 'deitado', base?: number): THREE.Object3D {
  const h = montarFigurino(MENINO);
  return pose === 'costas' ? nasCostas(h, MENINO) : deitado(h, base);
}

/** O menino do colo é menor que a criança padrão (pequeno e magro da fome): cabe nos braços de Dulce. */
const ESCALA_MENINO = 0.7;
/** A cabeça dele, ainda menor (em relação ao corpo dele). */
const ESCALA_CABECA_MENINO = 0.8;

/**
 * Dulce com o menino no colo: ele deitado de costas sobre os antebraços dela, a cabeça no braço esquerdo (−x), as
 * pernas caídas sobre o direito, um braço solto pendendo, a cabeça virada para ela.
 */
function dulceComMenino(): Humano {
  const h = montarNpc(identidadeDeDulce());
  const m = h.m, j = h.juntas;
  const c = montarFigurino(MENINO);
  const cj = c.juntas, cm = c.m;
  // o quadril do menino na origem, deitado de costas e meio virado para fora (o rosto para quem olha), com a
  // cabeça para −x
  c.raiz.position.y = -alturaQuadril(cm) * F;
  const deitadoDeCostas = new THREE.Group();
  deitadoDeCostas.rotation.set(-Math.PI / 2, -0.9, 0);
  deitadoDeCostas.add(c.raiz);
  const noColo = new THREE.Group();
  // primeiro vira a cabeça para −x, depois a deixa pender um pouco sobre o braço dela
  noColo.rotation.set(0, Math.PI / 2, 0.15, 'ZYX');
  noColo.scale.setScalar(ESCALA_MENINO);
  noColo.add(deitadoDeCostas);
  // sobre os antebraços: um pouco abaixo do ombro e à frente do peito
  const ombro = (alturaQuadril(m) + m.bracoY) * F, braco = m.braco.comp * F;
  noColo.position.set(0.14, ombro - braco * 0.47 + 0.05, braco * 0.62 + 0.02);
  cj.joelhoE.rotation.x = cj.joelhoD.rotation.x = 1.45;
  cj.pernaE.rotation.x = cj.pernaD.rotation.x = -0.25;
  cj.bracoE.rotation.x = 1.3; // o braço de fora, pendendo
  cj.bracoD.rotation.x = -0.4;
  cj.cabeca.rotation.set(0.2, 0, 0);
  // a cabeça da criança padrão é grande para o corpo; no colo, vista de perto ao lado da de Dulce, ela pesava demais
  cj.cabeca.scale.setScalar(ESCALA_CABECA_MENINO);
  j.corpo.add(noColo);
  return h;
}

/** A madre superiora: quem dá (ou não) a licença para o galinheiro. Personagem da história da região, como Dulce. */
export const SUPERIORA: DefNpc = {
  id: 'superiora',
  falante: 'superiora',
  no: 'bahia_superiora',
  rotulo: 'F: falar com a madre superiora',
  santo: true,
  visual: identidadeDaSuperiora(),
  pose: maosJuntas,
};

/** Irmã Dulce, guia das Ruas da Bahia (aperfeiçoa o dom da Piedade). */
export const DULCE: DefNpc = {
  id: 'dulce',
  falante: 'dulce',
  no: 'dulce',
  rotulo: 'F: falar com Irmã Dulce',
  santo: true,
  visual: identidadeDeDulce(),
  pose: maosJuntas,
};

/** Irmã Dulce na primeira aparição, com o menino doente nos braços (os braços não largam o menino para gesticular). */
export const DULCE_COM_MENINO: DefNpc = { ...DULCE, id: 'dulce_menino', visual: dulceComMenino, pose: colo, bracosFixos: true };
