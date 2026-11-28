import { describe, expect, it } from 'vitest';
import { copiar, identidadePadrao, normalizar } from '../Identidade';
import { cabelo, peca } from './index';
import { VISUAIS, aplicarVisual } from './visuais';

describe('Visuais prontos', () => {
  it('só usam peças e cabelos que existem, no encaixe certo, e sobrevivem ao normalizar', () => {
    for (const g of ['m', 'f'] as const)
      for (const v of VISUAIS) {
        for (const [e, x] of Object.entries(v.pecas(g))) {
          const id = typeof x === 'string' ? x : x[0];
          expect(peca(id)?.encaixe, `${v.id}: ${id}`).toBe(e);
        }
        for (const c of Object.values(v.cabelo ?? {})) expect(cabelo(c), `${v.id}: ${c}`).toBeDefined();
        const id = copiar(identidadePadrao(g));
        aplicarVisual(id, v);
        const n = normalizar(id);
        expect(n.pecas, v.id).toEqual(id.pecas);
        expect(n.nome).toBe(identidadePadrao(g).nome);
      }
  });
});
