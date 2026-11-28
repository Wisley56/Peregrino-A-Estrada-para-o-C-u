import { describe, expect, it } from 'vitest';
import { CABELOS_V1, FIXAS, PELES_V1, ROUPAS_V1 } from './catalogo/cores';
import { peca } from './catalogo';
import { sombra } from './cor';
import { MAX_MARCAS, copiar, identidadePadrao, normalizar, visualDe } from './Identidade';

const CABELOS = ['curto', 'raspado', 'cacheado', 'crespo', 'longo', 'tranca', 'coque'];
const ROUPAS = ['tunica', 'capa', 'veste', 'faixa'];

describe('Identidade: migração do save antigo', () => {
  it('toda combinação antiga vira uma identidade válida e estável', () => {
    for (const genero of ['m', 'f'])
      for (const cabelo of CABELOS)
        for (const roupa of ROUPAS)
          for (const chapeu of [true, false]) {
            const v1 = { nome: 'Ana', genero, idade: 'jovem', pele: 2, corCabelo: 3, corRoupa: 1, cabelo, roupa, chapeu };
            const id = normalizar(v1);
            expect(id.versao).toBe(2);
            expect(normalizar(id)).toEqual(id); // normalizar de novo não muda nada
            expect(id.pele).toBe(PELES_V1[2]);
            expect(id.cabelo.cor).toBe(CABELOS_V1[3].valor);
            expect(!!id.pecas.cabeca).toBe(chapeu);
            expect(id.pecas.tronco!.cores[0]).toBe(ROUPAS_V1[1].valor);
            expect(id.pecas.pes!.id).toBe('sandalia');
            expect(id.pecas.pernas!.id).toBe(genero === 'f' ? 'saia_longa' : 'calca_linho');
            for (const p of Object.values(id.pecas)) expect(peca(p!.id)).toBeDefined();
          }
  });

  it('converte cada roupa e cada cabelo na peça certa', () => {
    const de = (roupa: string, cabelo = 'curto') => normalizar({ genero: 'm', corRoupa: 2, roupa, cabelo });
    expect(de('tunica').pecas.tronco!.id).toBe('tunica_galao');
    expect(de('veste').pecas.tronco!.id).toBe('veste_capuz');
    expect(de('faixa').pecas.tronco!.cores).toEqual([ROUPAS_V1[2].valor, FIXAS.galao]); // no barro, a estola era dourada
    const capa = de('capa');
    expect(capa.pecas.tronco!.id).toBe('tunica_simples');
    expect(capa.pecas.porCima).toEqual({ id: 'capa_santiago', cores: [sombra(ROUPAS_V1[2].valor), FIXAS.vieira] });
    expect(de('capa', 'crespo').cabelo.id).toBe('black_power');
    expect(de('capa', 'coque').cabelo.id).toBe('coque_baixo');
    expect(de('capa').rosto.barba).toBe('caminho');
    expect(normalizar({ genero: 'f' }).rosto.barba).toBe('nenhuma');
  });

  it('guarda a idade e corta o nome', () => {
    const id = normalizar({ nome: '  Bartolomeu Gusmão  ', idade: 'adulto' });
    expect(id.nome).toBe('Bartolomeu Gus');
    expect(id.idade).toBe('adulto');
  });
});

describe('Identidade: validação', () => {
  it('lixo vira a identidade padrão', () => {
    expect(normalizar(undefined)).toEqual(identidadePadrao());
    expect(normalizar('x')).toEqual(identidadePadrao());
    // sem peças, só o essencial: tronco, pernas e pés
    const f = normalizar({ versao: 2, genero: 'f' });
    expect(f.genero).toBe('f');
    expect(Object.keys(f.pecas).sort()).toEqual(['pernas', 'pes', 'tronco']);
  });

  it('itens desconhecidos caem no padrão e as cores faltantes são completadas', () => {
    const id = copiar(identidadePadrao());
    id.cabelo.id = 'não existe';
    id.rosto.olhos = 'não existe';
    id.pecas.tronco = { id: 'não existe', cores: [] };
    id.pecas.pes = { id: 'sandalia', cores: [] };
    id.pecas.olhos = { id: 'sandalia', cores: [1] }; // peça no encaixe errado
    const n = normalizar(id);
    expect(n.cabelo.id).toBe(identidadePadrao().cabelo.id);
    expect(n.rosto.olhos).toBe(identidadePadrao().rosto.olhos);
    expect(n.pecas.tronco).toEqual(identidadePadrao().pecas.tronco);
    expect(n.pecas.pes!.cores).toEqual([FIXAS.sandalia]);
    expect(n.pecas.olhos).toBeUndefined();
  });

  it('limita as marcas e descarta as malformadas', () => {
    const id = copiar(identidadePadrao());
    id.marcas.pontos = Array.from({ length: MAX_MARCAS + 10 }, (_, i) => ({ tipo: 'pinta' as const, parte: 'cabeca' as const, x: i, y: 1, z: 1 }));
    (id.marcas.pontos as unknown[]).unshift({ tipo: 'tatuagem', parte: 'cabeca', x: 1, y: 1, z: 1 }, { tipo: 'pinta', parte: 'cabeca', x: 0.5, y: 1, z: 1 });
    expect(normalizar(id).marcas.pontos).toHaveLength(MAX_MARCAS);
    expect(normalizar(id).marcas.pontos[0].x).toBe(0);
  });

  it('o cabelo fica grisalho com a idade, o visual guarda a idade pedida', () => {
    const id = identidadePadrao();
    expect(visualDe(id, 'jovem').corCabelo).toBe(id.cabelo.cor);
    expect(visualDe(id, 'idoso').corCabelo).not.toBe(id.cabelo.cor);
    expect(visualDe(id, 'idoso').idade).toBe('idoso');
  });
});
