import { Modelo, variar } from '../voxel/Modelo';
import type { Medidas } from './Medidas';
import type { Parte } from './tipos';
import type { Visual } from './Identidade';

/** O material de um voxel: só muda quanto a cor varia de um voxel ao vizinho (a textura). */
export enum Mat {
  Pele,
  Tecido,
  Couro,
  Metal,
  Cabelo,
  Liso,
}
const TEXTURA: Record<Mat, number> = {
  [Mat.Pele]: 0.02,
  [Mat.Tecido]: 0.035,
  [Mat.Couro]: 0.05,
  [Mat.Metal]: 0,
  [Mat.Cabelo]: 0.03,
  [Mat.Liso]: 0,
};

/** Nas cores escuras a mesma variação de brilho pesa mais (o preto vira chuvisco): ela diminui com o brilho. */
function pesoDaTextura(hex: number) {
  const l = (((hex >> 16) & 255) + ((hex >> 8) & 255) + (hex & 255)) / 765;
  return Math.max(0.05, Math.min(1, (l / 0.4) ** 2));
}

const B = 256, OFS = 128;
const chave = (x: number, y: number, z: number) => ((x + OFS) * B + (y + OFS)) * B + (z + OFS);
const coords = (k: number): [number, number, number] => {
  const z = (k % B) - OFS, r = Math.floor(k / B);
  return [Math.floor(r / B) - OFS, (r % B) - OFS, z];
};

/** Bit de célula do corpo (pele por baixo da roupa). */
const CORPO = 1 << 8;

/** Os voxels de uma parte, com a cor, o material e se ela é corpo (a pele, mesmo coberta) ou acréscimo. */
export class Grade {
  readonly cor = new Map<number, number>();
  readonly info = new Map<number, number>();

  pontoCru(x: number, y: number, z: number, hex: number, mat: Mat, corpo = false) {
    const k = chave(x, y, z);
    this.cor.set(k, hex);
    this.info.set(k, mat | (corpo ? CORPO : 0));
  }
  apagar(x: number, y: number, z: number) {
    const k = chave(x, y, z);
    this.cor.delete(k);
    this.info.delete(k);
  }
  tem(x: number, y: number, z: number) {
    return this.cor.has(chave(x, y, z));
  }
  corEm(x: number, y: number, z: number) {
    return this.cor.get(chave(x, y, z)) ?? null;
  }
  ehCorpo(x: number, y: number, z: number) {
    return ((this.info.get(chave(x, y, z)) ?? 0) & CORPO) !== 0;
  }
  matEm(x: number, y: number, z: number): Mat | null {
    const i = this.info.get(chave(x, y, z));
    return i === undefined ? null : ((i & 0xff) as Mat);
  }
  /** Percorre as células (cópia: pode mexer na grade durante a volta). */
  cada(f: (x: number, y: number, z: number, cor: number, mat: Mat, corpo: boolean) => void) {
    for (const [k, c] of [...this.cor]) {
      const [x, y, z] = coords(k);
      const i = this.info.get(k)!;
      f(x, y, z, c, (i & 0xff) as Mat, (i & CORPO) !== 0);
    }
  }
  get vazia() {
    return this.cor.size === 0;
  }
  modelo() {
    const m = new Modelo();
    this.cada((x, y, z, c, mat) => m.ponto(x, y, z, TEXTURA[mat] ? variar(c, x, y, z, TEXTURA[mat] * pesoDaTextura(c)) : c));
    return m;
  }
}

type Cor = number | ((x: number, y: number, z: number) => number | null);

/**
 * O pincel que as peças, os cabelos e o rosto usam para desenhar numa parte. As coordenadas são as da parte (ver
 * `Medidas`). Desenhar por cima de um voxel troca a cor; `cobrir` só pinta o corpo (roupa justa, meia) e `casca`
 * acrescenta uma camada de um voxel em volta do que já existe (moletom, jaqueta, capa).
 */
export class Pintura {
  constructor(
    readonly parte: Parte,
    readonly m: Medidas,
    readonly v: Visual,
    readonly g: Grade,
    /** Acima de que altura da cabeça o cabelo não aparece (o chapéu cobre). */
    readonly corteCabelo: number,
  ) {}

  /** −1 para as partes da esquerda (x negativo do corpo), +1 da direita, 0 no meio. */
  get lado(): -1 | 0 | 1 {
    return this.parte.endsWith('E') ? -1 : this.parte.endsWith('D') ? 1 : 0;
  }
  get ehPerna() {
    return this.parte === 'coxaE' || this.parte === 'coxaD' || this.parte === 'canelaE' || this.parte === 'canelaD';
  }
  get ehCoxa() {
    return this.parte === 'coxaE' || this.parte === 'coxaD';
  }
  get ehCanela() {
    return this.parte === 'canelaE' || this.parte === 'canelaD';
  }
  get ehBraco() {
    return this.parte === 'bracoE' || this.parte === 'bracoD';
  }

  ponto(x: number, y: number, z: number, cor: Cor, mat: Mat = Mat.Tecido) {
    const hex = typeof cor === 'function' ? cor(x, y, z) : cor;
    if (hex === null) return this;
    const corpo = this.g.ehCorpo(x, y, z);
    this.g.pontoCru(x, y, z, hex, mat, corpo);
    return this;
  }

  caixa(x: number, y: number, z: number, w: number, h: number, d: number, cor: Cor, mat: Mat = Mat.Tecido) {
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++) this.ponto(i, j, k, cor, mat);
    return this;
  }

  apagar(x: number, y: number, z: number) {
    this.g.apagar(x, y, z);
    return this;
  }

  /** Cabelo: respeita o corte do chapéu. */
  cabelo(x: number, y: number, z: number, cor: Cor = this.v.corCabelo) {
    if (y >= this.corteCabelo) return this;
    return this.ponto(x, y, z, cor, Mat.Cabelo);
  }

  /** Pinta as células do corpo que passam no filtro (a roupa justa por cima da pele). */
  cobrir(cor: Cor, mat: Mat = Mat.Tecido, filtro: (x: number, y: number, z: number) => boolean = () => true) {
    this.g.cada((x, y, z, _c, _m, corpo) => {
      if (corpo && filtro(x, y, z)) this.ponto(x, y, z, cor, mat);
    });
    return this;
  }

  /**
   * Acrescenta uma camada de `espessura` voxels em volta do que já existe, nos lados, na frente e atrás (não em cima
   * nem embaixo), onde o filtro deixar.
   */
  casca(cor: Cor, mat: Mat = Mat.Tecido, filtro: (x: number, y: number, z: number) => boolean = () => true, espessura = 1) {
    for (let n = 0; n < espessura; n++) {
      const novos: [number, number, number][] = [];
      this.g.cada((x, y, z) => {
        for (let dx = -1; dx <= 1; dx++)
          for (let dz = -1; dz <= 1; dz++) {
            const a = x + dx, c = z + dz;
            if ((dx || dz) && !this.g.tem(a, y, c) && filtro(a, y, c)) novos.push([a, y, c]);
          }
      });
      for (const [x, y, z] of novos) if (!this.g.tem(x, y, z)) this.ponto(x, y, z, cor, mat);
    }
    return this;
  }

  /**
   * Para portar desenhos na escala antiga (o voxel de 8,5 cm): cada voxel grosso vira um bloco 2 × 2 × 2.
   */
  readonly grosso = {
    ponto: (x: number, y: number, z: number, cor: number | null, mat: Mat = Mat.Tecido) => {
      if (cor === null) {
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) this.apagar(2 * x + i, 2 * y + j, 2 * z + k);
      } else this.caixa(2 * x, 2 * y, 2 * z, 2, 2, 2, cor, mat);
      return this.grosso;
    },
    caixa: (x: number, y: number, z: number, w: number, h: number, d: number, cor: number | null, mat: Mat = Mat.Tecido) => {
      for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++) this.grosso.ponto(i, j, k, cor, mat);
      return this.grosso;
    },
  };
}
