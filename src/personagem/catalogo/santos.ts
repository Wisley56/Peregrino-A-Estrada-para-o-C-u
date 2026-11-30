/**
 * As peças dos santos de modelo próprio, como na iconografia: o hábito preto dos agostinianos com o cinto de couro,
 * o hábito de Irmã Dulce (branco, o escapulário azul-marinho e a gola redonda), o véu de freira com a touca, o pluvial
 * de bispo, o manto de eremita com o tau (Santo Antão), a cruz peitoral, a medalha, o terço na cintura; e só para os
 * NPCs a mitra, o báculo, o cajado em tau com o sino e o coração em chamas. Os objetos de mão (as pombas, o crucifixo
 * de madeira) também ficam fora da criação (`doJogador`).
 */
import { sombra } from '../cor';
import { Mat, type Pintura } from '../Pintura';
import { corrente, cruz } from './acessorios';
import { abaixoDoQuadril, capuzNasCostas, cinto, colarinho, corpete, fileira, frente, manga, meioX, pernaSobSaia, saia, tras } from './molde';
import { chaoNoBraco, naMao } from './povo';
import type { DefPeca } from './tipos';

const OURO = 0xe2bc4e;
const RUBI = 0xb01828;
const ESMERALDA = 0x1e8a5a;

/** O voxel mais à frente em (x, y), ou o da fileira. */
const frenteDe = (p: Pintura, x: number, y: number) => frente(p, x, y) ?? fileira(p, Math.max(0, y)).z1;

/**
 * Um manto aberto na frente (o pluvial, o manto do eremita): uma camada por fora do tronco, menos a abertura do meio,
 * e abaixo do quadril um cone que se abre até a barra. `abertura(y)` é a meia-largura da abertura em cada fileira.
 * Devolve onde a barra ficou (k de 1 a `ate`) para os galões.
 */
function mantoAberto(p: Pintura, cor: number, ate: number, abertura: (y: number) => number, barra = cor) {
  const { corpo } = p.m.tronco;
  const c = meioX(p);
  const f0 = fileira(p, 0), fc = fileira(p, corpo - 1);
  const meioZ = (f0.z0 + f0.z1) / 2;
  const aberto = (x: number, y: number, z: number) => z > meioZ && Math.abs(x + 0.5 - c) < abertura(y);
  p.casca(cor, Mat.Tecido, (x, y, z) => y >= 0 && y < corpo && !aberto(x, y, z));
  // os ombros, por cima
  for (let x = fc.x0 - 1; x <= fc.x1 + 1; x++)
    for (let z = fc.z0 - 1; z <= fc.z1 + 1; z++) if (!p.g.tem(x, corpo, z) && !aberto(x, corpo, z)) p.ponto(x, corpo, z, cor);
  // abaixo do quadril, abrindo um pouco até a barra
  for (let k = 1; k <= ate; k++) {
    const e = 1 + Math.floor(k / 8);
    for (let x = f0.x0 - e; x <= f0.x1 + e; x++)
      for (let z = f0.z0 - e; z <= f0.z1 + e; z++) {
        const borda = x === f0.x0 - e || x === f0.x1 + e || z === f0.z0 - e || z === f0.z1 + e;
        if (!borda || aberto(x, -k, z) || p.g.tem(x, -k, z)) continue;
        p.ponto(x, -k, z, k === ate ? barra : cor);
      }
  }
}

export const ROUPAS_SANTOS: DefPeca[] = [
  {
    id: 'habito_cinto', nome: 'Hábito com cinto', categoria: 'Tronco', encaixe: 'tronco', epoca: 'antigo', ocupa: ['pernas'],
    cores: [{ nome: 'Hábito', padrao: 0x1e1b20 }, { nome: 'Cinto', padrao: 0x3a2a1c }],
    pintar(p, [r, couro]) {
      // o hábito dos agostinianos: preto, até os pés, de mangas largas, o capuz nas costas e o cinto de couro
      const ate = abaixoDoQuadril(p, 0.94);
      manga(p, r);
      if (p.ehBraco) p.casca(r, Mat.Tecido, (_x, y) => y >= p.m.braco.mao && y < p.m.braco.mao + 3);
      pernaSobSaia(p, r, ate);
      if (p.parte !== 'tronco') return;
      const { cintura } = p.m.tronco;
      corpete(p, r);
      saia(p, r, ate, { roda: 1 });
      colarinho(p, sombra(r, -0.15), Mat.Tecido, false);
      capuzNasCostas(p, sombra(r, -0.12));
      cinto(p, couro, cintura, 2);
      const x = Math.floor(meioX(p));
      for (const dx of [-1, 0]) p.ponto(x + dx, cintura, frenteDe(p, x + dx, cintura), 0xb8a060, Mat.Metal).ponto(x + dx, cintura + 1, frenteDe(p, x + dx, cintura + 1), 0xb8a060, Mat.Metal);
    },
  },
  {
    id: 'habito_dulce', nome: 'Hábito com escapulário', categoria: 'Tronco', encaixe: 'tronco', epoca: 'moderno', ocupa: ['pernas'], sugerido: 'f',
    cores: [{ nome: 'Hábito', padrao: 0xeceae6 }, { nome: 'Escapulário', padrao: 0x1c2a4c }, { nome: 'Gola', padrao: 0xfafaf8 }],
    pintar(p, [r, esc, gola]) {
      // a túnica branca até os pés, o escapulário na frente e nas costas, e a gola larga e redonda sobre os ombros
      const ate = abaixoDoQuadril(p, 0.9);
      manga(p, r);
      pernaSobSaia(p, r, ate);
      if (p.ehBraco) {
        // a gola cobre o alto do braço
        const { comp } = p.m.braco;
        p.casca(gola, Mat.Tecido, (_x, y) => y >= comp - 2);
        return;
      }
      if (p.parte !== 'tronco') return;
      const { corpo } = p.m.tronco;
      corpete(p, r);
      saia(p, r, ate, { roda: 2 });
      const c = meioX(p);
      for (let y = -ate + 1; y < corpo; y++)
        for (let x = Math.floor(c) - 3; x < Math.ceil(c) + 3; x++) {
          const zf = frente(p, x, y), zt = tras(p, x, y);
          const borda = x === Math.floor(c) - 3 || x === Math.ceil(c) + 2;
          const cor = borda ? sombra(esc, 0.2) : esc;
          if (zf !== null) p.ponto(x, y, zf, cor);
          if (zt !== null) p.ponto(x, y, zt, cor);
        }
      // a gola: em volta dos ombros e caindo em meia-lua no peito e nas costas
      p.casca(gola, Mat.Tecido, (_x, y) => y >= corpo - 2 && y < corpo);
      const fc = fileira(p, corpo - 1);
      for (let x = fc.x0 - 1; x <= fc.x1 + 1; x++) for (let z = fc.z0 - 1; z <= fc.z1 + 1; z++) if (!p.g.tem(x, corpo, z)) p.ponto(x, corpo, z, gola);
      for (const [dy, meia] of [[3, 4.5], [4, 2.5]] as const)
        for (let x = Math.floor(c - meia); x < Math.ceil(c + meia); x++) {
          const y = corpo - dy;
          p.ponto(x, y, frenteDe(p, x, y) + 1, gola);
          const zt = tras(p, x, y);
          if (zt !== null && dy === 3) p.ponto(x, y, zt - 1, gola);
        }
    },
  },
  {
    id: 'pluvial', nome: 'Pluvial de bispo', categoria: 'Por cima', encaixe: 'porCima', epoca: 'antigo',
    cores: [{ nome: 'Brocado', padrao: 0xc9a23a }, { nome: 'Galão', padrao: 0x8e1b2a }],
    pintar(p, [ouro, galao]) {
      const bordado = sombra(ouro, -0.25);
      // o brocado: um desenho miúdo em losango, um pouco mais claro
      const brocado = (x: number, y: number, z: number) => ((x + y + z + 300) % 4 === 0 ? bordado : ouro);
      if (p.ehBraco) {
        const y0 = Math.round(p.m.braco.comp * 0.4);
        p.casca(brocado, Mat.Tecido, (_x, y) => y >= y0);
        return;
      }
      if (p.parte !== 'tronco') return;
      const { corpo } = p.m.tronco;
      const c = meioX(p);
      const ate = abaixoDoQuadril(p, 0.82);
      const meia = (y: number) => (y > corpo - 3 ? 2 : 2.5);
      mantoAberto(p, ouro, ate, meia, galao);
      brocar(p, (x, y, z) => (p.g.ehCorpo(x, y, z) || p.g.corEm(x, y, z) !== ouro ? null : brocado(x, y, z)));
      // os galões vermelhos com o bordado de ouro, ao longo da abertura
      for (let y = -ate; y <= corpo; y++)
        for (const lado of [-1, 1]) {
          const x = lado < 0 ? Math.floor(c - meia(y) - 0.5) : Math.ceil(c + meia(y) - 0.5);
          for (const dx of [0, -lado]) {
            const z = frente(p, x + dx, y);
            if (z !== null && !p.g.ehCorpo(x + dx, y, z)) p.ponto(x + dx, y, z, (y + x) % 3 === 0 ? bordado : galao);
          }
        }
      // o capuz de enfeite nas costas: um escudo vermelho com a borda de ouro
      for (let y = corpo - 9; y < corpo - 1; y++)
        for (let x = Math.floor(c) - 4; x < Math.ceil(c) + 4; x++) {
          const z = tras(p, x, y);
          if (z === null) continue;
          const borda = y === corpo - 2 || x === Math.floor(c) - 4 || x === Math.ceil(c) + 3 || (y === corpo - 9 && Math.abs(x + 0.5 - c) < 2);
          if (y === corpo - 9 && !borda) continue;
          p.ponto(x, y, z - 1, borda ? bordado : galao);
        }
      // o fecho sobre o peito, com a pedra
      for (let x = Math.floor(c) - 2; x < Math.ceil(c) + 2; x++)
        for (const y of [corpo - 3, corpo - 2]) p.ponto(x, y, frenteDe(p, x, y) + 1, OURO, Mat.Metal);
      p.ponto(Math.floor(c) - 1, corpo - 3, frenteDe(p, Math.floor(c) - 1, corpo - 3) + 1, RUBI, Mat.Liso);
      p.ponto(Math.floor(c), corpo - 3, frenteDe(p, Math.floor(c), corpo - 3) + 1, RUBI, Mat.Liso);
    },
  },
  {
    id: 'manto_eremita', nome: 'Manto de eremita', categoria: 'Por cima', encaixe: 'porCima', epoca: 'antigo',
    cores: [{ nome: 'Manto', padrao: 0x2b211c }, { nome: 'Tau', padrao: 0xe8eef6 }],
    pintar(p, [cor, tau]) {
      // a capa escura de Santo Antão, aberta na frente, com o capuz caído e o tau claro no lado esquerdo do peito
      if (p.ehBraco) {
        const y0 = p.m.braco.mao + 1;
        p.casca(cor, Mat.Tecido, (_x, y) => y >= y0);
        p.cobrir(cor, Mat.Tecido, (_x, y) => y >= y0);
        return;
      }
      if (p.parte !== 'tronco') return;
      const { corpo, peito } = p.m.tronco;
      const c = meioX(p);
      mantoAberto(p, cor, abaixoDoQuadril(p, 0.9), (y) => (y > corpo - 5 ? 1.5 : 2.5));
      capuzNasCostas(p, sombra(cor, 0.12));
      // o tau: o esquerdo dele é o −x
      const xt = Math.floor(c) - 6, yt = peito + 3;
      for (let x = xt - 1; x <= xt + 2; x++) p.ponto(x, yt, frenteDe(p, x, yt), tau, Mat.Liso);
      for (let y = yt - 4; y < yt; y++) for (const x of [xt, xt + 1]) p.ponto(x, y, frenteDe(p, x, y), tau, Mat.Liso);
    },
  },
];

/** Troca a cor de cada voxel onde `cor` não devolve null (o brocado sobre o que já é manto). */
function brocar(p: Pintura, cor: (x: number, y: number, z: number) => number | null) {
  p.g.cada((x, y, z, _c, mat) => {
    const c = cor(x, y, z);
    if (c !== null) p.ponto(x, y, z, c, mat);
  });
}

export const ACESSORIOS_SANTOS: DefPeca[] = [
  {
    id: 'veu_freira', nome: 'Véu de freira', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'moderno', sugerido: 'f',
    cores: [{ nome: 'Véu', padrao: 0x1c2a4c }, { nome: 'Touca', padrao: 0xfafaf8 }],
    cortaCabelo: 12,
    pintar(p, [veu, touca]) {
      if (p.parte !== 'cabeca') return;
      const { w, h, d } = p.m.cabeca;
      // a touca: a faixa da testa, os lados do rosto e a volta sob o queixo
      for (let x = 0; x < w; x++) for (const y of [h - 2, h - 1]) p.ponto(x, y, d, touca);
      for (let y = -1; y < h; y++)
        for (let z = d - 5; z <= d; z++) p.ponto(-1, y, z, touca).ponto(w, y, z, touca);
      for (let x = -1; x <= w; x++) for (let z = d - 6; z <= d; z++) p.ponto(x, -1, z, touca);
      // o véu: o alto, as costas e os lados, caindo até os ombros
      const borda = sombra(veu, 0.25);
      for (let x = -2; x <= w + 1; x++) for (let z = -2; z <= d; z++) p.ponto(x, h, z, z === d ? borda : veu);
      for (let x = -2; x <= w + 1; x++) for (let y = -6; y < h; y++) p.ponto(x, y, -2, veu);
      for (let y = -4; y < h; y++)
        for (let z = -1; z < d - 5 + (y > 2 ? 1 : 0); z++) p.ponto(-2, y, z, veu).ponto(w + 1, y, z, veu);
      for (let y = 2; y < h; y++) p.ponto(-2, y, d - 4, veu).ponto(w + 1, y, d - 4, veu);
      for (let x = -1; x <= w; x++) p.ponto(x, h, d + 1, borda);
    },
  },
  {
    id: 'mitra', nome: 'Mitra', categoria: 'Santos', encaixe: 'cabeca', epoca: 'atemporal', soNpc: true,
    cores: [{ nome: 'Mitra', padrao: 0xf2eee2 }, { nome: 'Galão', padrao: OURO }],
    cortaCabelo: 3,
    pintar(p, [branco, ouro]) {
      if (p.parte !== 'cabeca') return;
      const { w, h, d } = p.m.cabeca;
      // a faixa de ouro na testa, por fora da cabeça
      for (let y = h - 3; y < h; y++)
        for (let x = -1; x <= w; x++) for (let z = -1; z <= d; z++) if (x < 0 || x >= w || z < 0 || z >= d) p.ponto(x, y, z, ouro, Mat.Metal);
      // o corpo branco que se estreita para cima, em duas pontas (a da frente e a de trás)
      for (let k = 0; k < 11; k++) {
        const recuo = Math.max(0, k - 3);
        for (let x = -1 + recuo; x <= w - recuo; x++)
          for (let z = -1; z <= d; z++) {
            if (k >= 6 && z > 2 && z < d - 3) continue;
            const galao = (x === w / 2 - 1 || x === w / 2) && (z === -1 || z === d);
            p.ponto(x, h + k, z, k === 0 || galao ? ouro : branco, k === 0 || galao ? Mat.Metal : Mat.Tecido);
          }
      }
      p.ponto(w / 2 - 1, h + 2, d + 1, RUBI, Mat.Liso).ponto(w / 2, h + 5, d + 1, ESMERALDA, Mat.Liso).ponto(w / 2 - 1, h + 8, d + 1, RUBI, Mat.Liso);
      // as ínfulas, as duas fitas caídas nas costas, com a franja de ouro
      for (const x of [2, w - 3])
        for (let y = -5; y < h; y++) p.ponto(x, y, -2, y === -5 ? ouro : branco).ponto(x + 1, y, -2, y === -5 ? ouro : branco);
    },
  },
  {
    id: 'cruz_peitoral', nome: 'Cruz peitoral', categoria: 'Pescoço', encaixe: 'pescoco', epoca: 'atemporal',
    cores: [{ nome: 'Ouro', padrao: OURO }, { nome: 'Pedra', padrao: RUBI }],
    pintar(p, [ouro, pedra]) {
      if (p.parte !== 'tronco') return;
      const pt = corrente(p, ouro, 6);
      // a cruz grande do bispo, com a pedra no meio
      for (let k = 0; k < 7; k++) p.ponto(pt.x, pt.y - k, pt.z, ouro, Mat.Metal).ponto(pt.x + 1, pt.y - k, pt.z, ouro, Mat.Metal);
      for (let x = pt.x - 2; x <= pt.x + 3; x++) p.ponto(x, pt.y - 2, pt.z, ouro, Mat.Metal);
      p.ponto(pt.x, pt.y - 2, pt.z + 1, pedra, Mat.Liso).ponto(pt.x + 1, pt.y - 2, pt.z + 1, pedra, Mat.Liso);
    },
  },
  {
    id: 'medalha', nome: 'Medalha milagrosa', categoria: 'Pescoço', encaixe: 'pescoco', epoca: 'moderno',
    cores: [{ nome: 'Medalha', padrao: 0x2f8a5a }, { nome: 'Aro', padrao: 0xc8ccd4 }, { nome: 'Fita', padrao: 0x152038 }],
    pintar(p, [medalha, aro, fita]) {
      if (p.parte !== 'tronco') return;
      const pt = corrente(p, fita, 6, Mat.Tecido);
      // redonda, o meio colorido e o aro de prata
      const { x, y, z } = pt;
      for (let dx = -1; dx <= 2; dx++)
        for (let dy = -3; dy <= 0; dy++) {
          const canto = (dx === -1 || dx === 2) && (dy === -3 || dy === 0);
          if (canto) continue;
          const meio = (dx === 0 || dx === 1) && (dy === -1 || dy === -2);
          p.ponto(x + dx, y + dy, z, meio ? medalha : aro, Mat.Metal);
        }
    },
  },
  {
    id: 'terco_cinto', nome: 'Terço na cintura', categoria: 'Pescoço', encaixe: 'pescoco', epoca: 'antigo',
    cores: [{ nome: 'Contas', padrao: 0x5a3a22 }, { nome: 'Cruz', padrao: 0x8a6a3a }],
    pintar(p, [contas, cr]) {
      // o terço dos frades, preso no cordão e caindo do lado esquerdo
      if (p.parte !== 'tronco') return;
      const { cintura } = p.m.tronco;
      const x0 = Math.floor(meioX(p)) - 4;
      let y = cintura - 1;
      for (let k = 0; k < 12; k++, y--) {
        const x = x0 + (k % 3 === 1 ? 1 : 0);
        p.ponto(x, y, frenteDe(p, x, y) + 1, k % 2 ? sombra(contas, 0.3) : contas, Mat.Liso);
      }
      cruz(p, x0, y, frenteDe(p, x0, y) + 1, cr, Mat.Couro);
    },
  },
];

/** Uma pomba pousada na ponta dos dedos: com o braço erguido, o alto dela é o −y do braço e a frente, o −z. */
const pomba = (mao: 'E' | 'D'): DefPeca =>
  naMao({
    id: `pomba_${mao.toLowerCase()}`, nome: 'Pomba', categoria: 'Mãos', epoca: 'atemporal', mao,
    cores: [{ nome: 'Pena', padrao: 0xf4f2ec }],
    pintar(p, [pena]) {
      const { w, d } = p.m.braco;
      const x = Math.floor(w / 2) - 1, asa = sombra(pena, 0.15), z0 = Math.floor(d / 2) - 2;
      p.caixa(x, -1, z0 + 1, 2, 1, 1, 0xc87a7a, Mat.Liso); // os pés
      p.caixa(x, -4, z0, 2, 3, 5, pena, Mat.Liso); // o corpo
      p.caixa(x, -6, z0 - 1, 2, 2, 2, pena, Mat.Liso); // a cabeça
      p.ponto(x, -6, z0 - 2, 0xd89a6a, Mat.Liso).ponto(x + 1, -6, z0 - 2, 0xd89a6a, Mat.Liso); // o bico
      p.ponto(x - 1, -6, z0 - 1, 0x1a1a1a, Mat.Liso).ponto(x + 2, -6, z0 - 1, 0x1a1a1a, Mat.Liso); // os olhos
      p.caixa(x, -3, z0 + 5, 2, 1, 2, asa, Mat.Liso); // a cauda
      // as asas meio abertas
      p.caixa(x - 2, -4, z0 + 1, 2, 1, 3, asa, Mat.Liso).caixa(x + 2, -4, z0 + 1, 2, 1, 3, asa, Mat.Liso);
      p.ponto(x - 3, -5, z0 + 2, asa, Mat.Liso).ponto(x + 4, -5, z0 + 2, asa, Mat.Liso);
    },
  });

export const MAOS_SANTOS: DefPeca[] = [
  naMao({
    id: 'cajado_tau', nome: 'Cajado em tau com sino', categoria: 'Santos', epoca: 'antigo', mao: 'D', soNpc: true, firme: true,
    cores: [{ nome: 'Madeira', padrao: 0x6e4a2a }, { nome: 'Sino', padrao: 0xd9b24a }],
    pintar(p, [madeira, sino]) {
      // o bastão do eremita, em T, com o sino pendurado na ponta de fora
      const x = Math.floor(p.m.braco.w / 2), z = p.m.braco.d, topo = p.m.braco.comp + 9;
      for (let y = chaoNoBraco(p); y < topo; y++) p.ponto(x, y, z, madeira, Mat.Couro);
      for (let dx = -4; dx <= 5; dx++) p.ponto(x + dx, topo, z, madeira, Mat.Couro).ponto(x + dx, topo + 1, z, madeira, Mat.Couro);
      const xs = x + 5;
      p.ponto(xs, topo - 1, z, 0x3a2a18, Mat.Couro).ponto(xs, topo - 2, z, 0x3a2a18, Mat.Couro);
      p.caixa(xs - 1, topo - 5, z - 1, 3, 3, 3, sino, Mat.Metal).caixa(xs - 2, topo - 6, z - 2, 5, 1, 5, sino, Mat.Metal);
      p.ponto(xs, topo - 7, z, sombra(sino, 0.4), Mat.Metal);
    },
  }),
  naMao({
    id: 'baculo', nome: 'Báculo', categoria: 'Santos', epoca: 'atemporal', mao: 'E', soNpc: true, firme: true,
    cores: [{ nome: 'Ouro', padrao: OURO }, { nome: 'Pedra', padrao: RUBI }],
    pintar(p, [ouro, pedra]) {
      // a haste até o chão, o nó e a volta no alto, aberta para fora (o braço esquerdo fica em −x)
      const x = Math.floor(p.m.braco.w / 2), z = p.m.braco.d, topo = p.m.braco.comp + 12;
      for (let y = chaoNoBraco(p); y < topo; y++) p.ponto(x, y, z, ouro, Mat.Metal);
      p.caixa(x - 1, p.m.braco.comp + 4, z - 1, 3, 2, 3, ouro, Mat.Metal);
      const volta: [number, number][] = [[0, 0], [0, 1], [0, 2], [-1, 3], [-2, 4], [-3, 4], [-4, 4], [-5, 3], [-6, 2], [-6, 1], [-5, 0], [-4, 0]];
      for (const [dx, dy] of volta) p.ponto(x + dx, topo + dy, z, ouro, Mat.Metal);
      p.ponto(x - 3, topo + 2, z, pedra, Mat.Liso);
    },
  }),
  naMao({
    id: 'coracao_chamas', nome: 'Coração em chamas', categoria: 'Santos', epoca: 'atemporal', mao: 'D', soNpc: true,
    cores: [{ nome: 'Coração', padrao: 0xc0182a }, { nome: 'Chama', padrao: 0xf08a24 }],
    pintar(p, [coracao, chama]) {
      // o coração trespassado pela flecha ("feriste o meu coração com a tua palavra", Confissões X, 6), sobre a mão
      const { w, d } = p.m.braco;
      const cx = Math.floor(w / 2);
      const linhas = ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', 'XXXXXXX', '.XX.XX.'];
      const escuro = sombra(coracao, 0.25);
      linhas.forEach((l, dy) => {
        for (let i = 0; i < l.length; i++)
          if (l[i] === 'X') for (const dz of [0, 1, 2]) p.ponto(cx - 3 + i, -2 + dy, d + dz, dy < 2 || dz === 0 ? escuro : coracao, Mat.Liso);
      });
      const clara = sombra(chama, -0.35);
      p.ponto(cx - 1, 4, d + 1, chama, Mat.Liso).ponto(cx, 4, d + 1, clara, Mat.Liso).ponto(cx + 1, 4, d + 1, chama, Mat.Liso);
      p.ponto(cx, 5, d + 1, clara, Mat.Liso).ponto(cx, 6, d + 1, chama, Mat.Liso).ponto(cx - 1, 5, d + 1, chama, Mat.Liso);
      // a flecha atravessada, de baixo para cima, com a ponta de prata e as penas brancas
      for (let i = -5; i <= 5; i++) p.ponto(cx + i, Math.round(i * 0.45) + 1, d + 3, i === 5 ? 0xc8ccd4 : i <= -4 ? 0xf2f0e8 : 0xd9c27a, Mat.Liso);
    },
  }),
  naMao({
    id: 'crucifixo_mao', nome: 'Crucifixo de madeira', categoria: 'Mãos', epoca: 'atemporal', mao: 'D',
    cores: [{ nome: 'Madeira', padrao: 0x3e2616 }, { nome: 'Cristo', padrao: 0xd8c070 }],
    pintar(p, [madeira, cristo]) {
      // pendurado de um cordão na mão
      const x = Math.floor(p.m.braco.w / 2), z = Math.floor(p.m.braco.d / 2);
      p.ponto(x, -1, z, 0x4a3a2a, Mat.Tecido).ponto(x, -2, z, 0x4a3a2a, Mat.Tecido);
      p.caixa(x, -10, z, 1, 8, 1, madeira, Mat.Couro).caixa(x - 2, -5, z, 5, 1, 1, madeira, Mat.Couro);
      p.ponto(x, -5, z + 1, cristo, Mat.Liso).ponto(x, -6, z + 1, cristo, Mat.Liso);
    },
  }),
  pomba('D'),
  pomba('E'),
];
