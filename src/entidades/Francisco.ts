import { medidas, type Medidas } from '../personagem/Medidas';
import type { Pose } from '../personagem/Rig';
import { identidadeDaFicha } from '../personagem/Npcs';
import type { Marca } from '../personagem/tipos';
import type { DefNpc } from './Npc';

/**
 * As chagas (os estigmas do monte Alverne, 1224): nas duas mãos, na palma e no dorso, e no peito dos dois pés. A do
 * lado fica sob o hábito.
 */
export function estigmas(m: Medidas): Marca[] {
  const { w, d, mao } = m.braco;
  const marcas: Marca[] = [];
  const xm = Math.floor(w / 2) - 1, ym = Math.floor(mao / 2);
  for (const parte of ['bracoE', 'bracoD'] as const)
    for (const z of [0, d - 1]) for (const x of [xm, xm + 1]) marcas.push({ tipo: 'estigma', parte, x, y: ym, z });
  const p = m.perna, xp = Math.floor(p.w / 2) - 1;
  for (const parte of ['canelaE', 'canelaD'] as const)
    for (const x of [xp, xp + 1]) marcas.push({ tipo: 'estigma', parte, x, y: p.pe - 1, z: p.d });
  return marcas;
}

/**
 * São Francisco de Assis, a partir da imagem de referência do projeto e da iconografia tradicional: frade de rosto
 * sereno, com a tonsura e a barba castanha; o hábito castanho de mangas largas, com o capuz nas costas e o cordão
 * claro dos três nós (pobreza, castidade e obediência), o terço de contas de madeira na cintura, descalço, com os
 * estigmas; os braços erguidos com as pombas pousadas nas mãos (a pregação às aves); a auréola clara.
 */
export function identidadeDeFrancisco() {
  const id = identidadeDaFicha({
    genero: 'm', idade: 'adulto', pele: 0xe0aa82, compleicao: 'magro',
    rosto: { formato: 'oval', olhos: 'sonolentos', sobrancelhas: 'finas', nariz: 'comprido', boca: 'neutra', orelhas: 'pequenas', barba: 'cheia', bigode: 'cheio' },
    cabelo: 'tonsura', corCabelo: 0x5a3620,
    pecas: {
      tronco: ['habito', 0x8e5a32, 0xd8c8a0, 0x8e5a32],
      pescoco: 'terco_cinto',
      pes: 'descalco',
      maoD: 'pomba_d',
      maoE: 'pomba_e',
      aureola: ['aureola', 0xf0d878],
    },
  });
  id.marcas.pontos = estigmas(medidas(id));
  return id;
}

/** Os braços erguidos e abertos, as mãos para o alto com as pombas, balançando de leve; o olhar um pouco para cima. */
export function bracosErguidos(pose: Pose, t: number) {
  pose.bD = -2.85 + Math.sin(t * 0.9) * 0.04;
  pose.bE = -2.85 + Math.sin(t * 0.9 + 1.3) * 0.04;
  pose.bDz = 0.5;
  pose.bEz = -0.5;
  pose.cabecaRx -= 0.12;
}

/** São Francisco de Assis, guia da Cidade Dourada (dom da Piedade). Fala com a cabeça e o tronco: os braços ficam com as pombas. */
export const FRANCISCO: DefNpc = {
  id: 'francisco',
  falante: 'francisco',
  no: 'francisco',
  rotulo: 'F: falar com São Francisco',
  santo: true,
  visual: identidadeDeFrancisco(),
  pose: bracosErguidos,
  bracosFixos: true,
};
