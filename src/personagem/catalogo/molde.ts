/**
 * Moldes: os pedaços com que as peças se desenham, sempre relativos às `Medidas` (o mesmo molde veste o corpo
 * masculino e o feminino, magro ou forte, alto ou baixo).
 */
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
