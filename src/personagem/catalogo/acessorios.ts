import { Mat } from '../Pintura';
import { FIXAS } from './cores';
import type { DefPeca } from './tipos';

export const ACESSORIOS: DefPeca[] = [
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
];
