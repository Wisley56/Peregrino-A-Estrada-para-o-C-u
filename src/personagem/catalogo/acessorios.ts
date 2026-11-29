/**
 * Os acessórios: um por encaixe (cabeça, olhos, orelhas, pescoço, cada pulso e costas). Os da cabeça usam as
 * coordenadas da cabeça (12 × 12 × 12, rosto em z = 11); os chapéus de aba vão na parte `chapeu`, que balança no passo.
 * Os de pulso existem em dois, um para cada pulso (o pulso esquerdo do personagem é o braço em +x, `bracoD`).
 */
import { sombra } from '../cor';
import { Mat, type Pintura } from '../Pintura';
import type { Parte } from '../tipos';
import { FIXAS } from './cores';
import { fileira, frente, meioX, tras } from './molde';
import type { DefPeca } from './tipos';

type Cor = number | ((x: number, y: number, z: number) => number | null);

const OURO = 0xd8b04a;
const PRATA = 0xc8c8d0;
const COURO = 0x6a4428;
const MADEIRA = 0x8a5a32;
const PRETO = 0x1c1c22;
const BRANCO = 0xeeeae0;

// ——— ajudantes da cabeça ———

/** O voxel e o seu espelho do outro lado da cabeça. */
function par(p: Pintura, x: number, y: number, z: number, cor: Cor, mat = Mat.Tecido) {
  p.ponto(x, y, z, cor, mat).ponto(p.m.cabeca.w - 1 - x, y, z, cor, mat);
}

/** O mais alto que já existe na coluna (x, z) da parte (o topo do cabelo), ou null. */
function topo(p: Pintura, x: number, z: number) {
  for (let y = 30; y >= -20; y--) if (p.g.tem(x, y, z)) return y;
  return null;
}
/** O x mais de fora que já existe na fileira (y, z), do lado −1 ou +1. */
function lateral(p: Pintura, y: number, z: number, lado: -1 | 1) {
  if (lado < 0) {
    for (let x = -10; x < 20; x++) if (p.g.tem(x, y, z)) return x;
  } else for (let x = 20; x > -10; x--) if (p.g.tem(x, y, z)) return x;
  return null;
}

/**
 * Uma volta em torno da cabeça, a um voxel por fora, nas fileiras de `y0` a `y1`, onde o filtro deixar. O que já
 * havia além dela (o cabelo volumoso) é aparado, para a faixa ficar por cima.
 */
function volta(p: Pintura, y0: number, y1: number, cor: Cor, filtro: (x: number, y: number, z: number) => boolean = () => true, mat = Mat.Tecido) {
  const { w, d } = p.m.cabeca;
  for (let y = y0; y <= y1; y++)
    for (let x = -4; x < w + 4; x++)
      for (let z = -4; z < d + 4; z++) {
        const dist = Math.max(x < 0 ? -x : x >= w ? x - w + 1 : 0, z < 0 ? -z : z >= d ? z - d + 1 : 0);
        if (dist === 0 || !filtro(x, y, z)) continue;
        if (dist === 1) p.ponto(x, y, z, cor, mat);
        else if (p.g.matEm(x, y, z) === Mat.Cabelo) p.apagar(x, y, z);
      }
}

/** Uma calota sobre a cabeça, de `y0` até `y1` (inclusive), com as quinas arredondadas. */
function calota(p: Pintura, y0: number, y1: number, cor: Cor, mat = Mat.Tecido) {
  const { w, d } = p.m.cabeca;
  for (let y = y0; y <= y1; y++) {
    const recuo = y === y1 ? 1 : 0;
    for (let x = -1 + recuo; x <= w - recuo; x++)
      for (let z = -1 + recuo; z <= d - recuo; z++) {
        const quina = (x === -1 + recuo || x === w - recuo) && (z === -1 + recuo || z === d - recuo);
        if (!quina) p.ponto(x, y, z, cor, mat);
      }
  }
}

// ——— ajudantes do pescoço ———

/** A volta em torno do pescoço e a corrente em V até o peito; devolve onde fica a ponta (o pingente). */
export function corrente(p: Pintura, cor: Cor, fundo: number, mat = Mat.Metal, conta?: Cor) {
  const { corpo } = p.m.tronco;
  const f = fileira(p, corpo), c = meioX(p);
  for (let x = f.x0 - 1; x <= f.x1 + 1; x++)
    for (let z = f.z0 - 1; z <= f.z1 + 1; z++) {
      const borda = x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1;
      // a corrente passa por baixo da gola: onde já há roupa (o colarinho clerical, a gola da camisa), ela não aparece
      if (borda && !(p.g.tem(x, corpo, z) && !p.g.ehCorpo(x, corpo, z))) p.ponto(x, corpo, z, cor, mat);
    }
  // as duas pernas do V, dos lados do pescoço até a ponta
  const yb = corpo - fundo;
  const pontos: [number, number][] = [];
  for (const [xa, xb] of [[f.x0 - 1, Math.floor(c) - 1], [f.x1 + 1, Math.ceil(c)]]) {
    const n = corpo - 1 - yb;
    for (let k = 0; k <= n; k++) pontos.push([Math.round(xa + ((xb - xa) * k) / n), corpo - 1 - k]);
  }
  pontos.forEach(([x, y], i) => {
    const z = frente(p, x, y);
    if (z !== null) p.ponto(x, y, z + 1, conta && i % 2 ? conta : cor, mat);
  });
  const xm = Math.floor(c), z = (frente(p, xm, yb - 1) ?? fileira(p, yb).z1) + 1;
  return { x: xm, y: yb - 1, z };
}

/** Uma cruz pequena pendurada: o braço maior para baixo. */
export function cruz(p: Pintura, x: number, y: number, z: number, cor: Cor, mat = Mat.Metal) {
  for (let k = 0; k < 4; k++) p.ponto(x, y - k, z, cor, mat).ponto(x + 1, y - k, z, cor, mat);
  p.ponto(x - 1, y - 1, z, cor, mat).ponto(x + 2, y - 1, z, cor, mat);
}

// ——— ajudantes do pulso ———

const BRACO_DO_PULSO = { pulsoE: 'bracoD', pulsoD: 'bracoE' } as const satisfies Record<'pulsoE' | 'pulsoD', Parte>;

/** O contorno do braço na fileira y (já com a manga ou o casaco): os limites em x e z. */
function contorno(p: Pintura, y: number) {
  let x0 = 99, x1 = -99, z0 = 99, z1 = -99;
  p.g.cada((x, yy, z) => {
    if (yy !== y) return;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  });
  return { x0, x1, z0, z1 };
}

/** Um anel em volta do pulso, de `altura` fileiras logo acima da mão. */
function anel(p: Pintura, cor: Cor, altura = 1, mat = Mat.Tecido, acima = 0) {
  const y0 = p.m.braco.mao + acima;
  for (let y = y0; y < y0 + altura; y++) {
    const c = contorno(p, y);
    for (let x = c.x0 - 1; x <= c.x1 + 1; x++)
      for (let z = c.z0 - 1; z <= c.z1 + 1; z++) if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) p.ponto(x, y, z, cor, mat);
  }
}

/** O lado de fora do pulso (onde fica o mostrador): o x além do contorno. */
function foraDoPulso(p: Pintura, y: number) {
  const c = contorno(p, y);
  return p.parte === 'bracoD' ? c.x1 + 2 : c.x0 - 2;
}

type DefPulso = Omit<DefPeca, 'encaixe' | 'pintar' | 'id'> & { id: string; pintar(p: Pintura, cores: number[]): void };

/** O mesmo acessório para cada pulso (um encaixe cada). */
function nosDoisPulsos(d: DefPulso): DefPeca[] {
  return (['pulsoE', 'pulsoD'] as const).map((encaixe) => ({
    ...d,
    id: `${d.id}_${encaixe === 'pulsoE' ? 'e' : 'd'}`,
    encaixe,
    pintar(p: Pintura, cores: number[]) {
      if (p.parte === BRACO_DO_PULSO[encaixe]) d.pintar(p, cores);
    },
  }));
}

// ——— óculos ———

/** A armação dos óculos em z = 12, à frente dos olhos, com as hastes pelos lados. */
function armacao(p: Pintura, cor: number, o: { cantos?: boolean; lente?: number | null; y0?: number; y1?: number; ponte?: number }) {
  const { d } = p.m.cabeca;
  const z = d, y0 = o.y0 ?? 4, y1 = o.y1 ?? 7;
  for (let x = 1; x <= 5; x++)
    for (let y = y0; y <= y1; y++) {
      const borda = x === 1 || x === 5 || y === y0 || y === y1;
      const canto = (x === 1 || x === 5) && (y === y0 || y === y1);
      if (canto && o.cantos) continue;
      if (borda) par(p, x, y, z, cor, Mat.Metal);
      else if (o.lente != null) par(p, x, y, z, o.lente, Mat.Liso);
    }
  // a ponte sobre o nariz e as hastes
  par(p, 5, o.ponte ?? y1 - 1, z, cor, Mat.Metal);
  for (let k = 0; k <= d - 4; k++) par(p, -1, y1 - 1, d - 1 - k, cor, Mat.Metal);
  par(p, 0, y1 - 1, d, cor, Mat.Metal);
}

export const ACESSORIOS: DefPeca[] = [
  // ——— cabeça ———
  {
    id: 'chapeu_peregrino', nome: 'Chapéu de peregrino', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'antigo',
    cores: [{ nome: 'Feltro', padrao: FIXAS.chapeu }, { nome: 'Vieira', padrao: FIXAS.vieira }],
    mola: true, cortaCabelo: 0,
    pintar(p, [feltro, vieira]) {
      if (p.parte !== 'chapeu') return;
      const { w, h, d } = p.m.cabeca;
      p.caixa(-4, h, -4, w + 8, 2, d + 8, feltro, Mat.Couro); // a aba larga
      p.caixa(0, h + 2, 0, w, 4, d, feltro, Mat.Couro); // a copa
      p.caixa(w / 2 - 2, h + 2, d, 4, 4, 1, vieira, Mat.Liso);
    },
  },
  {
    id: 'chapeu_palha', nome: 'Chapéu de palha', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'atemporal',
    cores: [{ nome: 'Palha', padrao: 0xd8b86a }, { nome: 'Fita', padrao: 0x7a2a2a }],
    mola: true, cortaCabelo: 0,
    pintar(p, [palha, fita]) {
      if (p.parte !== 'chapeu') return;
      const { w, h, d } = p.m.cabeca;
      const tramada = (x: number, _y: number, z: number) => ((x + z + 100) % 2 ? palha : sombra(palha, 0.12));
      p.caixa(-5, h, -5, w + 10, 1, d + 10, tramada, Mat.Couro);
      p.caixa(0, h + 1, 0, w, 4, d, tramada, Mat.Couro);
      p.caixa(-1, h + 1, -1, w + 2, 1, d + 2, fita);
    },
  },
  {
    id: 'bone', nome: 'Boné', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'moderno',
    cores: [{ nome: 'Boné', padrao: 0x2a4a8a }, { nome: 'Aba', padrao: 0x2a4a8a }],
    cortaCabelo: 2,
    pintar(p, [cor, aba]) {
      if (p.parte !== 'cabeca') return;
      const { w, h, d } = p.m.cabeca;
      calota(p, h - 2, h + 1, cor);
      p.caixa(1, h - 2, d + 1, w - 2, 1, 4, aba);
      p.caixa(w / 2 - 1, h + 2, d / 2 - 1, 2, 1, 2, aba);
    },
  },
  {
    id: 'bone_aba_reta', nome: 'Boné aba reta', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'moderno',
    cores: [{ nome: 'Boné', padrao: PRETO }, { nome: 'Aba', padrao: 0xb8333a }],
    cortaCabelo: 2,
    pintar(p, [cor, aba]) {
      if (p.parte !== 'cabeca') return;
      const { w, h, d } = p.m.cabeca;
      p.caixa(-1, h - 2, -1, w + 2, 5, d + 2, cor);
      p.caixa(0, h - 1, d + 1, w, 1, 5, aba);
      p.caixa(w / 2 - 2, h, d + 1, 4, 2, 1, aba);
    },
  },
  {
    id: 'gorro', nome: 'Gorro', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'atemporal',
    cores: [{ nome: 'Gorro', padrao: 0x8a2a2a }, { nome: 'Barra', padrao: 0x6a1e1e }],
    cortaCabelo: 3,
    pintar(p, [cor, barra]) {
      if (p.parte !== 'cabeca') return;
      const { h } = p.m.cabeca;
      const tricot = (x: number, _y: number, z: number) => ((x + z + 100) % 3 === 0 ? sombra(cor, 0.1) : cor);
      calota(p, h - 3, h + 2, tricot);
      volta(p, h - 3, h - 2, barra);
    },
  },
  {
    id: 'lenco_cabeca', nome: 'Lenço amarrado', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'antigo', sugerido: 'f',
    cores: [{ nome: 'Lenço', padrao: 0xa83a3a }, { nome: 'Bolinhas', padrao: BRANCO }],
    cortaCabelo: 12,
    pintar(p, [cor, bola]) {
      if (p.parte !== 'cabeca') return;
      const { w, h, d } = p.m.cabeca;
      const estampa = (x: number, y: number, z: number) => ((x + y * 3 + z * 5 + 700) % 7 === 0 ? bola : cor);
      // cobre o alto, os lados e a nuca, deixando o rosto
      volta(p, 4, h - 1, estampa, (_x, y, z) => z < d - 2 || y >= 10);
      calota(p, h, h, estampa);
      // o nó atrás, com as pontas
      p.caixa(w / 2 - 1, 3, -2, 2, 3, 1, cor).caixa(w / 2 - 2, 0, -2, 1, 3, 1, cor).caixa(w / 2 + 1, 0, -2, 1, 3, 1, cor);
    },
  },
  {
    id: 'bandana', nome: 'Bandana', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'moderno',
    cores: [{ nome: 'Bandana', padrao: 0x2a3a7a }, { nome: 'Desenho', padrao: BRANCO }],
    pintar(p, [cor, des]) {
      if (p.parte !== 'cabeca') return;
      const { w } = p.m.cabeca;
      volta(p, 10, 11, (x, y, z) => ((x + z + y + 100) % 4 === 0 ? des : cor));
      p.caixa(w / 2 - 1, 9, -2, 2, 3, 1, cor).caixa(w / 2 - 1, 6, -2, 1, 3, 1, cor);
    },
  },
  {
    id: 'veu', nome: 'Véu (mantilha)', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'antigo', sugerido: 'f',
    cores: [{ nome: 'Renda', padrao: BRANCO }],
    cortaCabelo: 12,
    pintar(p, [cor]) {
      if (p.parte !== 'cabeca') return;
      const { w, h, d } = p.m.cabeca;
      const renda = (x: number, y: number, z: number) => ((x + y + z + 300) % 3 === 0 ? sombra(cor, 0.15) : cor);
      volta(p, 2, h - 1, renda, (_x, y, z) => z < d - 2 || y >= 11);
      calota(p, h, h, renda);
      // cai pelas costas e pelos lados, até os ombros
      for (let y = -6; y < 2; y++) for (let x = -1; x <= w; x++) p.ponto(x, y, -2, renda);
      for (let y = 0; y < 4; y++) for (let z = -1; z < 7; z++) p.ponto(-2, y, z, renda).ponto(w + 1, y, z, renda);
    },
  },
  {
    id: 'tiara', nome: 'Tiara', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'atemporal',
    cores: [{ nome: 'Tiara', padrao: 0x2a2a30 }],
    pintar(p, [cor]) {
      if (p.parte !== 'cabeca') return;
      const { w } = p.m.cabeca;
      // um arco por cima do cabelo, de orelha a orelha
      for (const z of [7, 8]) {
        for (let x = 0; x < w; x++) {
          const t = topo(p, x, z);
          if (t !== null) p.ponto(x, t + 1, z, cor, Mat.Liso);
        }
        for (let y = 5; y < 12; y++)
          for (const lado of [-1, 1] as const) {
            const x = lateral(p, y, z, lado);
            if (x !== null) p.ponto(x + lado, y, z, cor, Mat.Liso);
          }
      }
    },
  },
  {
    id: 'presilha', nome: 'Presilha', categoria: 'Cabeça', encaixe: 'cabeca', epoca: 'moderno', sugerido: 'f',
    cores: [{ nome: 'Presilha', padrao: 0xd84a7a }],
    pintar(p, [cor]) {
      if (p.parte !== 'cabeca') return;
      for (let z = 7; z < 10; z++) {
        const x = lateral(p, 9, z, 1);
        if (x !== null) p.ponto(x + 1, 9, z, cor, Mat.Liso);
      }
    },
  },

  // ——— olhos ———
  {
    id: 'oculos_redondos', nome: 'Óculos redondos', categoria: 'Olhos', encaixe: 'olhos', epoca: 'atemporal',
    cores: [{ nome: 'Armação', padrao: OURO }],
    pintar(p, [cor]) {
      if (p.parte === 'cabeca') armacao(p, cor, { cantos: true });
    },
  },
  {
    id: 'oculos_quadrados', nome: 'Óculos quadrados', categoria: 'Olhos', encaixe: 'olhos', epoca: 'moderno',
    cores: [{ nome: 'Armação', padrao: PRETO }],
    pintar(p, [cor]) {
      if (p.parte === 'cabeca') armacao(p, cor, {});
    },
  },
  {
    id: 'oculos_sol', nome: 'Óculos de sol', categoria: 'Olhos', encaixe: 'olhos', epoca: 'moderno',
    cores: [{ nome: 'Armação', padrao: PRETO }, { nome: 'Lentes', padrao: 0x1a1a24 }],
    pintar(p, [cor, lente]) {
      if (p.parte === 'cabeca') armacao(p, cor, { lente });
    },
  },
  {
    id: 'aviador', nome: 'Aviador', categoria: 'Olhos', encaixe: 'olhos', epoca: 'moderno',
    cores: [{ nome: 'Armação', padrao: PRATA }, { nome: 'Lentes', padrao: 0x3a4a3a }],
    pintar(p, [cor, lente]) {
      if (p.parte !== 'cabeca') return;
      armacao(p, cor, { lente, cantos: true, y0: 3 });
      par(p, 4, 3, p.m.cabeca.d, lente, Mat.Liso); // a gota das lentes
    },
  },

  // ——— orelhas ———
  {
    id: 'argola', nome: 'Argolas', categoria: 'Orelhas', encaixe: 'orelhas', epoca: 'atemporal', sugerido: 'f',
    cores: [{ nome: 'Metal', padrao: OURO }],
    pintar(p, [cor]) {
      if (p.parte !== 'cabeca') return;
      for (const [y, z] of [[4, 5], [3, 4], [2, 5], [3, 6]]) par(p, -1, y, z, cor, Mat.Metal);
    },
  },
  {
    id: 'brinco_ponto', nome: 'Brinco de ponto', categoria: 'Orelhas', encaixe: 'orelhas', epoca: 'atemporal',
    cores: [{ nome: 'Pedra', padrao: PRATA }],
    pintar(p, [cor]) {
      if (p.parte === 'cabeca') par(p, -1, 4, 5, cor, Mat.Metal);
    },
  },

  // ——— pescoço ———
  {
    id: 'lenco_pescoco', nome: 'Lenço no pescoço', categoria: 'Pescoço', encaixe: 'pescoco', epoca: 'atemporal',
    cores: [{ nome: 'Lenço', padrao: 0xb8333a }],
    pintar(p, [cor]) {
      if (p.parte !== 'tronco') return;
      corrente(p, cor, 1, Mat.Tecido);
      // a ponta triangular no peito
      const { corpo } = p.m.tronco, c = meioX(p);
      for (let k = 0; k < 4; k++)
        for (let x = Math.floor(c - 3 + k); x < Math.ceil(c + 3 - k); x++) {
          const z = frente(p, x, corpo - 1 - k);
          if (z !== null) p.ponto(x, corpo - 1 - k, z + 1, cor);
        }
    },
  },
  {
    id: 'cachecol', nome: 'Cachecol', categoria: 'Pescoço', encaixe: 'pescoco', epoca: 'atemporal',
    cores: [{ nome: 'Cachecol', padrao: 0x3a5a3a }, { nome: 'Listras', padrao: 0xd8c79a }],
    pintar(p, [cor, lista]) {
      if (p.parte !== 'tronco') return;
      const { corpo, cintura } = p.m.tronco;
      const listrado = (_x: number, y: number) => ((y + 100) % 4 === 0 ? lista : cor);
      const f = fileira(p, corpo);
      for (let y = corpo; y < corpo + 2; y++)
        for (let x = f.x0 - 2; x <= f.x1 + 2; x++)
          for (let z = f.z0 - 2; z <= f.z1 + 2; z++) if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) p.ponto(x, y, z, listrado);
      // as duas pontas caindo na frente, uma mais longa
      const c = meioX(p);
      for (const [x, ate] of [[Math.floor(c) - 3, cintura], [Math.floor(c) - 1, cintura + 3]] as const)
        for (let y = ate; y < corpo; y++)
          for (const dx of [0, 1]) {
            const z = frente(p, x + dx, y);
            if (z !== null) p.ponto(x + dx, y, z + 1, listrado);
          }
    },
  },
  {
    id: 'terco', nome: 'Terço', categoria: 'Pescoço', encaixe: 'pescoco', epoca: 'atemporal',
    cores: [{ nome: 'Contas', padrao: MADEIRA }, { nome: 'Cruz', padrao: PRATA }],
    pintar(p, [contas, cr]) {
      if (p.parte !== 'tronco') return;
      const pt = corrente(p, contas, 7, Mat.Liso, sombra(contas, 0.3));
      cruz(p, pt.x, pt.y, pt.z, cr);
    },
  },
  {
    id: 'crucifixo', nome: 'Crucifixo', categoria: 'Pescoço', encaixe: 'pescoco', epoca: 'atemporal',
    cores: [{ nome: 'Metal', padrao: OURO }],
    pintar(p, [cor]) {
      if (p.parte !== 'tronco') return;
      const pt = corrente(p, cor, 4);
      cruz(p, pt.x, pt.y, pt.z, cor);
    },
  },
  {
    id: 'cordao_vieira', nome: 'Cordão com vieira', categoria: 'Pescoço', encaixe: 'pescoco', epoca: 'antigo',
    cores: [{ nome: 'Cordão', padrao: FIXAS.corda }, { nome: 'Vieira', padrao: FIXAS.vieira }],
    pintar(p, [cordao, vieira]) {
      if (p.parte !== 'tronco') return;
      const pt = corrente(p, cordao, 5, Mat.Tecido);
      // a concha: um leque com as estrias
      for (let k = 0; k < 3; k++)
        for (let x = pt.x - 1 - k; x <= pt.x + 2 + k; x++) p.ponto(x, pt.y - 2 + k, pt.z, (x + k) % 2 ? vieira : sombra(vieira, 0.15), Mat.Liso);
      p.ponto(pt.x, pt.y - 3, pt.z, vieira, Mat.Liso).ponto(pt.x + 1, pt.y - 3, pt.z, vieira, Mat.Liso);
    },
  },
  {
    id: 'tau', nome: 'Tau', categoria: 'Pescoço', encaixe: 'pescoco', epoca: 'antigo',
    cores: [{ nome: 'Cordão', padrao: 0x5a4a3a }, { nome: 'Tau', padrao: MADEIRA }],
    pintar(p, [cordao, madeira]) {
      if (p.parte !== 'tronco') return;
      const pt = corrente(p, cordao, 5, Mat.Tecido);
      // o T franciscano
      for (let x = pt.x - 2; x <= pt.x + 3; x++) p.ponto(x, pt.y, pt.z, madeira, Mat.Couro);
      for (let k = 1; k < 5; k++) p.ponto(pt.x, pt.y - k, pt.z, madeira, Mat.Couro).ponto(pt.x + 1, pt.y - k, pt.z, madeira, Mat.Couro);
    },
  },

  // ——— pulsos ———
  ...nosDoisPulsos({
    id: 'relogio', nome: 'Relógio de ponteiro', categoria: 'Pulsos', epoca: 'moderno',
    cores: [{ nome: 'Pulseira', padrao: COURO }, { nome: 'Caixa', padrao: PRATA }],
    pintar(p, [pulseira, caixa]) {
      anel(p, pulseira, 2, Mat.Couro);
      const y = p.m.braco.mao, x = foraDoPulso(p, y), z = Math.floor(p.m.braco.d / 2);
      for (const dy of [0, 1]) for (const dz of [-1, 0, 1]) p.ponto(x, y + dy, z + dz, dz === 0 && dy === 1 ? PRETO : dz === 0 ? BRANCO : caixa, Mat.Metal);
    },
  }),
  ...nosDoisPulsos({
    id: 'relogio_digital', nome: 'Relógio digital', categoria: 'Pulsos', epoca: 'moderno',
    cores: [{ nome: 'Pulseira', padrao: PRETO }, { nome: 'Tela', padrao: 0x6a9a6a }],
    pintar(p, [pulseira, tela]) {
      anel(p, pulseira, 2, Mat.Liso);
      const y = p.m.braco.mao, x = foraDoPulso(p, y), z = Math.floor(p.m.braco.d / 2);
      for (const dy of [0, 1]) for (const dz of [-1, 0, 1]) p.ponto(x, y + dy, z + dz, dz === 0 ? tela : pulseira, Mat.Liso);
    },
  }),
  ...nosDoisPulsos({
    id: 'pulseira_couro', nome: 'Pulseira de couro', categoria: 'Pulsos', epoca: 'atemporal',
    cores: [{ nome: 'Couro', padrao: COURO }],
    pintar(p, [cor]) {
      anel(p, cor, 1, Mat.Couro);
      anel(p, sombra(cor, 0.2), 1, Mat.Couro, 2);
    },
  }),
  ...nosDoisPulsos({
    id: 'pulseira_micangas', nome: 'Pulseira de miçangas', categoria: 'Pulsos', epoca: 'atemporal',
    cores: [{ nome: 'Miçanga', padrao: 0x2a8aa8 }, { nome: 'Outra', padrao: 0xe0c040 }],
    pintar(p, [a, b]) {
      anel(p, (x, _y, z) => ((x + z + 100) % 2 ? a : b), 1, Mat.Liso);
    },
  }),
  ...nosDoisPulsos({
    id: 'dezena', nome: 'Dezena do terço', categoria: 'Pulsos', epoca: 'atemporal',
    cores: [{ nome: 'Contas', padrao: MADEIRA }, { nome: 'Cruz', padrao: PRATA }],
    pintar(p, [contas, cr]) {
      anel(p, (x, _y, z) => ((x + z + 100) % 2 ? contas : sombra(contas, 0.3)), 1, Mat.Liso);
      const y = p.m.braco.mao, x = foraDoPulso(p, y) - (p.parte === 'bracoD' ? 1 : -1), z = Math.floor(p.m.braco.d / 2);
      p.ponto(x, y - 1, z, cr, Mat.Metal).ponto(x, y - 2, z, cr, Mat.Metal).ponto(x, y - 2, z + 1, cr, Mat.Metal).ponto(x, y - 2, z - 1, cr, Mat.Metal).ponto(x, y - 3, z, cr, Mat.Metal);
    },
  }),
  ...nosDoisPulsos({
    id: 'fitinha', nome: 'Fitinha do Bonfim', categoria: 'Pulsos', epoca: 'moderno',
    cores: [{ nome: 'Fita', padrao: 0xe0c020 }],
    pintar(p, [cor]) {
      anel(p, cor, 1, Mat.Tecido, 1);
      const y = p.m.braco.mao + 1, x = foraDoPulso(p, y) - (p.parte === 'bracoD' ? 1 : -1), z = Math.floor(p.m.braco.d / 2);
      p.ponto(x, y - 1, z, cor).ponto(x, y - 2, z + 1, cor);
    },
  }),

  // ——— costas ———
  {
    id: 'mochila', nome: 'Mochila', categoria: 'Costas', encaixe: 'costas', epoca: 'moderno',
    cores: [{ nome: 'Mochila', padrao: 0x3a5a7a }, { nome: 'Bolso', padrao: 0x2a3a4a }],
    pintar(p, [cor, bolso]) {
      if (p.parte !== 'tronco') return;
      const { corpo, cintura, peito } = p.m.tronco, c = meioX(p);
      const x0 = Math.round(c - 5), x1 = Math.round(c + 5);
      const zt = fileira(p, peito).z0;
      p.caixa(x0, cintura - 1, zt - 4, x1 - x0, corpo - cintura - 1, 4, cor, Mat.Tecido);
      p.caixa(x0 + 2, cintura, zt - 5, x1 - x0 - 4, 4, 1, bolso, Mat.Tecido);
      // as alças: sobem pelas costas, passam nos ombros e descem pela frente
      for (const x of [Math.round(c - 4), Math.round(c + 3)]) {
        const f = fileira(p, corpo - 1);
        for (let z = f.z0; z <= f.z1; z++) p.ponto(x, corpo, z, bolso);
        for (let y = peito - 3; y < corpo; y++) {
          const z = frente(p, x, y);
          if (z !== null) p.ponto(x, y, z + 1, bolso);
        }
      }
    },
  },
  {
    id: 'alforje', nome: 'Alforje a tiracolo', categoria: 'Costas', encaixe: 'costas', epoca: 'antigo',
    cores: [{ nome: 'Couro', padrao: 0x7a5232 }, { nome: 'Fivela', padrao: 0xb8a070 }],
    pintar(p, [cor, fivela]) {
      if (p.parte !== 'tronco') return;
      const { corpo } = p.m.tronco;
      // a bolsa no quadril esquerdo
      const f0 = fileira(p, 0), zm = Math.round((f0.z0 + f0.z1) / 2);
      p.caixa(f0.x0 - 3, -2, zm - 3, 3, 8, 6, cor, Mat.Couro);
      p.ponto(f0.x0 - 4, 3, zm, fivela, Mat.Metal);
      // a alça na diagonal, do ombro direito ao quadril esquerdo, na frente e atrás
      const xa = fileira(p, corpo - 1).x1, xb = f0.x0;
      for (let y = corpo - 1; y >= 5; y--) {
        const x = Math.round(xb + ((xa - xb) * (y - 5)) / (corpo - 6));
        const zf = frente(p, x, y), zt = tras(p, x, y);
        if (zf !== null) p.ponto(x, y, zf + 1, cor, Mat.Couro);
        if (zt !== null) p.ponto(x, y, zt - 1, cor, Mat.Couro);
      }
    },
  },
];
