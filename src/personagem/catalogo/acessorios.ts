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
      p.grosso.caixa(-2, 6, -2, 10, 1, 10, feltro, Mat.Couro);
      p.grosso.caixa(0, 7, 0, 6, 2, 6, feltro, Mat.Couro);
      p.grosso.caixa(2, 7, 6, 2, 2, 1, vieira, Mat.Liso);
    },
  },
];
