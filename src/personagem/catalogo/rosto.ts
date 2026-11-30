/**
 * Os traços do rosto, desenhados na cabeça de 12 × 12 × 12 voxels finos (o rosto em z = 11, o queixo em y = 0).
 * A disposição: boca na fileira 2, bigode na 3, nariz na 4 e 5, olhos na 5 e 6, sobrancelhas na 8 e 9; a franja do
 * cabelo começa na 10. Cada traço desenha o lado esquerdo e espelha o direito (`par`).
 */
import { misturar, sombra } from '../cor';
import { Mat } from '../Pintura';
import type { Pintura } from '../Pintura';
import type { OpcaoRosto } from './tipos';

/** O tom de sombra da pele (rugas, pálpebras). */
export const sombraPele = (p: Pintura) => misturar(p.v.corPele, 0x2a1a12, 0.22);
const labios = (p: Pintura) => p.v.id.rosto.corLabios ?? misturar(p.v.corPele, 0xb84a4a, 0.35);
const olho = (p: Pintura) => p.v.id.rosto.corOlhos;
const BRANCO = 0xf2ede4;
const CILIO = 0x2a1c16;

const frente = (p: Pintura) => p.m.cabeca.d - 1;
const espelho = (p: Pintura, x: number) => p.m.cabeca.w - 1 - x;

type Cor = number | ((x: number, y: number, z: number) => number | null);

/** Um voxel no rosto (z relativo à frente) e o seu espelho do outro lado. */
function par(p: Pintura, x: number, y: number, cor: Cor, mat = Mat.Liso, dz = 0) {
  const z = frente(p) + dz;
  p.ponto(x, y, z, cor, mat).ponto(espelho(p, x), y, z, cor, mat);
}
/** Uma fileira de x0 a x1 (inclusive), espelhada. */
function fila(p: Pintura, x0: number, x1: number, y: number, cor: Cor, mat = Mat.Liso, dz = 0) {
  for (let x = x0; x <= x1; x++) par(p, x, y, cor, mat, dz);
}
/** Tira um voxel da cabeça (só se ainda for pele: o formato não come o que outro traço pôs). */
function tirar(p: Pintura, x: number, y: number, z: number) {
  if (p.g.ehCorpo(x, y, z)) p.apagar(x, y, z);
}

// ——— formato ———

/** As arestas verticais da cabeça, de y0 a y1, nas quatro quinas. */
function quinas(p: Pintura, y0: number, y1: number) {
  const { w, d } = p.m.cabeca;
  for (let y = y0; y <= y1; y++) for (const x of [0, w - 1]) for (const z of [0, d - 1]) tirar(p, x, y, z);
}
/** O anel de arestas de uma fileira (a borda do topo ou do queixo). */
function anel(p: Pintura, y: number) {
  const { w, d } = p.m.cabeca;
  for (let x = 0; x < w; x++) for (const z of [0, d - 1]) tirar(p, x, y, z);
  for (let z = 0; z < d; z++) for (const x of [0, w - 1]) tirar(p, x, y, z);
}
/** Estreita o queixo: tira `n` colunas de cada lado nas fileiras de baixo. */
function maxilar(p: Pintura, ate: number, n: number) {
  const { w, d } = p.m.cabeca;
  for (let y = 0; y < ate; y++)
    for (let i = 0; i < n; i++)
      for (let z = 0; z < d; z++) {
        tirar(p, i, y, z);
        tirar(p, w - 1 - i, y, z);
      }
}

export const FORMATOS: OpcaoRosto[] = [
  { id: 'quadrado', nome: 'Quadrado', pintar() {} },
  {
    id: 'redondo', nome: 'Redondo',
    pintar(p) {
      const { h } = p.m.cabeca;
      quinas(p, 0, h - 1);
      anel(p, 0);
      anel(p, h - 1);
    },
  },
  {
    id: 'oval', nome: 'Oval',
    pintar(p) {
      const { h } = p.m.cabeca;
      quinas(p, 0, h - 1);
      anel(p, h - 1);
      maxilar(p, 1, 2);
      maxilar(p, 2, 1);
    },
  },
  {
    id: 'fino', nome: 'Fino',
    pintar(p) {
      const { w, h, d } = p.m.cabeca;
      quinas(p, 0, h - 1);
      maxilar(p, 3, 1);
      maxilar(p, 1, 2);
      for (let x = 0; x < w; x++) tirar(p, x, 0, d - 1);
    },
  },
];

// ——— olhos ———

export const OLHOS: OpcaoRosto[] = [
  { id: 'simples', nome: 'Simples', pintar: (p) => [5, 6].forEach((y) => fila(p, 3, 4, y, olho(p))) },
  {
    id: 'altos', nome: 'Grandes',
    pintar(p) {
      for (const y of [4, 5, 6]) fila(p, 3, 4, y, olho(p));
      // o brilho, do mesmo lado nos dois olhos (espelhado, o olhar ficaria vesgo)
      const z = frente(p);
      p.ponto(3, 6, z, BRANCO, Mat.Liso).ponto(espelho(p, 4), 6, z, BRANCO, Mat.Liso);
    },
  },
  {
    id: 'amendoados', nome: 'Amendoados',
    pintar(p) {
      par(p, 2, 5, BRANCO);
      fila(p, 3, 4, 5, olho(p));
      fila(p, 2, 4, 6, CILIO);
    },
  },
  {
    id: 'puxados', nome: 'Puxados',
    pintar(p) {
      fila(p, 2, 4, 5, olho(p));
      fila(p, 2, 4, 6, sombraPele(p), Mat.Pele);
    },
  },
  {
    id: 'sonolentos', nome: 'Pálpebra pesada',
    pintar(p) {
      fila(p, 3, 4, 5, olho(p));
      fila(p, 3, 5, 6, sombraPele(p), Mat.Pele);
    },
  },
];

// ——— sobrancelhas ———

const sobr = (p: Pintura) => p.v.corSobrancelhas;

export const SOBRANCELHAS: OpcaoRosto[] = [
  { id: 'nenhuma', nome: 'Nenhuma', pintar() {} },
  { id: 'finas', nome: 'Finas', pintar: (p) => fila(p, 2, 4, 8, sobr(p), Mat.Cabelo) },
  {
    id: 'grossas', nome: 'Grossas',
    pintar(p) {
      fila(p, 1, 4, 8, sobr(p), Mat.Cabelo);
      fila(p, 2, 4, 9, sobr(p), Mat.Cabelo);
    },
  },
  {
    id: 'arqueadas', nome: 'Arqueadas',
    pintar(p) {
      par(p, 1, 8, sobr(p), Mat.Cabelo);
      fila(p, 2, 3, 9, sobr(p), Mat.Cabelo);
      par(p, 4, 8, sobr(p), Mat.Cabelo);
    },
  },
  { id: 'unidas', nome: 'Unidas', pintar: (p) => fila(p, 2, Math.floor(p.m.cabeca.w / 2) - 1, 8, sobr(p), Mat.Cabelo) },
];

// ——— nariz (sai um voxel do rosto) ———

const pontaNariz = (p: Pintura) => misturar(p.v.corPele, sombraPele(p), 0.45);

export const NARIZES: OpcaoRosto[] = [
  {
    id: 'reto', nome: 'Reto',
    pintar(p) {
      fila(p, 5, 5, 5, p.v.corPele, Mat.Pele, 1);
      fila(p, 5, 5, 4, pontaNariz(p), Mat.Pele, 1);
    },
  },
  { id: 'pequeno', nome: 'Pequeno', pintar: (p) => fila(p, 5, 5, 4, pontaNariz(p), Mat.Pele, 1) },
  {
    id: 'largo', nome: 'Largo',
    pintar(p) {
      fila(p, 5, 5, 5, p.v.corPele, Mat.Pele, 1);
      fila(p, 4, 5, 4, pontaNariz(p), Mat.Pele, 1);
    },
  },
  {
    id: 'comprido', nome: 'Comprido',
    pintar(p) {
      for (const y of [5, 6]) fila(p, 5, 5, y, p.v.corPele, Mat.Pele, 1);
      fila(p, 5, 5, 4, pontaNariz(p), Mat.Pele, 1);
      fila(p, 5, 5, 4, pontaNariz(p), Mat.Pele, 2);
    },
  },
];

// ——— boca ———

export const BOCAS: OpcaoRosto[] = [
  { id: 'neutra', nome: 'Neutra', pintar: (p) => fila(p, 4, 5, 2, misturar(p.v.corPele, labios(p), 0.6)) },
  {
    id: 'labios', nome: 'Lábios cheios',
    pintar(p) {
      fila(p, 4, 5, 2, labios(p));
      fila(p, 5, 5, 1, labios(p));
    },
  },
  {
    id: 'sorriso', nome: 'Sorriso',
    pintar(p) {
      const c = sombra(labios(p), 0.2);
      fila(p, 4, 5, 2, c);
      par(p, 3, 3, c);
    },
  },
  { id: 'fina', nome: 'Fina', pintar: (p) => fila(p, 4, 5, 2, sombraPele(p)) },
];

// ——— orelhas (saem dos lados da cabeça) ———

function orelha(p: Pintura, y0: number, y1: number, z0: number, z1: number, dentro?: [number, number]) {
  const { w } = p.m.cabeca;
  const cor = p.v.corPele;
  for (let y = y0; y <= y1; y++)
    for (let z = z0; z <= z1; z++) {
      const c = dentro && y >= dentro[0] && y <= dentro[1] && z === z1 - 1 ? sombraPele(p) : cor;
      p.ponto(-1, y, z, c, Mat.Pele).ponto(w, y, z, c, Mat.Pele);
    }
}

export const ORELHAS: OpcaoRosto[] = [
  { id: 'escondidas', nome: 'Escondidas', pintar() {} },
  { id: 'pequenas', nome: 'Pequenas', pintar: (p) => orelha(p, 5, 6, 5, 6) },
  { id: 'grandes', nome: 'Grandes', pintar: (p) => orelha(p, 4, 7, 4, 6, [5, 6]) },
];

// ——— pelos do rosto ———

/** A barba de um certo volume. Não cobre a boca (fileiras 1 e 2 no meio) nem o que não é pele. */
function barba(p: Pintura, cor: number, mat: Mat, o: { costeleta: number; cheia?: boolean; contorno?: boolean }) {
  const { w, d } = p.m.cabeca;
  const meio = (x: number) => x >= 4 && x <= w - 5;
  const naBoca = (x: number, y: number, z: number) => z === d - 1 && y >= 1 && y <= 2 && meio(x);
  p.cobrir(cor, mat, (x, y, z) => {
    if (z < d / 2 || naBoca(x, y, z)) return false;
    if (y <= 1) return true; // o queixo e a mandíbula
    const lado = x <= 1 || x >= w - 2;
    if (lado) return y <= o.costeleta; // as costeletas
    return y === 2 && !o.contorno && !meio(x); // os cantos da boca
  });
  if (!o.cheia) return;
  // o volume: uma camada à frente do queixo e uma fileira abaixo dele
  const z = d;
  for (let x = 2; x < w - 2; x++) for (const y of [0, 1]) if (!(y === 1 && meio(x))) p.ponto(x, y, z, cor, mat);
  for (let x = 3; x < w - 3; x++) for (let zz = d - 5; zz <= d; zz++) p.ponto(x, -1, zz, cor, mat);
}

/** A barba cheia e o comprimento que desce do queixo pelo peito, afinando (`ondas`: as pontas irregulares). */
function barbaLonga(p: Pintura, comp: number, ondas = false) {
  barba(p, p.v.corPelos, Mat.Cabelo, { costeleta: 7, cheia: true });
  const { w, d } = p.m.cabeca;
  const escura = sombra(p.v.corPelos, 0.18);
  for (let k = 2; k <= comp; k++) {
    const recuo = 2 + Math.floor((k * 3) / comp);
    for (let x = recuo; x < w - recuo; x++) {
      if (ondas && k > comp - 3 && (x * 7 + k * 3) % 5 === 0) continue;
      const cor = (x + k) % 4 === 0 ? escura : p.v.corPelos;
      p.ponto(x, -k, d, cor, Mat.Cabelo).ponto(x, -k, d - 1, cor, Mat.Cabelo);
    }
  }
}

const porFazer = (p: Pintura) => misturar(p.v.corPelos, p.v.corPele, 0.5);

export const BARBAS: OpcaoRosto[] = [
  { id: 'nenhuma', nome: 'Nenhuma', pintar() {} },
  {
    id: 'caminho', nome: 'Cresce com o caminho',
    pintar(p) {
      // nada no jovem, por fazer no adulto e cheia no idoso (o padrão antigo dos homens)
      if (p.v.idade === 'idoso') barba(p, p.v.corPelos, Mat.Cabelo, { costeleta: 6, cheia: true });
      else if (p.v.idade === 'adulto') barba(p, porFazer(p), Mat.Pele, { costeleta: 5 });
    },
  },
  { id: 'por_fazer', nome: 'Por fazer', pintar: (p) => barba(p, porFazer(p), Mat.Pele, { costeleta: 5 }) },
  { id: 'curta', nome: 'Curta', pintar: (p) => barba(p, p.v.corPelos, Mat.Cabelo, { costeleta: 6 }) },
  { id: 'cheia', nome: 'Cheia', pintar: (p) => barba(p, p.v.corPelos, Mat.Cabelo, { costeleta: 7, cheia: true }) },
  { id: 'longa', nome: 'Longa', pintar: (p) => barbaLonga(p, 6) },
  { id: 'ermitao', nome: 'De ermitão', pintar: (p) => barbaLonga(p, 10, true) },
  {
    id: 'contorno', nome: 'Contorno',
    pintar: (p) => barba(p, p.v.corPelos, Mat.Cabelo, { costeleta: 6, contorno: true }),
  },
  {
    id: 'cavanhaque', nome: 'Cavanhaque',
    pintar(p) {
      const c = p.v.corPelos;
      fila(p, 4, 5, 0, c, Mat.Cabelo);
      par(p, 4, 1, c, Mat.Cabelo);
      fila(p, 5, 5, 0, c, Mat.Cabelo, 1);
      fila(p, 5, 5, -1, c, Mat.Cabelo);
    },
  },
];

export const BIGODES: OpcaoRosto[] = [
  { id: 'nenhum', nome: 'Nenhum', pintar() {} },
  { id: 'fino', nome: 'Fino', pintar: (p) => fila(p, 4, 5, 3, p.v.corPelos, Mat.Cabelo) },
  {
    id: 'cheio', nome: 'Cheio',
    pintar(p) {
      fila(p, 3, 5, 3, p.v.corPelos, Mat.Cabelo);
      fila(p, 4, 5, 3, p.v.corPelos, Mat.Cabelo, 1);
    },
  },
  {
    id: 'ferradura', nome: 'Ferradura',
    pintar(p) {
      fila(p, 3, 5, 3, p.v.corPelos, Mat.Cabelo);
      for (const y of [0, 1, 2]) par(p, 3, y, p.v.corPelos, Mat.Cabelo);
    },
  },
];

/** As rugas que a idade traz, por cima de qualquer rosto. */
export function envelhecer(p: Pintura) {
  if (p.v.idade !== 'idoso') return;
  const s = sombraPele(p);
  for (const y of [5, 6]) par(p, 1, y, s, Mat.Pele); // os pés de galinha
  par(p, 3, 4, misturar(p.v.corPele, s, 0.6), Mat.Pele); // o sulco do nariz à boca
  fila(p, 3, 4, 10, s, Mat.Pele); // a testa (quando o cabelo deixa ver)
}
