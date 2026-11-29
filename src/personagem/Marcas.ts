import { misturar } from './cor';
import { Mat, type Pintura } from './Pintura';
import type { AreaSardas, Marca, Parte, TipoMarca } from './tipos';

/** A cor de cada marca sobre a pele. */
export function corDaMarca(tipo: TipoMarca, pele: number) {
  switch (tipo) {
    case 'pinta':
      return misturar(pele, 0x2a160c, 0.55);
    case 'sinal':
      return misturar(pele, 0x6a3a1e, 0.3);
    case 'cicatriz':
      return misturar(pele, 0xf0c8c0, 0.35);
    case 'estigma':
      return misturar(pele, 0x7a0e12, 0.8);
  }
}

/** Quanto da área as sardas cobrem, por intensidade (0 a 3). */
const DENSIDADE = [0, 0.1, 0.2, 0.32];

/** Um número de 0 a 1 fixo para cada voxel (as sardas ficam sempre no mesmo lugar). */
function acaso(x: number, y: number, z: number, lado: number) {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + lado * 19.3) * 43758.5453;
  return h - Math.floor(h);
}

/** Onde as sardas caem em cada parte, conforme a área escolhida. */
function areaDasSardas(p: Pintura, area: AreaSardas): ((x: number, y: number, z: number) => boolean) | null {
  const { w, d } = p.m.cabeca;
  if (p.parte === 'cabeca') {
    if (area === 'nariz') return (x, y, z) => z === d - 1 && y >= 3 && y <= 5 && x >= 1 && x <= w - 2;
    return (x, y, z) => (z === d - 1 && y >= 1 && y <= 9) || ((x === 0 || x === w - 1) && z >= d / 2 && y >= 2 && y <= 8);
  }
  if (area !== 'rostoBracos') return null;
  if (p.ehBraco) return () => true;
  // os ombros e o colo, que aparecem com regata e decote
  if (p.parte === 'tronco') return (_x, y) => y >= p.m.tronco.corpo - 3;
  return null;
}

/**
 * Pinta as sardas e as marcas da identidade que caem nesta parte, só onde a pele aparece (não nos olhos, na boca ou
 * na barba). Vem depois do rosto e antes das roupas, que as cobrem.
 */
export function marcar(p: Pintura) {
  const { sardas, areaSardas, pontos } = p.v.id.marcas;
  const pele = (x: number, y: number, z: number) => p.g.ehCorpo(x, y, z) && p.g.matEm(x, y, z) === Mat.Pele;
  const area = sardas ? areaDasSardas(p, areaSardas) : null;
  if (area) {
    const cor = misturar(p.v.corPele, 0x6a2e12, 0.5);
    const dens = DENSIDADE[sardas];
    p.cobrir(cor, Mat.Pele, (x, y, z) => pele(x, y, z) && area(x, y, z) && acaso(x, y, z, p.lado) < dens);
  }
  for (const mk of pontos) {
    if (mk.parte !== p.parte || !pele(mk.x, mk.y, mk.z)) continue;
    p.ponto(mk.x, mk.y, mk.z, corDaMarca(mk.tipo, p.v.corPele), Mat.Liso);
  }
}

/** As partes em que se pode pôr marca com o pincel. */
export const PARTES_MARCAVEIS: Parte[] = ['cabeca', 'tronco', 'bracoE', 'bracoD', 'coxaE', 'coxaD', 'canelaE', 'canelaD'];

/** A marca que já está no voxel, se houver. */
export const marcaEm = (pontos: Marca[], a: { parte: Parte; x: number; y: number; z: number }) =>
  pontos.findIndex((m) => m.parte === a.parte && m.x === a.x && m.y === a.y && m.z === a.z);
