/**
 * As peças da gente do povo e dos confessores (os NPCs): trapos, hábito, avental, véu de pano, capuz, chapéu de
 * feltro, a auréola e os objetos de mão (cesto, pão, bolsa, livro, bastão, muleta, guarda-chuva).
 *
 * Os objetos de mão se pintam no braço (a ponta da mão em y = 0, a frente em +z): `maoD` no `bracoD` (+x, o do
 * cajado do peregrino) e `maoE` no `bracoE` (−x). O peregrino tem as duas mãos ocupadas (o cajado e a lamparina),
 * então eles ficam fora da criação (`doJogador`).
 */
import { sombra } from '../cor';
import { alturaQuadril } from '../Medidas';
import { Mat, type Pintura } from '../Pintura';
import type { Encaixe } from '../tipos';
import { FIXAS } from './cores';
import { abaixoDoQuadril, calca, capuzNasCostas, cinto, colarinho, corpete, fileira, frente, manga, meioX, pernaSobSaia, saia } from './molde';
import type { DefPeca } from './tipos';

const OURO = 0xd8b04a;
const MADEIRA = 0x6e4a2a;

/** Um número de 0 a 1 fixo para cada voxel (rasgos e remendos sempre no mesmo lugar). */
function acaso(x: number, y: number, z: number) {
  const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return h - Math.floor(h);
}

/** O voxel mais à frente em (x, y) já pintado (roupa por cima do corpo), ou o da fileira. */
const frenteDe = (p: Pintura, x: number, y: number) => frente(p, x, y) ?? fileira(p, Math.max(0, y)).z1;

// ——— roupas ———

export const ROUPAS_POVO: DefPeca[] = [
  {
    id: 'trapos', nome: 'Trapos', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo', ocupa: ['pernas'],
    cores: [{ nome: 'Camisa', padrao: 0x8a7a5a }, { nome: 'Calção', padrao: 0x5a4a3a }],
    pintar(p, [r, calcao]) {
      // a camisa gasta de manga curta, a barra rasgada e remendos; o calção até o joelho
      const remendo = sombra(r, 0.22);
      const gasta = (x: number, y: number, z: number) => (acaso(x, y, z) < 0.07 ? remendo : r);
      manga(p, gasta, 'curta');
      calca(p, calcao, 'bermuda');
      if (p.parte !== 'tronco') return;
      corpete(p, gasta);
      saia(p, gasta, 3);
      for (let k = 2; k <= 3; k++) p.g.cada((x, y, z) => void (y === -k && acaso(x, y, z) < 0.45 && p.apagar(x, y, z)));
    },
  },
  {
    id: 'habito', nome: 'Hábito franciscano', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo', ocupa: ['pernas'],
    cores: [{ nome: 'Hábito', padrao: 0x6a4a30 }, { nome: 'Cordão', padrao: FIXAS.cordaBranca }, { nome: 'Estola', padrao: 0x6a4a30 }],
    pintar(p, [r, cordao, estola]) {
      const ate = abaixoDoQuadril(p, 0.94);
      manga(p, r);
      // a manga larga: um voxel a mais em volta, nas fileiras perto da mão
      if (p.ehBraco) p.casca(r, Mat.Tecido, (_x, y) => y >= p.m.braco.mao && y < p.m.braco.mao + 4);
      pernaSobSaia(p, r, ate);
      if (p.parte !== 'tronco') return;
      const { cintura, corpo } = p.m.tronco;
      corpete(p, r);
      saia(p, r, ate, { roda: 1 });
      colarinho(p, sombra(r, 0.12), Mat.Tecido, false);
      capuzNasCostas(p, sombra(r, 0.12));
      cinto(p, cordao, cintura, 1, Mat.Tecido);
      // o cordão pende do lado, com os três nós (pobreza, castidade, obediência)
      const x = Math.floor(meioX(p)) + 3;
      const z = frenteDe(p, x, cintura) + 1;
      const fim = -Math.round(ate * 0.55);
      for (let y = cintura - 1; y >= fim; y--) p.ponto(x, y, z, cordao);
      for (const y of [cintura - 5, Math.round((cintura - 5 + fim) / 2), fim + 1]) p.ponto(x - 1, y, z, cordao).ponto(x + 1, y, z, cordao);
      // a estola do confessor, quando tem cor própria: duas faixas pelo peito, abaixo do cordão
      if (estola !== r) {
        const c = meioX(p);
        for (const xe of [Math.floor(c) - 2, Math.ceil(c) + 1])
          for (let y = -Math.round(ate * 0.45); y < corpo; y++) p.ponto(xe, y, frenteDe(p, xe, y) + (y < cintura + 1 && y >= cintura ? 0 : 1), estola);
      }
    },
  },
  {
    id: 'avental', nome: 'Avental', categoria: 'Por cima', encaixe: 'porCima', epoca: 'atemporal',
    cores: [{ nome: 'Avental', padrao: 0xe8e0cc }],
    pintar(p, [cor]) {
      if (p.parte !== 'tronco') return;
      const { cintura, peito } = p.m.tronco;
      const c = meioX(p);
      const ate = abaixoDoQuadril(p, 0.55);
      // o peitilho, as alças e a saia do avental na frente; o laço na cintura
      for (let y = -ate; y < peito + 2; y++) {
        const meia = y < cintura ? 4 : 2.5;
        for (let x = Math.floor(c - meia); x < Math.ceil(c + meia); x++) p.ponto(x, y, frenteDe(p, x, y) + 1, cor);
      }
      cinto(p, sombra(cor, 0.1), cintura, 1, Mat.Tecido);
    },
  },
];

// ——— cabeça ———

export const ACESSORIOS_POVO: DefPeca[] = [
  {
    id: 'veu_pano', nome: 'Véu de pano', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'antigo', sugerido: 'f',
    cores: [{ nome: 'Véu', padrao: 0x6a7a8a }],
    cortaCabelo: 12,
    pintar(p, [cor]) {
      if (p.parte !== 'cabeca') return;
      const { w, h, d } = p.m.cabeca;
      // cobre o alto, os lados e a nuca, solto em volta do rosto, e cai pelas costas até os ombros
      for (let y = 1; y <= h; y++)
        for (let x = -1; x <= w; x++)
          for (let z = -1; z <= d - 1; z++) {
            const borda = x === -1 || x === w || z === -1 || y === h;
            const rosto = z >= d - 2 && y < 10 && x >= 0 && x < w;
            if (borda && !rosto) p.ponto(x, y, z, cor);
          }
      for (let x = 0; x < w; x++) p.ponto(x, h + 1, d / 2, sombra(cor, 0.08));
      for (let y = -6; y < 2; y++) for (let x = -1; x <= w; x++) if (y >= -4 || acaso(x, y, 0) >= 0.3) p.ponto(x, y, -2, cor);
      for (let y = -2; y < 2; y++) for (let z = -1; z < d - 3; z++) p.ponto(-2, y, z, cor).ponto(w + 1, y, z, cor);
    },
  },
  {
    id: 'capuz', nome: 'Capuz', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'antigo',
    cores: [{ nome: 'Capuz', padrao: 0x5a4a3a }],
    cortaCabelo: 12,
    pintar(p, [cor]) {
      if (p.parte !== 'cabeca') return;
      const { w, h, d } = p.m.cabeca;
      const dentro = sombra(cor, 0.35);
      // o capuz levantado: largo, fundo, a ponta caída atrás; por dentro, a sombra em volta do rosto
      for (let y = 0; y <= h + 1; y++)
        for (let x = -2; x <= w + 1; x++)
          for (let z = -2; z <= d; z++) {
            const borda = x <= -1 || x >= w || z <= -1 || y >= h;
            if (!borda) continue;
            const abertura = z >= d - 1 && x >= 1 && x < w - 1 && y < h - 1;
            if (abertura) continue;
            const quina = (x === -2 || x === w + 1) && (z === -2 || y === h + 1);
            if (quina) continue;
            p.ponto(x, y, z, z === d && (x <= 0 || x >= w - 1 || y >= h - 1) ? dentro : cor);
          }
      p.caixa(w / 2 - 2, -4, -3, 4, 6, 1, cor).caixa(w / 2 - 1, -6, -3, 2, 2, 1, cor);
    },
  },
  {
    id: 'chapeu_feltro', nome: 'Chapéu de feltro', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'moderno', sugerido: 'm',
    cores: [{ nome: 'Feltro', padrao: 0x4a4440 }, { nome: 'Fita', padrao: 0x2a2624 }],
    mola: true, cortaCabelo: 0,
    pintar(p, [feltro, fita]) {
      if (p.parte !== 'chapeu') return;
      const { w, h, d } = p.m.cabeca;
      // a aba média, a copa com o vinco no alto e a fita
      p.caixa(-3, h, -3, w + 6, 1, d + 6, feltro, Mat.Couro);
      p.caixa(0, h + 1, 0, w, 4, d, feltro, Mat.Couro);
      p.caixa(1, h + 5, 1, w - 2, 1, d - 2, feltro, Mat.Couro);
      for (let z = 2; z < d - 2; z++) p.apagar(w / 2 - 1, h + 5, z).apagar(w / 2, h + 5, z);
      p.caixa(-1, h + 1, -1, w + 2, 1, d + 2, fita);
    },
  },
  {
    id: 'aureola', nome: 'Auréola', categoria: 'Santos', encaixe: 'aureola', epoca: 'atemporal', soNpc: true,
    cores: [{ nome: 'Ouro', padrao: OURO }],
    pintar(p, [ouro]) {
      if (p.parte !== 'cabeca') return;
      const { w, h } = p.m.cabeca;
      // o disco atrás da cabeça, em pé, como nas imagens
      const cx = w / 2, cy = h * 0.62, claro = sombra(ouro, -0.25);
      for (let x = -6; x < w + 6; x++)
        for (let y = -4; y < h + 8; y++) {
          const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
          if (r > 8.2 && r < 10.6) p.ponto(x, y, -4, (x + y) % 2 ? ouro : claro, Mat.Metal);
        }
    },
  },
];

// ——— mãos ———

/** A altura do chão no braço (y negativo), com o braço caído: para bastões e muletas que chegam ao chão. */
export const chaoNoBraco = (p: Pintura) => -Math.round(alturaQuadril(p.m) + p.m.bracoY - p.m.braco.comp);
/** O x do lado de fora do braço (onde a muleta encosta). */
const foraDoBraco = (p: Pintura) => (p.parte === 'bracoD' ? p.m.braco.w : -1);

export type DefMao = Omit<DefPeca, 'encaixe' | 'pintar'> & { mao: 'E' | 'D'; pintar(p: Pintura, cores: number[]): void };
/** Um objeto de mão: pinta só no braço daquela mão. */
export const naMao = (d: DefMao): DefPeca => ({
  ...d,
  encaixe: `mao${d.mao}` as Encaixe,
  pintar(p, cores) {
    if (p.parte === `braco${d.mao}`) d.pintar(p, cores);
  },
});

export const MAOS: DefPeca[] = [
  naMao({
    id: 'bastao', nome: 'Bastão', categoria: 'Mãos', epoca: 'antigo', mao: 'D',
    cores: [{ nome: 'Madeira', padrao: MADEIRA }],
    pintar(p, [cor]) {
      // do chão até acima do ombro, como um cajado de caminhante
      const x = Math.floor(p.m.braco.w / 2), z = p.m.braco.d;
      for (let y = chaoNoBraco(p); y < p.m.braco.comp + 6; y++) p.ponto(x, y, z, cor, Mat.Couro);
      p.ponto(x, p.m.braco.comp + 6, z, sombra(cor, 0.2), Mat.Couro);
    },
  }),
  naMao({
    id: 'muleta', nome: 'Muleta', categoria: 'Mãos', epoca: 'antigo', mao: 'D',
    cores: [{ nome: 'Madeira', padrao: MADEIRA }],
    pintar(p, [cor]) {
      const { comp, d } = p.m.braco;
      const x = foraDoBraco(p), z = Math.floor(d / 2);
      for (let y = chaoNoBraco(p); y < comp - 2; y++) p.ponto(x, y, z, cor, Mat.Couro);
      // o apoio debaixo do braço e a pega na altura da mão
      p.caixa(x, comp - 2, z - 2, 1, 1, 5, cor, Mat.Couro).caixa(x - Math.sign(x + 0.5) , 1, z, 1, 1, 1, cor, Mat.Couro);
    },
  }),
  naMao({
    id: 'guarda_chuva', nome: 'Guarda-chuva', categoria: 'Mãos', epoca: 'moderno', mao: 'D',
    cores: [{ nome: 'Pano', padrao: 0x2a2826 }, { nome: 'Cabo', padrao: MADEIRA }],
    pintar(p, [pano, cabo]) {
      const x = Math.floor(p.m.braco.w / 2), z = p.m.braco.d;
      // fechado e apoiado: o cabo curvo acima da mão, o pano enrolado e a ponteira no chão
      p.caixa(x, 1, z, 1, 3, 1, cabo, Mat.Couro).ponto(x, 4, z - 1, cabo, Mat.Couro).ponto(x, 4, z - 2, cabo, Mat.Couro).ponto(x, 3, z - 2, cabo, Mat.Couro);
      const chao = chaoNoBraco(p);
      for (let y = chao + 2; y < 1; y++) {
        const grosso = y < -2 && y > chao + 4;
        p.ponto(x, y, z, pano);
        if (grosso) p.ponto(x - 1, y, z, pano).ponto(x + 1, y, z, pano).ponto(x, y, z + 1, pano).ponto(x, y, z - 1, pano);
      }
      p.caixa(x, chao, z, 1, 2, 1, 0xa8a49a, Mat.Metal);
    },
  }),
  naMao({
    id: 'cesto', nome: 'Cesto', categoria: 'Mãos', epoca: 'antigo', mao: 'E',
    cores: [{ nome: 'Vime', padrao: 0xb08a4a }, { nome: 'Pães', padrao: 0xd8a050 }],
    pintar(p, [vime, paes]) {
      const { w, d } = p.m.braco;
      const tramado = (x: number, y: number, z: number) => ((x + y + z + 100) % 2 ? vime : sombra(vime, 0.15));
      // pendurado da mão pela alça
      p.caixa(-2, -7, -2, w + 4, 5, d + 4, tramado, Mat.Couro);
      p.caixa(-1, -2, -1, w + 2, 1, d + 2, paes, Mat.Liso);
      for (let y = -2; y < 1; y++) p.ponto(-2, y, Math.floor(d / 2), tramado, Mat.Couro).ponto(w + 1, y, Math.floor(d / 2), tramado, Mat.Couro);
      p.caixa(-2, 1, Math.floor(d / 2), w + 4, 1, 1, tramado, Mat.Couro);
    },
  }),
  naMao({
    id: 'pao', nome: 'Pão', categoria: 'Mãos', epoca: 'antigo', mao: 'E',
    cores: [{ nome: 'Pão', padrao: 0xd8a050 }],
    pintar(p, [cor]) {
      const { w, d } = p.m.braco;
      p.caixa(-1, -1, d, w + 2, 3, 3, cor, Mat.Liso);
      for (let x = 0; x < w; x += 2) p.ponto(x, 2, d + 1, sombra(cor, -0.2), Mat.Liso);
    },
  }),
  naMao({
    id: 'bolsa', nome: 'Bolsa', categoria: 'Mãos', epoca: 'atemporal', mao: 'E',
    cores: [{ nome: 'Couro', padrao: 0x6a3a20 }, { nome: 'Fecho', padrao: OURO }],
    pintar(p, [couro, fecho]) {
      const { w, d } = p.m.braco;
      p.caixa(-1, -6, -1, w + 2, 5, d + 2, couro, Mat.Couro);
      p.caixa(0, -1, Math.floor(d / 2), w, 2, 1, couro, Mat.Couro);
      p.caixa(Math.floor(w / 2) - 1, -3, d + 1, 2, 2, 1, fecho, Mat.Metal);
    },
  }),
  naMao({
    id: 'livro', nome: 'Livro', categoria: 'Mãos', epoca: 'antigo', mao: 'E',
    cores: [{ nome: 'Capa', padrao: 0x8e1b2a }, { nome: 'Páginas', padrao: 0xefe4c8 }],
    pintar(p, [capa, folhas]) {
      const { w, d } = p.m.braco;
      // seguro de pé contra a mão, a lombada para baixo
      p.caixa(-1, -2, d, w + 3, 8, 2, capa, Mat.Couro);
      p.caixa(-1, 5, d, w + 3, 1, 2, folhas, Mat.Liso);
      p.caixa(w + 1, -1, d, 1, 6, 2, folhas, Mat.Liso);
    },
  }),
];
