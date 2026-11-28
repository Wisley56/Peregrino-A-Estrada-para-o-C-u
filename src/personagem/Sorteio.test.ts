import { describe, expect, it } from 'vitest';
import { peca } from './catalogo';
import { identidadePadrao, normalizar } from './Identidade';
import { sortear } from './Sorteio';

/** Gerador determinístico (mulberry32), para o teste dar sempre o mesmo resultado. */
function semente(n: number) {
  let a = n;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Sorteio', () => {
  it('dá sempre uma identidade válida, sem mexer no nome nem no corpo', () => {
    for (const g of ['m', 'f'] as const)
      for (let i = 0; i < 200; i++) {
        const base = { ...identidadePadrao(g), nome: 'Rute' };
        const id = sortear(base, ['corpo', 'rosto', 'marcas', 'cabelo', 'roupas', 'acessorios'], semente(i));
        expect(id.nome).toBe('Rute');
        expect(id.genero).toBe(g);
        expect(normalizar(id)).toEqual(id);
        expect(id.pecas.tronco).toBeDefined();
        expect(id.pecas.pes).toBeDefined();
        if (!peca(id.pecas.tronco!.id)!.ocupa?.includes('pernas')) expect(id.pecas.pernas).toBeDefined();
      }
  });

  it('sorteia só a parte pedida', () => {
    const base = identidadePadrao('f');
    const id = sortear(base, ['cabelo'], semente(7));
    expect(id.pecas).toEqual(base.pecas);
    expect(id.rosto).toEqual(base.rosto);
    expect(id.pele).toBe(base.pele);
  });
});
