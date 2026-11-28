import { misturar, sombra } from '../cor';
import { Mat } from '../Pintura';
import { FIXAS } from './cores';
import {
  abaixoDoQuadril, alturaNaPerna, barraDoCasaco, botoes, calca, calcado, camada, capuzNasCostas, casaco, cinto, colarinho,
  corpete, decote, fileira, frente, ladoDeFora, manga, meioX, naFrente, pernaSobSaia, punho, recolorir, saia, tras, xadrez,
} from './molde';
import type { DefPeca } from './tipos';

const COURO = 0xa4805a;
const BRANCO = 0xeeeae0;
const PRETO = 0x1c1c22;
const JEANS = 0x3c5a86;

export const ROUPAS: DefPeca[] = [
  // ——— tronco: antigas ———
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
      capuzNasCostas(p, sombra(r));
      // a ponta do cordão franciscano, pendendo na frente
      const x = Math.floor(meioX(p)) + 2;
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
  {
    id: 'camisa_linho', nome: 'Camisa de linho', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo',
    cores: [{ nome: 'Camisa', padrao: 0xe8dcc0 }, { nome: 'Cordão', padrao: 0x8a6a44 }],
    pintar(p, [r, cordao]) {
      manga(p, r);
      punho(p, sombra(r, 0.12), 'longa', 2);
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      decote(p, 4, 0.5);
      // o cordão trançado que fecha o decote
      const c = meioX(p), topo = p.m.tronco.corpo;
      for (let y = topo - 4; y < topo; y += 2)
        for (const x of [Math.floor(c) - 1, Math.ceil(c)]) {
          const z = frente(p, x, y);
          if (z !== null) p.ponto(x, y, z, cordao);
        }
    },
  },
  {
    id: 'gibao', nome: 'Gibão', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo', sugerido: 'm',
    cores: [{ nome: 'Gibão', padrao: 0x6a2a2a }, { nome: 'Botões', padrao: FIXAS.galao }],
    pintar(p, [r, bt]) {
      manga(p, r);
      punho(p, sombra(r), 'longa', 2);
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      saia(p, sombra(r, 0.15), 2, { folga: 1 });
      cinto(p, 0x3a2a1a, 0, 1, Mat.Couro);
      colarinho(p, r, Mat.Tecido, false);
      botoes(p, bt, 1, p.m.tronco.corpo, 2, Mat.Metal);
    },
  },
  {
    id: 'vestido_longo', nome: 'Vestido longo', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo', sugerido: 'f', ocupa: ['pernas'],
    cores: [{ nome: 'Vestido', padrao: 0x5a6a8a }, { nome: 'Faixa', padrao: 0xd8c79a }],
    pintar(p, [r, faixa]) {
      const ate = abaixoDoQuadril(p, 0.92);
      manga(p, r);
      pernaSobSaia(p, r, ate);
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      decote(p, 2, 1.5);
      saia(p, r, ate, { roda: 2, barra: sombra(r), alturaBarra: 1 });
      cinto(p, faixa, p.m.tronco.cintura, 2);
    },
  },
  {
    id: 'vestido_campones', nome: 'Vestido camponês', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo', sugerido: 'f', ocupa: ['pernas'],
    cores: [{ nome: 'Corpete e saia', padrao: 0x7a3a2a }, { nome: 'Blusa', padrao: BRANCO }, { nome: 'Avental', padrao: 0xe0d4b0 }],
    pintar(p, [r, blusa, avental]) {
      const ate = abaixoDoQuadril(p, 0.75);
      manga(p, blusa, 'tres4');
      pernaSobSaia(p, r, ate);
      if (p.parte !== 'tronco') return;
      const { corpo, peito } = p.m.tronco;
      corpete(p, blusa, peito + 2, corpo);
      corpete(p, r, 0, peito + 2);
      decote(p, 2, 1.5);
      saia(p, r, ate, { roda: 2 });
      // o laço do corpete e o avental
      botoes(p, blusa, 2, peito + 2, 2, Mat.Tecido);
      const f0 = fileira(p, 0), c = meioX(p);
      for (let k = 0; k <= Math.round(ate * 0.85); k++) {
        const e = Math.floor((2 * k) / ate);
        const z = (k === 0 ? f0.z1 : f0.z1 + e) + 1;
        for (let x = Math.round(c - 4); x < Math.round(c + 4); x++) p.ponto(x, -k, z, avental);
      }
    },
  },
  {
    id: 'batina', nome: 'Batina do padre', categoria: 'Tronco', encaixe: 'tronco', epoca: 'atemporal', ocupa: ['pernas'],
    cores: [{ nome: 'Batina', padrao: PRETO }, { nome: 'Botões', padrao: 0x34343c }, { nome: 'Faixa', padrao: PRETO }],
    pintar(p, [r, bt, faixa]) {
      const ate = abaixoDoQuadril(p, 0.95);
      manga(p, r);
      pernaSobSaia(p, r, ate);
      if (p.parte !== 'tronco') return;
      const { corpo, cintura } = p.m.tronco;
      corpete(p, r);
      saia(p, r, ate, { roda: 1 });
      // o colarinho clerical: a gola preta fechada com a lingueta branca na frente
      colarinho(p, r, Mat.Tecido, false);
      const c = meioX(p), f = fileira(p, corpo);
      for (let x = Math.floor(c) - 1; x <= Math.ceil(c); x++) p.ponto(x, corpo, f.z1 + 1, BRANCO, Mat.Liso);
      // a fileira de botões até a barra
      botoes(p, bt, 1, corpo, 2);
      const x = Math.floor(c), zb = fileira(p, 0).z1;
      for (let k = 1; k < ate - 1; k += 2) p.ponto(x, -k, zb + Math.floor(k / ate) + 1, bt, Mat.Liso);
      // a faixa na cintura, com as pontas caindo do lado esquerdo (quando tem cor própria)
      if (faixa !== r) {
        cinto(p, faixa, cintura, 2);
        const fx = fileira(p, cintura).x0 - 1;
        for (let y = cintura - 8; y < cintura + 1; y++) p.ponto(fx, y, Math.floor(p.m.tronco.d / 2), faixa).ponto(fx, y, Math.floor(p.m.tronco.d / 2) + 1, faixa);
      }
    },
  },

  // ——— tronco: modernas ———
  {
    id: 'camiseta', nome: 'Camiseta', categoria: 'Tronco', encaixe: 'tronco', epoca: 'moderno',
    cores: [{ nome: 'Camiseta', padrao: 0xd8d4c8 }, { nome: 'Estampa', padrao: 0xb8333a }],
    pintar(p, [r, est]) {
      manga(p, r, 'curta');
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      if (est !== r) naFrente(p, est, p.m.tronco.peito - 1, 4, 5);
    },
  },
  {
    id: 'manga_longa', nome: 'Manga longa', categoria: 'Tronco', encaixe: 'tronco', epoca: 'moderno',
    cores: [{ nome: 'Camiseta', padrao: 0x4a5a6a }, { nome: 'Punhos', padrao: 0x3a4a5a }],
    pintar(p, [r, pu]) {
      manga(p, r);
      punho(p, pu, 'longa', 2);
      if (p.parte !== 'tronco') return;
      corpete(p, r);
    },
  },
  {
    id: 'regata', nome: 'Regata', categoria: 'Tronco', encaixe: 'tronco', epoca: 'moderno',
    cores: [{ nome: 'Regata', padrao: 0xe8e4da }],
    pintar(p, [r]) {
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      // as cavas: os ombros ficam de fora
      const { corpo } = p.m.tronco;
      for (let y = corpo - 4; y < corpo; y++) {
        const f = fileira(p, y);
        recolorir(p, p.v.corPele, (x, yy) => yy === y && (x <= f.x0 + 1 || x >= f.x1 - 1), Mat.Pele);
      }
      decote(p, 3, 1);
    },
  },
  {
    id: 'camisa_xadrez', nome: 'Camisa xadrez', categoria: 'Tronco', encaixe: 'tronco', epoca: 'moderno',
    cores: [{ nome: 'Fundo', padrao: 0xa83a32 }, { nome: 'Listras', padrao: 0x2a2a30 }, { nome: 'Botões', padrao: BRANCO }],
    pintar(p, [a, b, bt]) {
      const x = xadrez(a, b);
      manga(p, x, 'tres4');
      punho(p, a, 'tres4', 2);
      if (p.parte !== 'tronco') return;
      corpete(p, x);
      colarinho(p, a);
      botoes(p, bt, 1, p.m.tronco.corpo - 1);
    },
  },
  {
    id: 'polo', nome: 'Polo', categoria: 'Tronco', encaixe: 'tronco', epoca: 'moderno',
    cores: [{ nome: 'Polo', padrao: 0x2e5a3e }, { nome: 'Gola', padrao: BRANCO }],
    pintar(p, [r, gola]) {
      manga(p, r, 'curta');
      punho(p, gola, 'curta', 1);
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      colarinho(p, gola);
      botoes(p, gola, p.m.tronco.corpo - 4, p.m.tronco.corpo, 2);
    },
  },
  {
    id: 'moletom', nome: 'Moletom com capuz', categoria: 'Tronco', encaixe: 'tronco', epoca: 'moderno',
    cores: [{ nome: 'Moletom', padrao: 0x6a6a72 }, { nome: 'Cordões', padrao: BRANCO }],
    pintar(p, [r, cordao]) {
      manga(p, r);
      punho(p, sombra(r, 0.15), 'longa', 2);
      if (p.parte !== 'tronco') return;
      const { corpo, cintura } = p.m.tronco;
      corpete(p, r);
      cinto(p, sombra(r, 0.15), 0, 2);
      capuzNasCostas(p, sombra(r, 0.08));
      // o bolso canguru e os cordões do capuz
      naFrente(p, sombra(r, 0.08), Math.max(1, cintura - 2), 4, 8, 1);
      const c = meioX(p);
      for (const x of [Math.floor(c) - 2, Math.ceil(c) + 1])
        for (let y = corpo - 5; y < corpo; y++) {
          const z = frente(p, x, y);
          if (z !== null) p.ponto(x, y, z + 1, cordao);
        }
    },
  },
  {
    id: 'cardiga', nome: 'Cardigã', categoria: 'Tronco', encaixe: 'tronco', epoca: 'moderno',
    cores: [{ nome: 'Cardigã', padrao: 0xb89a6a }, { nome: 'Blusa', padrao: BRANCO }, { nome: 'Botões', padrao: 0x5a3a22 }],
    pintar(p, [r, blusa, bt]) {
      manga(p, r);
      punho(p, sombra(r, 0.12), 'longa', 2);
      if (p.parte !== 'tronco') return;
      corpete(p, r);
      cinto(p, sombra(r, 0.12), 0, 2);
      // o V aberto mostra a blusa
      const { corpo } = p.m.tronco, c = meioX(p);
      for (let y = corpo - 7; y < corpo; y++) {
        const k = 0.5 + (y - (corpo - 7)) / 3;
        recolorir(p, blusa, (x, yy, z) => yy === y && Math.abs(x + 0.5 - c) < k && z === frente(p, x, y));
      }
      botoes(p, bt, 2, corpo - 7, 2);
    },
  },

  // ——— por cima: antigas ———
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
  {
    id: 'manto', nome: 'Manto', categoria: 'Por cima', encaixe: 'porCima', epoca: 'antigo',
    cores: [{ nome: 'Manto', padrao: 0x3a4a6a }, { nome: 'Broche', padrao: FIXAS.galao }],
    pintar(p, [r, broche]) {
      if (p.parte !== 'tronco') return;
      const { corpo, d } = p.m.tronco;
      // sobre os ombros e caindo pelas costas até os joelhos
      p.casca(r, Mat.Tecido, (_x, y, z) => y >= corpo - 3 && y < corpo && z <= d / 2 + 2);
      const ate = abaixoDoQuadril(p, 0.55);
      for (let y = -ate; y < corpo - 2; y++) {
        const f = fileira(p, Math.max(0, y));
        const abre = y < 0 ? Math.floor(-y / 4) : 0;
        for (let x = f.x0 - 1 - abre; x <= f.x1 + 1 + abre; x++) p.ponto(x, y, (tras(p, x, Math.max(0, y)) ?? f.z0) - 1, r);
      }
      const c = meioX(p);
      for (const x of [Math.floor(c) - 3, Math.ceil(c) + 2]) {
        const z = frente(p, x, corpo - 2);
        if (z !== null) p.ponto(x, corpo - 2, z + 1, broche, Mat.Metal);
      }
    },
  },
  {
    id: 'poncho', nome: 'Poncho', categoria: 'Por cima', encaixe: 'porCima', epoca: 'antigo',
    cores: [{ nome: 'Poncho', padrao: 0xa8743a }, { nome: 'Listras', padrao: 0x6a2a2a }],
    pintar(p, [r, lista]) {
      const cor = (_x: number, y: number) => ((y + 100) % 6 < 2 ? lista : r);
      if (p.ehBraco) p.casca(cor, Mat.Tecido, (_x, y) => y >= p.m.braco.comp - 4);
      if (p.parte !== 'tronco') return;
      const { cintura } = p.m.tronco;
      p.casca(cor, Mat.Tecido, (_x, y) => y >= cintura - 2);
      p.casca(cor, Mat.Tecido, (_x, y) => y >= cintura - 2 && y < p.m.tronco.corpo, 2);
    },
  },
  {
    id: 'xale', nome: 'Xale', categoria: 'Por cima', encaixe: 'porCima', epoca: 'antigo', sugerido: 'f',
    cores: [{ nome: 'Xale', padrao: 0x8a3a5a }, { nome: 'Franja', padrao: 0xd8c79a }],
    pintar(p, [r, franja]) {
      if (p.ehBraco) p.casca(r, Mat.Tecido, (_x, y) => y >= p.m.braco.comp - 3);
      if (p.parte !== 'tronco') return;
      const { corpo, cintura } = p.m.tronco;
      camada(p, r, corpo - 3, corpo);
      // o triângulo nas costas, com a franja na ponta
      const c = meioX(p);
      for (let y = cintura; y < corpo - 3; y++) {
        const k = (y - cintura) / 1.4 + 1;
        for (let x = Math.floor(c - k); x < Math.ceil(c + k); x++) {
          const z = tras(p, x, y);
          if (z !== null) p.ponto(x, y, z - 1, y === cintura ? franja : r);
        }
      }
    },
  },
  {
    id: 'colete_couro', nome: 'Colete de couro', categoria: 'Por cima', encaixe: 'porCima', epoca: 'antigo',
    cores: [{ nome: 'Colete', padrao: 0x6a4428 }, { nome: 'Fivelas', padrao: 0xb8a070 }],
    pintar(p, [r, fivela]) {
      casaco(p, r, { manga: null, aberto: true, mat: Mat.Couro });
      if (p.parte !== 'tronco') return;
      const c = meioX(p);
      for (let y = 3; y < p.m.tronco.corpo - 3; y += 4)
        for (const x of [Math.floor(c) - 2, Math.ceil(c) + 1]) {
          const z = frente(p, x, y);
          if (z !== null) p.ponto(x, y, z, fivela, Mat.Metal);
        }
    },
  },

  // ——— por cima: modernas ———
  {
    id: 'jaqueta_jeans', nome: 'Jaqueta jeans', categoria: 'Por cima', encaixe: 'porCima', epoca: 'moderno',
    cores: [{ nome: 'Jeans', padrao: 0x5a7aa8 }, { nome: 'Costuras', padrao: 0xc8a050 }],
    pintar(p, [r, cost]) {
      casaco(p, r, { aberto: true });
      punho(p, sombra(r, 0.12), 'longa', 2);
      if (p.parte !== 'tronco') return;
      const { peito } = p.m.tronco;
      colarinho(p, r);
      cinto(p, sombra(r, 0.12), 0, 2);
      barraDoCasaco(p, sombra(r, 0.12), 1, true);
      // os bolsos do peito, com a costura
      for (const dx of [-3.5, 3.5]) {
        naFrente(p, sombra(r, 0.1), peito, 3, 3, 0, dx);
        naFrente(p, cost, peito + 3, 1, 3, 0, dx);
      }
    },
  },
  {
    id: 'corta_vento', nome: 'Corta-vento', categoria: 'Por cima', encaixe: 'porCima', epoca: 'moderno',
    cores: [{ nome: 'Corpo', padrao: 0x2a5a9a }, { nome: 'Peito', padrao: 0xe8e4da }, { nome: 'Zíper', padrao: 0x2a2a30 }],
    pintar(p, [r, peito, ziper]) {
      const faixa = (_x: number, y: number) => (y >= p.m.tronco.peito && y < p.m.tronco.peito + 3 ? peito : r);
      casaco(p, p.ehBraco ? r : faixa);
      if (p.ehBraco) recolorir(p, peito, (_x, y) => y >= p.m.braco.comp - 4 && y < p.m.braco.comp - 2, Mat.Tecido);
      punho(p, sombra(r, 0.2), 'longa', 1);
      if (p.parte !== 'tronco') return;
      colarinho(p, r, Mat.Tecido, false);
      barraDoCasaco(p, sombra(r, 0.2), 2);
      const x = Math.floor(meioX(p));
      for (let y = 0; y < p.m.tronco.corpo; y++) {
        const z = frente(p, x, y);
        if (z !== null) p.ponto(x, y, z, ziper, Mat.Metal);
      }
    },
  },
  {
    id: 'jaqueta_couro', nome: 'Jaqueta de couro', categoria: 'Por cima', encaixe: 'porCima', epoca: 'moderno',
    cores: [{ nome: 'Couro', padrao: 0x2a2228 }, { nome: 'Metais', padrao: 0xb8b8c0 }],
    pintar(p, [r, metal]) {
      casaco(p, r, { aberto: true, mat: Mat.Couro });
      if (p.parte !== 'tronco') return;
      colarinho(p, r, Mat.Couro);
      cinto(p, sombra(r, 0.2), 0, 2, Mat.Couro);
      // as lapelas largas e os rebites
      const { corpo } = p.m.tronco, c = meioX(p);
      for (let y = corpo - 5; y < corpo; y++)
        for (const x of [Math.floor(c) - 2, Math.ceil(c) + 1]) {
          const z = frente(p, x, y);
          if (z !== null) p.ponto(x, y, z + 1, sombra(r, 0.25), Mat.Couro);
        }
      for (const x of [Math.floor(c) - 3, Math.ceil(c) + 2]) {
        const z = frente(p, x, 2);
        if (z !== null) p.ponto(x, 2, z, metal, Mat.Metal);
      }
    },
  },

  // ——— pernas: antigas ———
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
  {
    id: 'saia_rodada', nome: 'Saia rodada', categoria: 'Pernas', encaixe: 'pernas', epoca: 'antigo', sugerido: 'f',
    cores: [{ nome: 'Saia', padrao: 0x9a3a3a }, { nome: 'Barra', padrao: 0xe0c060 }],
    pintar(p, [cor, barra]) {
      const ate = abaixoDoQuadril(p, 0.62);
      pernaSobSaia(p, cor, ate);
      corpete(p, cor, 0, 2);
      saia(p, cor, ate, { roda: 4, barra, alturaBarra: 2 });
    },
  },

  // ——— pernas: modernas ———
  {
    id: 'jeans', nome: 'Calça jeans', categoria: 'Pernas', encaixe: 'pernas', epoca: 'moderno',
    cores: [{ nome: 'Jeans', padrao: JEANS }, { nome: 'Costuras', padrao: 0xc8a050 }],
    pintar(p, [cor, cost]) {
      calca(p, cor);
      if (p.ehPerna) {
        // a costura do lado de fora e a barra dobrada
        const x = ladoDeFora(p);
        recolorir(p, misturar(cor, cost, 0.35), (xx, y, z) => xx === x && z === Math.floor(p.m.perna.d / 2) && alturaNaPerna(p, y) >= p.m.perna.pe);
        if (p.ehCanela) recolorir(p, sombra(cor, 0.15), (_x, y) => y === p.m.perna.pe, Mat.Tecido);
      }
      if (p.parte === 'tronco') cinto(p, 0x3a2a1a, 1, 1, Mat.Couro);
    },
  },
  {
    id: 'bermuda', nome: 'Bermuda', categoria: 'Pernas', encaixe: 'pernas', epoca: 'moderno',
    cores: [{ nome: 'Bermuda', padrao: 0xb8a078 }, { nome: 'Barra', padrao: 0xa08a64 }],
    pintar(p, [cor, barra]) {
      calca(p, cor, 'bermuda');
      if (p.ehCoxa) recolorir(p, barra, (_x, y) => y < 2, Mat.Tecido);
    },
  },
  {
    id: 'calca_moletom', nome: 'Calça de moletom', categoria: 'Pernas', encaixe: 'pernas', epoca: 'moderno',
    cores: [{ nome: 'Moletom', padrao: 0x5a5a62 }, { nome: 'Listra', padrao: BRANCO }],
    pintar(p, [cor, lista]) {
      calca(p, cor);
      if (p.ehCanela) recolorir(p, sombra(cor, 0.2), (_x, y) => y >= p.m.perna.pe && y < p.m.perna.pe + 2, Mat.Tecido);
      if (p.ehPerna && lista !== cor) {
        const x = ladoDeFora(p);
        const z = Math.floor(p.m.perna.d / 2);
        recolorir(p, lista, (xx, y, zz) => xx === x && (zz === z || zz === z - 1) && alturaNaPerna(p, y) >= p.m.perna.pe + 2);
      }
    },
  },
  {
    id: 'cargo', nome: 'Calça cargo', categoria: 'Pernas', encaixe: 'pernas', epoca: 'moderno',
    cores: [{ nome: 'Calça', padrao: 0x6a6a48 }, { nome: 'Bolsos', padrao: 0x5a5a3c }],
    pintar(p, [cor, bolso]) {
      calca(p, cor);
      if (!p.ehCoxa) return;
      // o bolso grande do lado da coxa
      const x = ladoDeFora(p) + p.lado;
      for (let y = 2; y < 6; y++) for (let z = 1; z < p.m.perna.d - 1; z++) p.ponto(x, y, z, bolso);
    },
  },
  {
    id: 'legging', nome: 'Legging', categoria: 'Pernas', encaixe: 'pernas', epoca: 'moderno', sugerido: 'f',
    cores: [{ nome: 'Legging', padrao: 0x24242c }],
    pintar(p, [cor]) {
      calca(p, cor, 'longa', Mat.Liso);
    },
  },
  {
    id: 'saia_midi', nome: 'Saia midi', categoria: 'Pernas', encaixe: 'pernas', epoca: 'moderno', sugerido: 'f',
    cores: [{ nome: 'Saia', padrao: 0x3a5a4a }],
    pintar(p, [cor]) {
      const ate = abaixoDoQuadril(p, 0.6);
      pernaSobSaia(p, cor, ate);
      corpete(p, cor, 0, 2);
      saia(p, cor, ate, { roda: 1 });
    },
  },

  // ——— pés: antigos ———
  {
    id: 'sandalia', nome: 'Sandália de couro', categoria: 'Pés', encaixe: 'pes', epoca: 'antigo',
    cores: [{ nome: 'Couro', padrao: FIXAS.sandalia }],
    pintar(p, [couro]) {
      if (!p.ehCanela) return;
      // a sola e as tiras cruzadas sobre o pé
      calcado(p, (x, y, z) => (y === 0 || (x + z + y) % 3 === 0 ? couro : null), 0);
    },
  },
  {
    id: 'bota_peregrino', nome: 'Bota de peregrino', categoria: 'Pés', encaixe: 'pes', epoca: 'antigo',
    cores: [{ nome: 'Couro', padrao: 0x5a3a22 }, { nome: 'Cadarço', padrao: FIXAS.corda }],
    pintar(p, [couro, cad]) {
      if (!p.ehCanela) return;
      calcado(p, couro, 4, sombra(couro, 0.4));
      const { pe, d } = p.m.perna, c = Math.floor(p.m.perna.w / 2);
      for (let y = pe; y < pe + 4; y += 2) p.ponto(c, y, d, cad).ponto(c - 1, y + 1, d, cad);
    },
  },
  { id: 'descalco', nome: 'Descalço', categoria: 'Pés', encaixe: 'pes', epoca: 'atemporal', cores: [], pintar() {} },

  // ——— pés: modernos ———
  {
    id: 'tenis', nome: 'Tênis casual', categoria: 'Pés', encaixe: 'pes', epoca: 'moderno',
    cores: [{ nome: 'Tênis', padrao: BRANCO }, { nome: 'Detalhe', padrao: 0x2a4a8a }],
    pintar(p, [cor, det]) {
      if (!p.ehCanela) return;
      calcado(p, cor, 0, sombra(cor, 0.12), Mat.Tecido);
      const x = ladoDeFora(p);
      recolorir(p, det, (xx, y, z) => xx === x && y === 1 && z > 1, Mat.Tecido);
    },
  },
  {
    id: 'tenis_corrida', nome: 'Tênis de corrida', categoria: 'Pés', encaixe: 'pes', epoca: 'moderno',
    cores: [{ nome: 'Tênis', padrao: 0xd84a2a }, { nome: 'Sola', padrao: BRANCO }],
    pintar(p, [cor, sola]) {
      if (!p.ehCanela) return;
      calcado(p, cor, 0, sola, Mat.Tecido);
      const x = ladoDeFora(p);
      recolorir(p, sola, (xx, y, z) => xx === x && y === 1 && z % 2 === 0, Mat.Tecido);
    },
  },
  {
    id: 'cano_alto', nome: 'Tênis cano alto', categoria: 'Pés', encaixe: 'pes', epoca: 'moderno',
    cores: [{ nome: 'Lona', padrao: 0x8a2a2a }, { nome: 'Borracha', padrao: BRANCO }],
    pintar(p, [cor, borr]) {
      if (!p.ehCanela) return;
      calcado(p, cor, 3, borr, Mat.Tecido);
      const { d } = p.m.perna;
      recolorir(p, borr, (_x, y, z) => (y === 1 && z >= d) || y === 0, Mat.Liso);
    },
  },
  {
    id: 'coturno', nome: 'Coturno', categoria: 'Pés', encaixe: 'pes', epoca: 'moderno',
    cores: [{ nome: 'Couro', padrao: 0x1e1e22 }, { nome: 'Cadarço', padrao: 0x4a4a50 }],
    pintar(p, [couro, cad]) {
      if (!p.ehCanela) return;
      calcado(p, couro, 6, 0x101012);
      const { pe, d } = p.m.perna, c = Math.floor(p.m.perna.w / 2);
      for (let y = pe; y < pe + 6; y++) p.ponto(c - (y % 2), y, d, cad);
    },
  },
  {
    id: 'sapatilha', nome: 'Sapatilha', categoria: 'Pés', encaixe: 'pes', epoca: 'moderno', sugerido: 'f',
    cores: [{ nome: 'Sapatilha', padrao: 0x2a2a30 }, { nome: 'Laço', padrao: 0xb8333a }],
    pintar(p, [cor, laco]) {
      if (!p.ehCanela) return;
      calcado(p, cor, -1, undefined, Mat.Liso);
      const { d, peFrente } = p.m.perna, c = Math.floor(p.m.perna.w / 2);
      p.ponto(c, 2, d + peFrente - 2, laco).ponto(c - 1, 2, d + peFrente - 2, laco);
    },
  },
  {
    id: 'chinelo', nome: 'Chinelo', categoria: 'Pés', encaixe: 'pes', epoca: 'moderno',
    cores: [{ nome: 'Sola', padrao: 0x2a6a9a }, { nome: 'Tira', padrao: BRANCO }],
    pintar(p, [sola, tira]) {
      if (!p.ehCanela) return;
      const { d, peFrente, w } = p.m.perna;
      p.cobrir(sola, Mat.Liso, (_x, y) => y === 0);
      // a tira em V que sai do meio dos dedos
      const c = Math.floor(w / 2), zf = d + peFrente - 2;
      p.ponto(c, 1, zf, tira, Mat.Liso);
      for (let k = 1; k <= 2; k++) p.ponto(c - k, 1, zf - k, tira, Mat.Liso).ponto(c + k - (w % 2 ? 0 : 1), 1, zf - k, tira, Mat.Liso);
    },
  },
];
