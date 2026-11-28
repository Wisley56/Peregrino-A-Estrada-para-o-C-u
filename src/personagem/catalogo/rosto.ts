import { misturar } from '../cor';
import { Mat } from '../Pintura';
import type { Pintura } from '../Pintura';
import type { OpcaoRosto } from './tipos';

/** O tom de sombra da pele (rugas, nariz). */
export const sombraPele = (p: Pintura) => misturar(p.v.corPele, 0x2a1a12, 0.22);
const labios = (p: Pintura) => p.v.id.rosto.corLabios ?? misturar(p.v.corPele, 0xb84a4a, 0.35);
const olho = (p: Pintura) => p.v.id.rosto.corOlhos;

export const FORMATOS: OpcaoRosto[] = [{ id: 'quadrado', nome: 'Quadrado', pintar() {} }];

export const OLHOS: OpcaoRosto[] = [
  {
    id: 'simples', nome: 'Simples',
    pintar(p) {
      p.grosso.ponto(1, 2, 5, olho(p), Mat.Liso).ponto(4, 2, 5, olho(p), Mat.Liso);
    },
  },
  {
    id: 'altos', nome: 'Altos',
    pintar(p) {
      p.grosso.caixa(1, 2, 5, 1, 2, 1, olho(p), Mat.Liso).caixa(4, 2, 5, 1, 2, 1, olho(p), Mat.Liso);
    },
  },
];

export const SOBRANCELHAS: OpcaoRosto[] = [{ id: 'nenhuma', nome: 'Nenhuma', pintar() {} }];

export const NARIZES: OpcaoRosto[] = [
  { id: 'reto', nome: 'Reto', pintar: (p) => void p.grosso.caixa(2, 1, 6, 2, 1, 1, sombraPele(p), Mat.Pele) },
];

export const BOCAS: OpcaoRosto[] = [
  { id: 'neutra', nome: 'Neutra', pintar() {} },
  { id: 'labios', nome: 'Lábios', pintar: (p) => void p.grosso.caixa(2, 0, 5, 2, 1, 1, labios(p), Mat.Pele) },
];

export const ORELHAS: OpcaoRosto[] = [{ id: 'escondidas', nome: 'Escondidas', pintar() {} }];

/** "Com o caminho": nada no jovem, barba por fazer no adulto e cheia no idoso (o padrão antigo dos homens). */
export const BARBAS: OpcaoRosto[] = [
  { id: 'nenhuma', nome: 'Nenhuma', pintar() {} },
  {
    id: 'caminho', nome: 'Cresce com o caminho',
    pintar(p) {
      if (p.v.idade === 'idoso') p.grosso.caixa(0, -1, 4, 6, 2, 2, p.v.corPelos, Mat.Cabelo).caixa(1, -2, 5, 4, 1, 1, p.v.corPelos, Mat.Cabelo);
      else if (p.v.idade === 'adulto') p.grosso.caixa(1, 0, 5, 4, 1, 1, misturar(p.v.corPelos, p.v.corPele, 0.4), Mat.Pele);
    },
  },
];

export const BIGODES: OpcaoRosto[] = [{ id: 'nenhum', nome: 'Nenhum', pintar() {} }];

/** As rugas que a idade traz, por cima de qualquer rosto. */
export function envelhecer(p: Pintura) {
  if (p.v.idade !== 'idoso') return;
  const s = sombraPele(p);
  p.grosso.caixa(1, 4, 5, 4, 1, 1, s, Mat.Pele);
  p.grosso.ponto(0, 2, 5, s, Mat.Pele).ponto(5, 2, 5, s, Mat.Pele);
}
