/**
 * As peças dos santos dos tempos apostólicos (Paulo, Lucas, Aristarco), como nos ícones: a túnica comprida com o
 * clavo, o himácio (o manto grego) passando pelo ombro esquerdo e cruzando o peito, o grilhão do preso, e o que a mão
 * leva (a espada do martírio, a pena, o rolo). A roupa e o grilhão entram na criação; o que vai na mão, só nos NPCs.
 */
import { sombra } from '../cor';
import { Mat } from '../Pintura';
import { abaixoDoQuadril, colarinho, corpete, fileira, frente, manga, meioX, pernaSobSaia, saia, tras } from './molde';
import { chaoNoBraco, naMao } from './povo';
import type { DefPeca } from './tipos';

const OURO = 0xd9b24a;

export const ROUPAS_APOSTOLICAS: DefPeca[] = [
  {
    id: 'tunica_clavo', nome: 'Túnica com clavo', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo', ocupa: ['pernas'],
    cores: [{ nome: 'Túnica', padrao: 0xe4dcc8 }, { nome: 'Clavo', padrao: 0x8a3a22 }],
    pintar(p, [r, clavo]) {
      // a túnica até os tornozelos, de manga comprida, com as duas faixas (clavos) descendo dos ombros
      const ate = abaixoDoQuadril(p, 0.9);
      manga(p, r);
      pernaSobSaia(p, r, ate);
      if (p.parte !== 'tronco') return;
      const { corpo } = p.m.tronco;
      corpete(p, r);
      saia(p, r, ate, { roda: 1 });
      colarinho(p, sombra(r, 0.1), Mat.Tecido, true);
      const c = meioX(p);
      for (const x of [Math.floor(c) - 3, Math.ceil(c) + 2])
        for (let y = -ate + 1; y < corpo; y++) {
          const zf = frente(p, x, y), zt = tras(p, x, y);
          if (zf !== null) p.ponto(x, y, zf, clavo);
          if (zt !== null) p.ponto(x, y, zt, clavo);
        }
    },
  },
  {
    id: 'himacio', nome: 'Himácio', categoria: 'Por cima', encaixe: 'porCima', epoca: 'antigo',
    cores: [{ nome: 'Manto', padrao: 0xa04a2a }, { nome: 'Barra', padrao: OURO }],
    pintar(p, [cor, barra]) {
      // o braço esquerdo (−x) vai coberto pelo manto até o pulso
      if (p.parte === 'bracoE') {
        const y0 = p.m.braco.mao + 1;
        p.casca(cor, Mat.Tecido, (_x, y) => y >= y0);
        p.cobrir(cor, Mat.Tecido, (_x, y) => y >= y0);
        return;
      }
      if (p.parte !== 'tronco') return;
      const { corpo } = p.m.tronco;
      const f0 = fileira(p, 0), fc = fileira(p, corpo - 1);
      const meioZ = (f0.z0 + f0.z1) / 2;
      const ate = abaixoDoQuadril(p, 0.72);
      // a faixa que cruza a frente: do ombro esquerdo (−x, no alto) ao quadril direito (+x, embaixo)
      const naFaixa = (x: number, y: number) => {
        const t = (x - fc.x0) / Math.max(1, fc.x1 - fc.x0);
        return Math.abs(y - (corpo - 1) * (1 - t)) < 3;
      };
      // o tronco: as costas, o lado esquerdo e a faixa
      p.casca(cor, Mat.Tecido, (x, y, z) => y >= 0 && y < corpo && (z < meioZ || x < meioX(p) - 2 || naFaixa(x, y)));
      // o pano sobre o ombro esquerdo
      for (let x = fc.x0 - 1; x < meioX(p); x++) for (let z = fc.z0 - 1; z <= fc.z1 + 1; z++) p.ponto(x, corpo, z, cor);
      // abaixo do quadril: as costas e o lado esquerdo, até a canela; a frente fica aberta e mostra a túnica
      for (let k = 0; k <= ate; k++)
        for (let x = f0.x0 - 2; x <= f0.x1 + 2; x++)
          for (let z = f0.z0 - 2; z <= f0.z1 + 2; z++) {
            const borda = x < f0.x0 - 1 || x > f0.x1 + 1 || z < f0.z0 - 1 || z > f0.z1 + 1;
            const frenteAberta = z > meioZ && x > meioX(p) - 2 - Math.floor(k / 4);
            if (!borda || frenteAberta || p.g.tem(x, -k, z)) continue;
            p.ponto(x, -k, z, k === ate ? barra : cor);
          }
    },
  },
  {
    id: 'grilhao', nome: 'Grilhão', categoria: 'Pulso', encaixe: 'pulsoE', epoca: 'antigo',
    cores: [{ nome: 'Ferro', padrao: 0x4a4c52 }],
    pintar(p, [ferro]) {
      // a algema no pulso e os elos caindo dela (At 28,20: "por causa da esperança de Israel trago esta corrente")
      if (p.parte !== 'bracoD') return;
      const { mao, w, d } = p.m.braco;
      for (let y = mao; y < mao + 2; y++)
        for (let x = -1; x <= w; x++) for (let z = -1; z <= d; z++) if (x < 0 || x >= w || z < 0 || z >= d) p.ponto(x, y, z, ferro, Mat.Metal);
      for (let k = 0; k < 9; k++) p.ponto(w + (k % 2), mao - 1 - k, Math.floor(d / 2), k % 2 ? sombra(ferro, -0.3) : ferro, Mat.Metal);
    },
  },
];

export const MAOS_APOSTOLICAS: DefPeca[] = [
  naMao({
    id: 'espada', nome: 'Espada', categoria: 'Mãos', epoca: 'antigo', mao: 'D',
    cores: [{ nome: 'Lâmina', padrao: 0xc8ccd4 }, { nome: 'Punho', padrao: 0x6a4428 }],
    pintar(p, [lamina, punho]) {
      // a espada do martírio, de ponta para baixo, segura pelo punho
      const x = Math.floor(p.m.braco.w / 2), z = p.m.braco.d;
      p.caixa(x, -1, z, 1, 4, 1, punho, Mat.Couro).ponto(x, 3, z, OURO, Mat.Metal);
      p.caixa(x - 2, -2, z, 5, 1, 1, OURO, Mat.Metal);
      for (let y = chaoNoBraco(p) + 3; y < -2; y++) p.ponto(x, y, z, lamina, Mat.Metal);
    },
  }),
  naMao({
    id: 'pena', nome: 'Pena de escrever', categoria: 'Mãos', epoca: 'antigo', mao: 'D',
    cores: [{ nome: 'Pena', padrao: 0xe8e2d0 }],
    pintar(p, [cor]) {
      const x = Math.floor(p.m.braco.w / 2), z = p.m.braco.d;
      p.ponto(x, -1, z, 0x2a2018, Mat.Liso);
      for (let y = 0; y < 7; y++) p.ponto(x, y, z, cor, Mat.Liso);
      for (let y = 3; y < 7; y++) p.ponto(x + 1, y, z, sombra(cor, 0.1), Mat.Liso);
    },
  }),
  naMao({
    id: 'rolo', nome: 'Rolo de pergaminho', categoria: 'Mãos', epoca: 'antigo', mao: 'E',
    cores: [{ nome: 'Pergaminho', padrao: 0xe6dcc0 }, { nome: 'Varetas', padrao: 0x8a6a42 }],
    pintar(p, [perg, vara]) {
      const { w, d } = p.m.braco;
      const x = Math.floor(w / 2) - 1;
      p.caixa(x, -4, d, 2, 10, 2, perg, Mat.Liso);
      p.caixa(x, -5, d, 2, 1, 2, vara, Mat.Couro).caixa(x, 6, d, 2, 1, 2, vara, Mat.Couro);
    },
  }),
];
