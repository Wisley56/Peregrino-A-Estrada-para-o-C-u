/**
 * Moldes: os pedaços com que as peças se desenham, sempre relativos às `Medidas` (o mesmo molde veste o corpo
 * masculino e o feminino, magro ou forte, alto ou baixo).
 */
import { misturar } from '../cor';
import { Mat, type Pintura } from '../Pintura';

type Cor = number | ((x: number, y: number, z: number) => number | null);

export const fileira = (p: Pintura, y: number) => {
  const f = p.m.tronco.fileiras;
  return f[Math.max(0, Math.min(f.length - 1, y))];
};

/** O meio do tronco em x (entre dois voxels, quando a largura é par). */
export const meioX = (p: Pintura) => p.m.tronco.w / 2;

/** O z do voxel mais à frente (ou mais atrás) na coluna (x, y), ou null se não há nada. */
export function frente(p: Pintura, x: number, y: number) {
  for (let z = 40; z >= -40; z--) if (p.g.tem(x, y, z)) return z;
  return null;
}
export function tras(p: Pintura, x: number, y: number) {
  for (let z = -40; z <= 40; z++) if (p.g.tem(x, y, z)) return z;
  return null;
}

/** Pinta o corpo do tronco entre as fileiras `de` e `ate` (camisa, túnica, regata). */
export function corpete(p: Pintura, cor: Cor, de = 0, ate = p.m.tronco.corpo, mat = Mat.Tecido) {
  if (p.parte === 'tronco') p.cobrir(cor, mat, (_x, y) => y >= de && y < ate);
}

export type Manga = 'longa' | 'tres4' | 'curta' | 'cava';

/** Onde a manga começa (y no braço): abaixo dali, a pele. */
export function inicioDaManga(p: Pintura, tipo: Manga) {
  const { comp, mao } = p.m.braco;
  switch (tipo) {
    case 'longa':
      return mao;
    case 'tres4':
      return mao + Math.round((comp - mao) * 0.4);
    case 'curta':
      return comp - 5;
    case 'cava':
      return comp - 1;
  }
}

export function manga(p: Pintura, cor: Cor, tipo: Manga = 'longa', mat = Mat.Tecido) {
  if (p.ehBraco) p.cobrir(cor, mat, (_x, y) => y >= inicioDaManga(p, tipo));
}

/** Uma faixa na ponta da manga (punho, galão). */
export function punho(p: Pintura, cor: Cor, tipo: Manga = 'longa', altura = 1, mat = Mat.Tecido) {
  if (!p.ehBraco) return;
  const y0 = inicioDaManga(p, tipo);
  recolorir(p, cor, (_x, y) => y >= y0 && y < y0 + altura, mat);
}

/** Troca a cor de tudo o que já existe onde o filtro deixar (corpo ou acréscimo). */
export function recolorir(p: Pintura, cor: Cor, filtro: (x: number, y: number, z: number) => boolean, mat = Mat.Tecido) {
  p.g.cada((x, y, z) => {
    if (filtro(x, y, z)) p.ponto(x, y, z, cor, mat);
  });
}

/** Uma faixa horizontal em volta do tronco (cinto, cordão, galão). */
export function cinto(p: Pintura, cor: Cor, y: number, altura = 1, mat = Mat.Couro) {
  if (p.parte === 'tronco') recolorir(p, cor, (_x, yy) => yy >= y && yy < y + altura, mat);
}

/**
 * A parte de baixo que cai do quadril (saia, barra da túnica, vestido), de y = −1 até y = −`ate`. `folga` é quanto
 * ela sai do quadril e `roda` quanto ela se abre até a barra.
 */
export function saia(
  p: Pintura,
  cor: Cor,
  ate: number,
  o: { folga?: number; roda?: number; barra?: number; alturaBarra?: number; mat?: Mat } = {},
) {
  if (p.parte !== 'tronco') return;
  const f0 = fileira(p, 0);
  const folga = o.folga ?? 0, roda = o.roda ?? 0, mat = o.mat ?? Mat.Tecido;
  for (let k = 1; k <= ate; k++) {
    const e = folga + Math.floor((roda * k) / ate);
    const naBarra = o.barra !== undefined && k > ate - (o.alturaBarra ?? 1);
    p.caixa(f0.x0 - e, -k, f0.z0 - e, f0.x1 - f0.x0 + 1 + 2 * e, 1, f0.z1 - f0.z0 + 1 + 2 * e, naBarra ? o.barra! : cor, mat);
  }
}

/** Quantas fileiras abaixo do quadril ficam a uma fração da perna (1 = até o chão). */
export const abaixoDoQuadril = (p: Pintura, fracao: number) => Math.max(1, Math.round((p.m.perna.coxa + p.m.perna.canela) * fracao));

/** Uma camada de um voxel por fora do tronco, entre as fileiras `de` e `ate` (moletom, jaqueta, capa). */
export function camada(p: Pintura, cor: Cor, de: number, ate: number, mat = Mat.Tecido) {
  if (p.parte === 'tronco') p.casca(cor, mat, (_x, y) => y >= de && y < ate);
}

export type Perna = 'longa' | 'capri' | 'bermuda' | 'curta';

/** Calça, bermuda, meia: pinta as pernas e a faixa do quadril no tronco. */
export function calca(p: Pintura, cor: Cor, tipo: Perna = 'longa', mat = Mat.Tecido) {
  const { coxa, canela, pe } = p.m.perna;
  if (p.ehCoxa) p.cobrir(cor, mat, (_x, y) => (tipo === 'curta' ? y >= coxa - 3 : true));
  if (p.ehCanela && (tipo === 'longa' || tipo === 'capri')) {
    const de = tipo === 'longa' ? pe : pe + Math.ceil((canela - pe) * 0.5);
    p.cobrir(cor, mat, (_x, y) => y >= de);
  }
  if (p.parte === 'tronco') p.cobrir(cor, mat, (_x, y) => y < 2);
}

/** O calçado: o pé inteiro e `cano` fileiras acima dele; a sola embaixo. */
export function calcado(p: Pintura, cor: Cor, cano = 0, sola?: number, mat = Mat.Couro) {
  if (!p.ehCanela) return;
  const { pe } = p.m.perna;
  p.cobrir(cor, mat, (_x, y) => y < pe + cano);
  if (sola !== undefined) p.cobrir(sola, Mat.Liso, (_x, y) => y === 0);
}

// ——— detalhes de camisa ———

/** Devolve à pele um decote em V na frente, com `fundo` fileiras abaixo dos ombros. */
export function decote(p: Pintura, fundo: number, largura = 1) {
  if (p.parte !== 'tronco') return;
  const topo = p.m.tronco.corpo, c = meioX(p);
  for (let y = topo - fundo; y < topo; y++) {
    const k = largura + (y - (topo - fundo)) / 2;
    for (let x = Math.floor(c - k); x < Math.ceil(c + k); x++) {
      const z = frente(p, x, y);
      if (z !== null && p.g.ehCorpo(x, y, z)) p.ponto(x, y, z, p.v.corPele, Mat.Pele);
    }
  }
}

/** A gola em pé em volta do pescoço (camisa, polo, jaqueta), aberta na frente. */
export function colarinho(p: Pintura, cor: Cor, mat = Mat.Tecido, aberto = true) {
  if (p.parte !== 'tronco') return;
  const y = p.m.tronco.corpo, f = fileira(p, y), c = meioX(p);
  for (let x = f.x0 - 1; x <= f.x1 + 1; x++)
    for (let z = f.z0 - 1; z <= f.z1 + 1; z++) {
      const borda = x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1;
      if (!borda || (aberto && z > f.z1 && Math.abs(x + 0.5 - c) < 1.5)) continue;
      p.ponto(x, y, z, cor, mat);
    }
}

/** Uma fileira de botões no meio da frente, de `de` até `ate` (exclusive), um a cada `passo` fileiras. */
export function botoes(p: Pintura, cor: Cor, de: number, ate: number, passo = 2, mat = Mat.Liso) {
  if (p.parte !== 'tronco') return;
  const x = Math.floor(meioX(p));
  for (let y = de; y < ate; y += passo) {
    const z = frente(p, x, y);
    if (z !== null) p.ponto(x, y, z, cor, mat);
  }
}

/** O xadrez de camisa de flanela: listras a cada 4 voxels, mais escuras onde se cruzam. */
export const xadrez = (a: number, b: number) => (x: number, y: number, z: number) => {
  const lx = (x + z + 400) % 4 === 0, ly = (y + 400) % 4 === 0;
  return lx && ly ? misturar(b, 0x000000, 0.35) : lx || ly ? b : a;
};

/** Um retângulo por fora da frente do tronco (bolso, estampa), centrado em x. */
export function naFrente(p: Pintura, cor: Cor, y: number, h: number, larg: number, sai = 0, dx = 0, mat = Mat.Tecido) {
  if (p.parte !== 'tronco') return;
  const c = meioX(p) + dx;
  for (let x = Math.round(c - larg / 2); x < Math.round(c + larg / 2); x++)
    for (let j = y; j < y + h; j++) {
      const z = frente(p, x, j);
      if (z !== null) p.ponto(x, j, z + sai, cor, mat);
    }
}

/** O capuz caído nas costas (moletom, veste). */
export function capuzNasCostas(p: Pintura, cor: Cor, mat = Mat.Tecido) {
  if (p.parte !== 'tronco') return;
  const c = meioX(p), topo = p.m.tronco.corpo;
  for (let x = Math.floor(c) - 3; x < Math.ceil(c) + 3; x++)
    for (let y = topo - 5; y < topo + 1; y++) {
      const z = tras(p, x, Math.min(y, topo - 1));
      if (z !== null) p.caixa(x, y, z - 2, 1, 1, 2, cor, mat);
    }
}

// ——— por cima ———

/**
 * Um casaco: uma camada de um voxel por fora do tronco, de `de` até os ombros, e mangas grossas. `aberto` deixa
 * duas colunas da frente sem a camada (a roupa de baixo aparece).
 */
export function casaco(p: Pintura, cor: Cor, o: { de?: number; manga?: Manga | null; aberto?: boolean; mat?: Mat } = {}) {
  const mat = o.mat ?? Mat.Tecido;
  if (p.ehBraco && o.manga !== null) {
    const y0 = inicioDaManga(p, o.manga ?? 'longa');
    p.casca(cor, mat, (_x, y) => y >= y0);
    p.cobrir(cor, mat, (_x, y) => y >= y0);
  }
  if (p.parte !== 'tronco') return;
  const c = meioX(p), meioZ = p.m.tronco.d / 2;
  const aberto = (x: number, z: number) => !!o.aberto && z > meioZ && Math.abs(x + 0.5 - c) < 1.5;
  p.casca(cor, mat, (x, y, z) => y >= (o.de ?? 0) && y < p.m.tronco.corpo && !aberto(x, z));
}

/** A barra de um casaco, abaixo do quadril (`ate` fileiras), seguindo a camada. */
export function barraDoCasaco(p: Pintura, cor: Cor, ate: number, aberto = false, mat = Mat.Tecido) {
  if (p.parte !== 'tronco') return;
  const f0 = fileira(p, 0), c = meioX(p);
  for (let k = 1; k <= ate; k++)
    for (let x = f0.x0 - 1; x <= f0.x1 + 1; x++)
      for (let z = f0.z0 - 1; z <= f0.z1 + 1; z++) {
        const borda = x < f0.x0 || x > f0.x1 || z < f0.z0 || z > f0.z1;
        if (!borda || (aberto && z > f0.z1 && Math.abs(x + 0.5 - c) < 1.5)) continue;
        p.ponto(x, -k, z, cor, mat);
      }
}

// ——— pernas ———

/** A altura de um voxel da perna acima do chão. */
export const alturaNaPerna = (p: Pintura, y: number) => (p.ehCoxa ? y + p.m.perna.canela : y);

/**
 * Pinta a parte da perna que fica debaixo de uma saia ou vestido de `ate` fileiras: ao andar, a perna que sai da saia
 * aparece na cor do pano, não nua.
 */
export function pernaSobSaia(p: Pintura, cor: Cor, ate: number, mat = Mat.Tecido) {
  if (!p.ehPerna) return;
  const chao = p.m.perna.coxa + p.m.perna.canela - ate;
  p.cobrir(cor, mat, (_x, y) => alturaNaPerna(p, y) >= chao && alturaNaPerna(p, y) >= p.m.perna.pe);
}

/** A face de fora da perna (x), para costuras, listras e bolsos laterais. */
export const ladoDeFora = (p: Pintura) => (p.lado < 0 ? 0 : p.m.perna.w - 1);
