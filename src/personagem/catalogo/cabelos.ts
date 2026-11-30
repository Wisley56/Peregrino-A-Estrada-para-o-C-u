/**
 * Os cabelos, desenhados na cabeça de 12 × 12 × 12 voxels finos (o rosto em z = 11, o queixo em y = 0, a nuca em
 * z = 0). Quase todos partem de uma `capa`: o couro cabeludo (até onde a linha do cabelo deixa) e uma espessura para
 * fora; depois vêm as peças (franja, rabo, coque, tranças, o comprimento que cai abaixo da cabeça).
 *
 * Abaixo da cabeça (y < 0) o cabelo fica atrás de z = −1 (as costas do tronco mais largo chegam a z = 0) e dos lados
 * só até y = −2 (abaixo disso estão os ombros).
 */
import { misturar, sombra } from '../cor';
import type { Pintura } from '../Pintura';
import type { DefCabelo } from './tipos';

type Cor = (x: number, y: number, z: number) => number;

/** Até onde o cabelo cresce em cada face da cabeça: a menor fileira (y) com cabelo. */
interface Linha {
  /** Na testa (z = 11). */
  frente: number;
  /** Nas têmporas (os lados, nas três colunas da frente). */
  tempora: number;
  /** Nos lados (por cima da orelha). */
  lado: number;
  /** Na nuca (z = 0). */
  nuca: number;
}
const linha = (frente: number, tempora: number, lado: number, nuca: number): Linha => ({ frente, tempora, lado, nuca });
const CURTO = linha(10, 8, 6, 3);
const PRESO = linha(10, 8, 5, 1);

/** Um número de 0 a 1 fixo para cada voxel (cachos e pontas irregulares sempre no mesmo lugar). */
function acaso(x: number, y: number, z: number) {
  const h = Math.sin(x * 91.7 + y * 217.3 + z * 53.1) * 24634.6345;
  return h - Math.floor(h);
}

/** A cor do cabelo, com as mechas (quando há) em fios verticais. */
function tom(p: Pintura, base = p.v.corCabelo): Cor {
  const m = p.v.corMechas;
  return (x, _y, z) => (m !== null && (x * 7 + z * 3 + 1200) % 6 === 0 ? m : base);
}
/** O cabelo raspado: a cor misturada com a pele. */
const ralo = (p: Pintura): Cor => tom(p, misturar(p.v.corCabelo, p.v.corPele, 0.45));
/** Um fio trançado ou torcido: alterna a cor e um tom mais escuro. */
const torcido = (p: Pintura, desloca = 0): Cor => {
  const t = tom(p), e = sombra(p.v.corCabelo, 0.25);
  return (x, y, z) => ((x + y + z + desloca + 300) % 3 === 0 ? e : t(x, y, z));
};

/** Se o cabelo cresce na célula (x, y, z) da superfície da cabeça. */
function cresce(p: Pintura, l: Linha, x: number, y: number, z: number) {
  const { w, h, d } = p.m.cabeca;
  if (y >= h - 1) return true;
  if (z >= d - 1) return y >= l.frente;
  if (x <= 0 || x >= w - 1) {
    if (z >= d - 3) return y >= l.tempora;
    if (z <= 1) return y >= Math.min(l.nuca, l.lado);
    return y >= l.lado;
  }
  return z <= 0 && y >= l.nuca;
}

const limitar = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/**
 * A capa: o couro cabeludo e `t` voxels para fora, com as quinas arredondadas; `cima` engrossa só o topo. O `filtro`
 * escolhe quais células da capa entram (para cachos e pontas irregulares).
 */
function capa(p: Pintura, l: Linha, t: number, cor: Cor, o: { cima?: number; filtro?: (x: number, y: number, z: number) => boolean } = {}) {
  const { w, h, d } = p.m.cabeca;
  const cima = o.cima ?? 0;
  const r = t + 0.5, rc = t + cima + 0.5;
  for (let x = -t; x < w + t; x++)
    for (let y = 0; y < h + t + cima; y++)
      for (let z = -t; z < d + t; z++) {
        const cx = limitar(x, 0, w - 1), cy = limitar(y, 0, h - 1), cz = limitar(z, 0, d - 1);
        const fora = x !== cx || y !== cy || z !== cz;
        if (!fora && !(x === 0 || x === w - 1 || y === h - 1 || z === 0 || z === d - 1)) continue; // o miolo da cabeça
        const dx = (x - cx) / r, dy = (y - cy) / (y > cy ? rc : r), dz = (z - cz) / r;
        if (dx * dx + dy * dy + dz * dz > 1) continue;
        if (!cresce(p, l, cx, cy, cz) || (o.filtro && !o.filtro(x, y, z))) continue;
        p.cabelo(x, y, z, cor(x, y, z));
      }
}

function caixa(p: Pintura, x: number, y: number, z: number, w: number, h: number, d: number, cor: Cor) {
  for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++) p.cabelo(i, j, k, cor(i, j, k));
}

/** Um elipsoide de cabelo (coque, black power, volume dos cachos). */
function bola(p: Pintura, c: [number, number, number], r: [number, number, number], cor: Cor, filtro?: (x: number, y: number, z: number) => boolean) {
  for (let x = Math.floor(c[0] - r[0]); x <= Math.ceil(c[0] + r[0]); x++)
    for (let y = Math.floor(c[1] - r[1]); y <= Math.ceil(c[1] + r[1]); y++)
      for (let z = Math.floor(c[2] - r[2]); z <= Math.ceil(c[2] + r[2]); z++) {
        const dx = (x + 0.5 - c[0]) / r[0], dy = (y + 0.5 - c[1]) / r[1], dz = (z + 0.5 - c[2]) / r[2];
        const q = dx * dx + dy * dy + dz * dz;
        if (q > 1 || (filtro && !filtro(x, y, z))) continue;
        // a casca de fora fica irregular (os cachos)
        if (filtro && q > 0.8 && acaso(x, y, z) < 0.3) continue;
        p.cabelo(x, y, z, cor(x, y, z));
      }
}

/** O comprimento que cai atrás, de y = −1 até `ate` (negativo), afinando nas pontas. */
function costas(p: Pintura, ate: number, cor: Cor, o: { pontas?: boolean; largura?: number } = {}) {
  const { w } = p.m.cabeca;
  const larg = o.largura ?? w + 2;
  const x0 = Math.round((w - larg) / 2);
  for (let y = -1; y >= ate; y--) {
    const fim = y - ate; // 0 na ponta
    const recuo = fim < 2 ? 2 - fim : 0;
    for (let x = x0 + recuo; x < x0 + larg - recuo; x++)
      for (const z of [-2, -1]) {
        if (o.pontas && fim < 3 && acaso(x, y, z) < 0.4) continue;
        p.cabelo(x, y, z, cor(x, y, z));
      }
  }
  // a ligação com a nuca
  for (let x = x0; x < x0 + larg; x++) for (let y = 0; y < 4; y++) p.cabelo(x, y, -2, cor(x, y, -2));
}

/** O cabelo que desce dos lados da cabeça, por fora das orelhas, até `ate`. */
function lados(p: Pintura, ate: number, zAte: number, cor: Cor, grossura = 1) {
  const { w } = p.m.cabeca;
  for (let y = ate; y < 9; y++)
    for (let z = -1; z <= zAte; z++)
      for (let g = 1; g <= grossura; g++) p.cabelo(-g, y, z, cor(-g, y, z)).cabelo(w - 1 + g, y, z, cor(w - 1 + g, y, z));
}

/** Uma franja reta na testa, por fora do rosto, até a fileira `ate`. */
function franja(p: Pintura, ate: number, cor: Cor, de = 0, a = p.m.cabeca.w - 1) {
  const { h, d } = p.m.cabeca;
  for (let x = de; x <= a; x++) for (let y = ate; y <= h; y++) p.cabelo(x, y, d, cor(x, y, d));
}

/** Uma trança vertical de 4 de largura, de y0 descendo até y1, com o laço na ponta. */
function tranca(p: Pintura, x0: number, z0: number, y0: number, y1: number, laco: number) {
  const cor = torcido(p);
  for (let y = y0; y >= y1; y--) {
    const fim = y - y1;
    const [a, b] = fim < 2 ? [1, 3] : [0, 4];
    for (let x = x0 + a; x < x0 + b; x++) for (let z = z0; z < z0 + 2; z++) p.cabelo(x, y, z, cor(x, y + (x % 2), z));
  }
  caixa(p, x0 + 1, y1 + 2, z0 - 1, 2, 1, 4, () => laco);
}

/** Fios torcidos ou locs: colunas de 2 × 2 penduradas em volta da cabeça. */
function fios(p: Pintura, atras: number, lado: number) {
  const { w } = p.m.cabeca;
  for (const [i, x] of [0, 3, 6, 9].entries()) {
    const cor = torcido(p, i);
    caixa(p, x, atras + (i % 2), -3, 2, 9 - atras - (i % 2), 2, cor);
  }
  for (const [i, z] of [0, 3, 6].entries()) {
    const cor = torcido(p, i);
    caixa(p, -3, lado + (i % 2), z, 2, 9 - lado - (i % 2), 2, cor);
    caixa(p, w + 1, lado + (i % 2), z, 2, 9 - lado - (i % 2), 2, cor);
  }
}

export const CABELOS: DefCabelo[] = [
  // ——— raspados ———
  { id: 'careca', nome: 'Careca', categoria: 'Raspados', epoca: 'atemporal', pintar() {} },
  { id: 'raspado', nome: 'Raspado', categoria: 'Raspados', epoca: 'atemporal', pintar: (p) => capa(p, CURTO, 0, ralo(p)) },
  {
    // a coroa dos frades: o alto raspado em roda, um anel de cabelo curto em volta
    id: 'tonsura', nome: 'Tonsura', categoria: 'Raspados', epoca: 'antigo', sugerido: 'm',
    pintar(p) {
      const { w, h, d } = p.m.cabeca;
      capa(p, CURTO, 1, tom(p), { filtro: (x, y, z) => !(y >= h - 1 && Math.hypot(x + 0.5 - w / 2, z + 0.5 - d / 2) < 4.8) });
    },
  },
  {
    // a calva do alto, com o cabelo só em volta, dos lados e na nuca
    id: 'calvo_coroa', nome: 'Calvo dos lados', categoria: 'Raspados', epoca: 'atemporal', sugerido: 'm',
    pintar(p) {
      const { h } = p.m.cabeca;
      capa(p, linha(h + 1, 8, 4, 2), 1, tom(p), { filtro: (_x, y) => y < h - 3 });
    },
  },
  {
    // a testa alta e calva até o alto, com o tufo atrás e o cabelo dos lados e da nuca (a imagem de São Paulo)
    id: 'calvo_frente', nome: 'Calvo na frente', categoria: 'Raspados', epoca: 'atemporal', sugerido: 'm',
    pintar(p) {
      const { h, d } = p.m.cabeca;
      capa(p, CURTO, 1, tom(p), { filtro: (_x, y, z) => y < h - 3 ? z < d - 4 : z < d / 2 - 1 });
    },
  },
  {
    id: 'degrade', nome: 'Degradê', categoria: 'Raspados', epoca: 'moderno', sugerido: 'm',
    pintar(p) {
      capa(p, CURTO, 0, ralo(p));
      capa(p, linha(10, 9, 9, 8), 1, tom(p), { cima: 1 });
    },
  },
  {
    id: 'moicano', nome: 'Moicano', categoria: 'Raspados', epoca: 'moderno',
    pintar(p) {
      const { w, h, d } = p.m.cabeca;
      capa(p, CURTO, 0, ralo(p));
      const c = tom(p);
      for (let z = 0; z <= d; z++) {
        const topo = h + 1 + (z >= 3 && z <= 9 ? 2 : 1);
        for (let y = h - 1; y < topo; y++) for (let x = w / 2 - 2; x < w / 2 + 2; x++) p.cabelo(x, y, z, c(x, y, z));
      }
    },
  },

  // ——— curtos ———
  {
    id: 'social', nome: 'Social', categoria: 'Curtos', epoca: 'atemporal', sugerido: 'm',
    pintar(p) {
      const c = tom(p), risca = sombra(p.v.corCabelo, 0.3);
      capa(p, CURTO, 1, (x, y, z) => (x === 3 && y >= p.m.cabeca.h && z >= 3 ? risca : c(x, y, z)), { cima: 1 });
    },
  },
  {
    id: 'topete', nome: 'Topete', categoria: 'Curtos', epoca: 'atemporal', sugerido: 'm',
    pintar(p) {
      const { w, h, d } = p.m.cabeca;
      const c = tom(p);
      capa(p, CURTO, 1, c, { cima: 1 });
      for (let x = 2; x < w - 2; x++)
        for (let z = d - 5; z <= d; z++) {
          const topo = h + 2 + (z >= d - 3 ? 2 : 0);
          for (let y = h; y < topo; y++) p.cabelo(x, y, z, c(x, y, z));
        }
      // a ponta do topete, para a frente
      for (let x = 3; x < w - 3; x++) for (let y = h + 1; y < h + 4; y++) p.cabelo(x, y, d + 1, c(x, y, d + 1));
    },
  },
  {
    id: 'franja_reta', nome: 'Franja reta', categoria: 'Curtos', epoca: 'atemporal',
    pintar(p) {
      const c = tom(p);
      capa(p, CURTO, 1, c, { cima: 1 });
      franja(p, 9, c);
    },
  },
  {
    id: 'repicado', nome: 'Repicado', categoria: 'Curtos', epoca: 'moderno',
    pintar(p) {
      const { w, d } = p.m.cabeca;
      const c = tom(p);
      capa(p, CURTO, 1, c, { cima: 1 });
      capa(p, CURTO, 2, c, { cima: 2, filtro: (x, y, z) => acaso(x, y, z) < 0.3 });
      for (let x = 0; x < w; x++) if (acaso(x, 9, d) < 0.55) p.cabelo(x, 9, d, c(x, 9, d));
      franja(p, 10, c);
    },
  },
  {
    id: 'undercut', nome: 'Undercut', categoria: 'Curtos', epoca: 'moderno',
    pintar(p) {
      const { w, d } = p.m.cabeca;
      const c = tom(p);
      capa(p, CURTO, 0, ralo(p));
      capa(p, linha(10, 10, 10, 9), 1, c, { cima: 2 });
      franja(p, 10, c, 0, Math.floor(w * 0.6));
      for (let x = 0; x < 4; x++) p.cabelo(x, 9, d, c(x, 9, d));
    },
  },

  // ——— médios ———
  {
    id: 'chanel', nome: 'Chanel', categoria: 'Médios', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const c = tom(p);
      capa(p, linha(10, 7, 1, 1), 1, c, { cima: 1 });
      lados(p, 1, 9, c);
      lados(p, 1, 2, c, 2);
    },
  },
  {
    id: 'repartido', nome: 'Repartido ao meio', categoria: 'Médios', epoca: 'atemporal',
    pintar(p) {
      const { w, h } = p.m.cabeca;
      const t = tom(p), risca = misturar(p.v.corCabelo, p.v.corPele, 0.6);
      const c: Cor = (x, y, z) => ((x === w / 2 - 1 || x === w / 2) && y >= h && z >= 5 ? risca : t(x, y, z));
      capa(p, linha(10, 7, 2, 0), 1, c, { cima: 1 });
      lados(p, -2, 9, t);
      costas(p, -3, t);
    },
  },
  {
    id: 'ondulado_medio', nome: 'Ondulado', categoria: 'Médios', epoca: 'atemporal',
    pintar(p) {
      const { w } = p.m.cabeca;
      const c = tom(p);
      capa(p, linha(10, 7, 2, 0), 1, c, { cima: 1 });
      lados(p, -2, 9, c);
      costas(p, -4, c, { pontas: true });
      // as ondas: a cada três fileiras o cabelo se abre mais um voxel
      for (let y = -2; y < 8; y++)
        if ((y + 30) % 3 === 0) for (let z = 0; z < 9; z++) p.cabelo(-2, y, z, c(-2, y, z)).cabelo(w + 1, y, z, c(w + 1, y, z));
    },
  },
  {
    id: 'mullet', nome: 'Mullet', categoria: 'Médios', epoca: 'moderno',
    pintar(p) {
      const c = tom(p);
      capa(p, linha(10, 8, 7, 0), 1, c, { cima: 1 });
      costas(p, -5, c, { largura: 10, pontas: true });
    },
  },

  // ——— longos ———
  {
    id: 'liso_solto', nome: 'Liso solto', categoria: 'Longos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const c = tom(p);
      capa(p, linha(10, 7, 3, 0), 1, c, { cima: 1 });
      lados(p, -2, 9, c);
      costas(p, -10, c);
    },
  },
  {
    id: 'longo_ondulado', nome: 'Longo ondulado', categoria: 'Longos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const { w } = p.m.cabeca;
      const c = tom(p);
      capa(p, linha(10, 7, 3, 0), 1, c, { cima: 1 });
      lados(p, -2, 9, c);
      costas(p, -10, c, { pontas: true });
      for (let y = -9; y < 8; y++) {
        if ((y + 40) % 4 >= 2) continue;
        if (y >= -2) for (let z = 0; z < 9; z++) p.cabelo(-2, y, z, c(-2, y, z)).cabelo(w + 1, y, z, c(w + 1, y, z));
        for (let x = -1; x <= w; x++) p.cabelo(x, y, -3, c(x, y, -3));
      }
    },
  },
  {
    id: 'longo_franja', nome: 'Longo com franja', categoria: 'Longos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const c = tom(p);
      capa(p, linha(10, 7, 3, 0), 1, c, { cima: 1 });
      lados(p, -2, 9, c);
      costas(p, -10, c);
      franja(p, 9, c);
    },
  },
  {
    id: 'meio_preso', nome: 'Meio preso', categoria: 'Longos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const { w } = p.m.cabeca;
      const c = tom(p);
      capa(p, linha(10, 8, 4, 0), 1, c, { cima: 1 });
      costas(p, -9, c);
      bola(p, [w / 2, 9.5, -2], [2.2, 2, 1.6], c);
      caixa(p, w / 2 - 1, 8, -1, 2, 1, 1, () => sombra(p.v.corCabelo, 0.4));
    },
  },

  // ——— cacheados e crespos ———
  {
    id: 'cachos_curtos', nome: 'Cachos curtos', categoria: 'Cacheados e crespos', epoca: 'atemporal',
    pintar(p) {
      const c = tom(p);
      capa(p, CURTO, 1, c, { cima: 1 });
      capa(p, CURTO, 2, c, { cima: 2, filtro: (x, y, z) => acaso(x, y, z) < 0.45 });
    },
  },
  {
    id: 'cachos_longos', nome: 'Cachos longos', categoria: 'Cacheados e crespos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const { w } = p.m.cabeca;
      const c = tom(p);
      capa(p, linha(10, 7, 2, 0), 2, c, { cima: 2, filtro: (x, y, z) => acaso(x, y, z) < 0.75 });
      lados(p, -2, 8, c, 2);
      bola(p, [w / 2, -1, -1], [8, 7, 3], c, (_x, y, z) => z <= -1 || (y >= 0 && z <= 3));
    },
  },
  {
    id: 'black_power', nome: 'Black power', categoria: 'Cacheados e crespos', epoca: 'atemporal',
    pintar(p) {
      const { w, h, d } = p.m.cabeca;
      const c = tom(p);
      capa(p, linha(10, 7, 4, 2), 0, c);
      // a coroa redonda, deixando o rosto livre
      bola(p, [w / 2, h - 1, d / 2 - 1], [10.5, 9, 10], c, (x, y, z) => !(z >= d - 4 && y < 10 && x >= -1 && x <= w));
    },
  },
  {
    id: 'twists', nome: 'Twists', categoria: 'Cacheados e crespos', epoca: 'moderno',
    pintar(p) {
      capa(p, CURTO, 1, tom(p), { cima: 1, filtro: (x, y, z) => y < p.m.cabeca.h + 1 || acaso(x, y, z) < 0.6 });
      fios(p, 0, 2);
    },
  },
  {
    id: 'dreads', nome: 'Dreads', categoria: 'Cacheados e crespos', epoca: 'atemporal',
    pintar(p) {
      capa(p, CURTO, 1, tom(p), { cima: 1 });
      fios(p, -8, -2);
    },
  },

  // ——— presos ———
  {
    id: 'rabo_cavalo', nome: 'Rabo de cavalo', categoria: 'Presos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const { w } = p.m.cabeca;
      const c = tom(p);
      capa(p, PRESO, 1, c, { cima: 1 });
      caixa(p, w / 2 - 2, 7, -2, 4, 2, 1, () => sombra(p.v.corCabelo, 0.45)); // o elástico
      for (let y = 8; y >= -6; y--) {
        const [a, b] = y > 0 ? [-2, 2] : y > -5 ? [-1, 1] : [-1, 0];
        const z = y > 4 ? -3 : -2;
        for (let x = w / 2 + a; x < w / 2 + b + (y > -5 ? 0 : 1); x++) p.cabelo(x, y, z, c(x, y, z)).cabelo(x, y, z - 1, c(x, y, z - 1));
      }
    },
  },
  {
    id: 'coque_alto', nome: 'Coque alto', categoria: 'Presos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const { w, h, d } = p.m.cabeca;
      const c = tom(p);
      capa(p, PRESO, 1, c, { cima: 1 });
      bola(p, [w / 2, h + 3, d / 2 - 1], [3, 2.6, 3], c);
    },
  },
  {
    id: 'coque_baixo', nome: 'Coque baixo', categoria: 'Presos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const { w } = p.m.cabeca;
      const c = tom(p);
      capa(p, PRESO, 1, c, { cima: 1 });
      bola(p, [w / 2, 5, -2.5], [3.2, 2.8, 2.2], c);
    },
  },
  {
    id: 'tranca', nome: 'Trança', categoria: 'Presos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const { w } = p.m.cabeca;
      capa(p, PRESO, 1, tom(p), { cima: 1 });
      tranca(p, w / 2 - 2, -3, 6, -13, 0xb8333a);
    },
  },
  {
    id: 'duas_trancas', nome: 'Duas tranças', categoria: 'Presos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const { w, h } = p.m.cabeca;
      const t = tom(p), risca = misturar(p.v.corCabelo, p.v.corPele, 0.6);
      capa(p, PRESO, 1, (x, y, z) => ((x === w / 2 - 1 || x === w / 2) && y >= h ? risca : t(x, y, z)), { cima: 1 });
      tranca(p, 0, -3, 6, -10, 0xb8333a);
      tranca(p, w - 4, -3, 6, -10, 0xb8333a);
    },
  },
  {
    id: 'maria_chiquinha', nome: 'Maria-chiquinha', categoria: 'Presos', epoca: 'atemporal', sugerido: 'f',
    pintar(p) {
      const { w } = p.m.cabeca;
      const c = tom(p), laco = 0xb8333a;
      capa(p, PRESO, 1, c, { cima: 1 });
      for (const lado of [-1, 1]) {
        const x0 = lado < 0 ? -2 : w + 1; // o laço, colado à cabeça
        caixa(p, x0, 8, 3, 1, 2, 2, () => laco);
        for (let k = 0; k < 9; k++) {
          const y = 8 - k, sai = 1 + Math.floor(k / 3);
          for (let g = 0; g < 2; g++) {
            const x = lado < 0 ? x0 - sai - g : x0 + sai + g;
            for (let z = 2; z < 5 + (k < 6 ? 1 : 0); z++) p.cabelo(x, y, z, c(x, y, z));
          }
        }
      }
    },
  },
];
