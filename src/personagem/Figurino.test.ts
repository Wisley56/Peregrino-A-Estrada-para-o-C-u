import { describe, expect, it } from 'vitest';
import { cabelo, peca } from './catalogo';
import { figurinoDoPovo, identidadeDoFigurino, montarFigurino, type Acessorio, type Figurino, type Penteado, type Traje } from './Figurino';

const PENTEADOS: Penteado[] = ['curto', 'longo', 'coque', 'tranca', 'calvo', 'tonsura', 'veu', 'capuz'];
const TRAJES: Traje[] = ['tunica', 'vestido', 'trapos', 'manto_rico', 'habito', 'avental'];
const ACESSORIOS: (Acessorio | undefined)[] = [undefined, 'cajado', 'cesto', 'muleta', 'bolsa', 'pao', 'livro', 'guarda_chuva'];

const base: Figurino = { genero: 'm', idade: 'adulto', pele: 0xc8956a, penteado: 'curto', corCabelo: 0x3b2618, traje: 'tunica', cor: 0x8a7a5a };

describe('Figurino', { timeout: 60_000 }, () => {
  it('a mesma semente dá sempre a mesma pessoa, e sementes diferentes variam', () => {
    expect(figurinoDoPovo(42, 'povo')).toEqual(figurinoDoPovo(42, 'povo'));
    expect(identidadeDoFigurino(figurinoDoPovo(42))).toEqual(identidadeDoFigurino(figurinoDoPovo(42)));
    const distintos = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(figurinoDoPovo(i))));
    expect(distintos.size).toBeGreaterThan(25);
  });

  it('o gênero e a idade pedidos valem antes do sorteio: homem sem véu nem trança, criança sem barba nem calva', () => {
    for (let s = 0; s < 200; s++) {
      const h = figurinoDoPovo(s, 'pobre', { genero: 'm' });
      expect(['longo', 'coque', 'tranca', 'veu']).not.toContain(h.penteado);
      const m = figurinoDoPovo(s, 'povo', { genero: 'f' });
      expect(m.barba).toBeUndefined();
      expect(['curto', 'calvo', 'capuz']).not.toContain(m.penteado);
      const c = figurinoDoPovo(s, 'povo', { genero: 'm', idade: 'crianca' });
      expect(c.idade).toBe('crianca');
      expect(c.barba).toBeUndefined();
      expect(['calvo', 'capuz']).not.toContain(c.penteado);
    }
    // o que vem fixo fica, até o `undefined` (tirar o acessório sorteado)
    expect(figurinoDoPovo(7, 'pobre', { acessorio: undefined }).acessorio).toBeUndefined();
  });

  it('a gente do povo só veste peças que existem, e nada de santo', () => {
    for (let s = 0; s < 120; s++)
      for (const tipo of ['pobre', 'povo', 'rico'] as const) {
        const id = identidadeDoFigurino(figurinoDoPovo(s, tipo));
        expect(cabelo(id.cabelo.id)).toBeDefined();
        for (const p of Object.values(id.pecas)) {
          const def = peca(p!.id);
          expect(def, p!.id).toBeDefined();
          expect(def!.soNpc).toBeFalsy();
          expect(p!.cores).toHaveLength(def!.cores.length);
        }
      }
  });

  it('toda combinação de penteado, traje e acessório vira uma identidade válida', () => {
    for (const genero of ['m', 'f'] as const)
      for (const idade of ['crianca', 'adulto', 'idoso'] as const)
        for (const penteado of PENTEADOS)
          for (const traje of TRAJES)
            for (const acessorio of ACESSORIOS) {
              const id = identidadeDoFigurino({ ...base, genero, idade, penteado, traje, acessorio, halo: traje === 'habito' });
              expect(cabelo(id.cabelo.id)).toBeDefined();
              for (const [e, p] of Object.entries(id.pecas)) expect(peca(p!.id)?.encaixe, `${traje}/${acessorio}: ${p!.id}`).toBe(e);
            }
  });

  it('cada traje e cada objeto de mão monta no corpo adulto e no de criança', () => {
    for (const idade of ['crianca', 'adulto'] as const) {
      for (const traje of TRAJES) for (const genero of ['m', 'f'] as const) expect(() => montarFigurino({ ...base, idade, genero, traje })).not.toThrow();
      for (const acessorio of ACESSORIOS) {
        const h = montarFigurino({ ...base, idade, acessorio, penteado: 'veu', halo: true });
        expect(h.maoOcupada).toBe(!acessorio ? undefined : ['cajado', 'muleta', 'guarda_chuva'].includes(acessorio) ? 'd' : 'e');
      }
    }
    expect(montarFigurino({ ...base, chapeu: { id: 'chapeu_feltro' } }).juntas).toBeDefined();
  });
});
