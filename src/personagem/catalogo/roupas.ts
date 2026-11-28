import { sombra } from '../cor';
import type { Pintura } from '../Pintura';
import { Mat } from '../Pintura';
import { FIXAS } from './cores';
import type { DefPeca } from './tipos';

const COURO = 0xa4805a;

/** Manga da roupa: o braço todo, menos a mão. */
const manga = (p: Pintura, cor: number, punho?: number) => {
  if (!p.ehBraco) return;
  p.cobrir(cor, Mat.Tecido, (_x, y) => y >= p.m.braco.mao);
  if (punho !== undefined) p.cobrir(punho, Mat.Metal, (_x, y) => y >= p.m.braco.mao && y < p.m.braco.mao + 2);
};

/** O corpo da túnica, com a barra curta abaixo do quadril (na escala antiga: 8 × 9 × 5 e a barra até y = −2). */
const tunica = (p: Pintura, cor: number) => {
  p.cobrir(cor);
  p.grosso.caixa(0, -2, 0, 8, 2, 5, cor);
};

export const ROUPAS: DefPeca[] = [
  // ——— tronco ———
  {
    id: 'tunica_galao', nome: 'Túnica com galão', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo',
    cores: [{ nome: 'Túnica', padrao: COURO }, { nome: 'Galão', padrao: FIXAS.galao }],
    pintar(p, [r, galao]) {
      manga(p, r, galao);
      if (p.parte !== 'tronco') return;
      tunica(p, r);
      p.grosso.caixa(0, -2, 0, 8, 1, 5, galao, Mat.Metal);
      p.grosso.caixa(2, 8, 4, 4, 1, 1, galao, Mat.Metal);
      p.grosso.caixa(0, 2, 0, 8, 1, 5, FIXAS.corda);
    },
  },
  {
    id: 'tunica_simples', nome: 'Túnica simples', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo',
    cores: [{ nome: 'Túnica', padrao: COURO }, { nome: 'Cinto de corda', padrao: FIXAS.corda }],
    pintar(p, [r, corda]) {
      manga(p, r);
      if (p.parte !== 'tronco') return;
      tunica(p, r);
      p.grosso.caixa(0, 2, 0, 8, 1, 5, corda);
    },
  },
  {
    id: 'veste_capuz', nome: 'Veste com capuz', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo',
    cores: [{ nome: 'Veste', padrao: COURO }, { nome: 'Cordão', padrao: FIXAS.cordaBranca }],
    pintar(p, [r, cordao]) {
      manga(p, r);
      if (p.parte !== 'tronco') return;
      tunica(p, r);
      p.grosso.caixa(1, 7, -2, 6, 3, 2, sombra(r)); // capuz caído nas costas
      p.grosso.caixa(0, 2, 0, 8, 1, 5, cordao);
      p.grosso.caixa(5, -1, 5, 1, 3, 1, cordao); // ponta do cordão franciscano
    },
  },
  {
    id: 'tunica_estola', nome: 'Túnica com estola', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo',
    cores: [{ nome: 'Túnica', padrao: COURO }, { nome: 'Estola', padrao: FIXAS.estola }],
    pintar(p, [r, estola]) {
      manga(p, r);
      if (p.parte !== 'tronco') return;
      tunica(p, r);
      for (const x of [2, 5]) p.grosso.caixa(x, -1, 5, 1, 9, 1, estola);
      p.grosso.caixa(2, 8, 0, 4, 1, 5, estola);
    },
  },

  // ——— por cima ———
  {
    id: 'capa_santiago', nome: 'Capa de Santiago', categoria: 'Por cima', encaixe: 'porCima', epoca: 'antigo',
    cores: [{ nome: 'Capa', padrao: sombra(COURO) }, { nome: 'Vieira', padrao: FIXAS.vieira }],
    pintar(p, [capa, vieira]) {
      manga(p, capa);
      if (p.parte !== 'tronco') return;
      p.grosso.caixa(-1, 6, -1, 10, 3, 7, capa);
      p.grosso.caixa(3, 6, 6, 2, 2, 1, vieira, Mat.Liso);
    },
  },

  // ——— pernas ———
  {
    id: 'calca_linho', nome: 'Calça de linho', categoria: 'Pernas', encaixe: 'pernas', epoca: 'antigo',
    cores: [{ nome: 'Calça', padrao: FIXAS.calca }],
    pintar(p, [calca]) {
      if (p.ehCoxa) p.cobrir(calca);
      if (p.ehCanela) p.cobrir(calca, Mat.Tecido, (_x, y) => y >= p.m.perna.pe);
    },
  },
  {
    id: 'saia_longa', nome: 'Saia longa', categoria: 'Pernas', encaixe: 'pernas', epoca: 'antigo', sugerido: 'f',
    cores: [{ nome: 'Saia', padrao: COURO }, { nome: 'Barra', padrao: sombra(COURO) }, { nome: 'Meia', padrao: FIXAS.meia }],
    pintar(p, [saia, barra, meia]) {
      if (p.ehCoxa) p.cobrir(meia);
      if (p.ehCanela) p.cobrir(meia, Mat.Tecido, (_x, y) => y >= p.m.perna.pe);
      if (p.parte !== 'tronco') return;
      p.grosso.caixa(0, -4, 0, 8, 4, 5, saia);
      p.grosso.caixa(-1, -4, -1, 10, 1, 7, barra);
    },
  },

  // ——— pés ———
  {
    id: 'sandalia', nome: 'Sandália de couro', categoria: 'Pés', encaixe: 'pes', epoca: 'antigo',
    cores: [{ nome: 'Couro', padrao: FIXAS.sandalia }],
    pintar(p, [couro]) {
      if (p.ehCanela) p.cobrir(couro, Mat.Couro, (_x, y) => y < p.m.perna.pe);
    },
  },
];
