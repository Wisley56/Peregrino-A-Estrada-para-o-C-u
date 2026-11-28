import { sombra } from '../cor';
import { Mat } from '../Pintura';
import { FIXAS } from './cores';
import { abaixoDoQuadril, calca, calcado, cinto, corpete, fileira, frente, manga, meioX, punho, saia, camada, tras } from './molde';
import type { DefPeca } from './tipos';

const COURO = 0xa4805a;

export const ROUPAS: DefPeca[] = [
  // ——— tronco ———
  {
    id: 'tunica_galao', nome: 'Túnica com galão', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo',
    cores: [{ nome: 'Túnica', padrao: COURO }, { nome: 'Galão', padrao: FIXAS.galao }],
    pintar(p, [r, galao]) {
      manga(p, r);
      punho(p, galao, 'longa', 2, Mat.Metal);
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      saia(p, r, 4, { barra: galao, alturaBarra: 2 });
      cinto(p, FIXAS.corda, p.m.tronco.cintura, 2, Mat.Tecido);
      // a gola dourada na frente
      const c = meioX(p), y = p.m.tronco.corpo - 1;
      for (let x = Math.floor(c) - 2; x < Math.ceil(c) + 2; x++) {
        const z = frente(p, x, y);
        if (z !== null) p.ponto(x, y, z, galao, Mat.Metal).ponto(x, y - 1, frente(p, x, y - 1) ?? z, galao, Mat.Metal);
      }
    },
  },
  {
    id: 'tunica_simples', nome: 'Túnica simples', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo',
    cores: [{ nome: 'Túnica', padrao: COURO }, { nome: 'Cinto de corda', padrao: FIXAS.corda }],
    pintar(p, [r, corda]) {
      manga(p, r);
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      saia(p, r, 4);
      cinto(p, corda, p.m.tronco.cintura, 2, Mat.Tecido);
    },
  },
  {
    id: 'veste_capuz', nome: 'Veste com capuz', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo',
    cores: [{ nome: 'Veste', padrao: COURO }, { nome: 'Cordão', padrao: FIXAS.cordaBranca }],
    pintar(p, [r, cordao]) {
      manga(p, r);
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      saia(p, r, 4);
      cinto(p, cordao, p.m.tronco.cintura, 2, Mat.Tecido);
      // o capuz caído nas costas
      const c = meioX(p), topo = p.m.tronco.corpo;
      for (let x = Math.floor(c) - 3; x < Math.ceil(c) + 3; x++)
        for (let y = topo - 5; y < topo + 1; y++) {
          const z = tras(p, x, Math.min(y, topo - 1));
          if (z !== null) p.caixa(x, y, z - 2, 1, 1, 2, sombra(r));
        }
      // a ponta do cordão franciscano, pendendo na frente
      const x = Math.floor(c) + 2;
      const z = frente(p, x, p.m.tronco.cintura) ?? fileira(p, 0).z1;
      p.caixa(x, -3, z + 1, 1, p.m.tronco.cintura + 3, 1, cordao);
    },
  },
  {
    id: 'tunica_estola', nome: 'Túnica com estola', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo',
    cores: [{ nome: 'Túnica', padrao: COURO }, { nome: 'Estola', padrao: FIXAS.estola }],
    pintar(p, [r, estola]) {
      manga(p, r);
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      saia(p, r, 4);
      // as duas faixas da estola descem pelo peito, por cima da túnica, e passam sobre os ombros
      const c = meioX(p), topo = p.m.tronco.corpo;
      for (const x of [Math.floor(c) - 3, Math.ceil(c) + 2])
        for (let y = -3; y < topo; y++) {
          const z = frente(p, x, y);
          if (z !== null) p.ponto(x, y, z + 1, estola);
        }
      for (let x = Math.floor(c) - 3; x <= Math.ceil(c) + 2; x++) {
        const f = fileira(p, topo - 1);
        for (let z = f.z0; z <= f.z1; z++) if (p.g.tem(x, topo - 1, z)) p.ponto(x, topo - 1, z, estola);
      }
    },
  },

  // ——— por cima ———
  {
    id: 'capa_santiago', nome: 'Capa de Santiago', categoria: 'Por cima', encaixe: 'porCima', epoca: 'antigo',
    cores: [{ nome: 'Capa', padrao: sombra(COURO) }, { nome: 'Vieira', padrao: FIXAS.vieira }],
    pintar(p, [capa, vieira]) {
      manga(p, capa);
      if (p.parte !== 'tronco') return;
      const topo = p.m.tronco.corpo;
      // a esclavina: uma camada sobre os ombros e o peito
      camada(p, capa, topo - 6, topo);
      corpete(p, capa, topo - 1, topo);
      const c = meioX(p);
      for (let x = Math.floor(c) - 2; x < Math.ceil(c) + 2; x++)
        for (let y = topo - 5; y < topo - 1; y++) {
          const z = frente(p, x, y);
          if (z !== null) p.ponto(x, y, z + 1, vieira, Mat.Liso);
        }
    },
  },

  // ——— pernas ———
  {
    id: 'calca_linho', nome: 'Calça de linho', categoria: 'Pernas', encaixe: 'pernas', epoca: 'antigo',
    cores: [{ nome: 'Calça', padrao: FIXAS.calca }],
    pintar(p, [cor]) {
      calca(p, cor);
    },
  },
  {
    id: 'saia_longa', nome: 'Saia longa', categoria: 'Pernas', encaixe: 'pernas', epoca: 'antigo', sugerido: 'f',
    cores: [{ nome: 'Saia', padrao: COURO }, { nome: 'Barra', padrao: sombra(COURO) }, { nome: 'Meia', padrao: FIXAS.meia }],
    pintar(p, [cor, barra, meia]) {
      calca(p, meia);
      corpete(p, cor, 0, 2);
      saia(p, cor, abaixoDoQuadril(p, 0.55), { folga: 0, roda: 1, barra, alturaBarra: 2 });
    },
  },

  // ——— pés ———
  {
    id: 'sandalia', nome: 'Sandália de couro', categoria: 'Pés', encaixe: 'pes', epoca: 'antigo',
    cores: [{ nome: 'Couro', padrao: FIXAS.sandalia }],
    pintar(p, [couro]) {
      if (!p.ehCanela) return;
      // a sola e as tiras cruzadas sobre o pé
      calcado(p, (x, y, z) => (y === 0 || (x + z + y) % 3 === 0 ? couro : null), 0);
    },
  },
];
