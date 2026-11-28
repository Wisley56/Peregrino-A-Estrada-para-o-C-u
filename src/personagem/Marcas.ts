import { misturar } from './cor';
import { Mat, type Pintura } from './Pintura';
import type { TipoMarca } from './tipos';

/** A cor de cada marca sobre a pele. */
export function corDaMarca(tipo: TipoMarca, pele: number) {
  switch (tipo) {
    case 'pinta':
      return misturar(pele, 0x2a160c, 0.55);
    case 'sinal':
      return misturar(pele, 0x6a3a1e, 0.3);
    case 'cicatriz':
      return misturar(pele, 0xf0c8c0, 0.35);
  }
}

/** Pinta as marcas da identidade que caem nesta parte; só sobre a pele (a roupa pintada depois as cobre). */
export function marcar(p: Pintura) {
  for (const mk of p.v.id.marcas.pontos) {
    if (mk.parte !== p.parte || !p.g.ehCorpo(mk.x, mk.y, mk.z)) continue;
    p.ponto(mk.x, mk.y, mk.z, corDaMarca(mk.tipo, p.v.corPele), Mat.Liso);
  }
}
