import { describe, expect, it } from 'vitest';
import { CABELOS, PECAS, TRACOS, type Traco } from './catalogo';
import { corValida } from './cor';
import { ALTURAS, COMPLEICOES, copiar, identidadePadrao, visualDe } from './Identidade';
import { montarPeregrino, pintarParte } from './Montagem';
import { medidas } from './Medidas';
import type { Genero, Idade, Identidade } from './tipos';

const IDADES: Idade[] = ['jovem', 'adulto', 'idoso'];
const GENEROS: Genero[] = ['m', 'f'];

/** Monta e confere que nenhuma parte sai do tamanho razoável (uma peça que desenha longe do corpo é erro). */
function conferir(id: Identidade, idade: Idade) {
  const v = visualDe(id, idade);
  const m = medidas(id);
  const r = montarPeregrino(v);
  expect(r.malhas.tronco).toBeDefined();
  expect(r.malhas.cabeca).toBeDefined();
  const erros: string[] = [];
  const limiteY = m.tronco.h + m.cabeca.h + 30;
  for (const [parte, g] of Object.entries(r.grades))
    g.cada((x, y, z, cor) => {
      if (!corValida(cor)) erros.push(`${parte}: cor inválida em (${x}, ${y}, ${z})`);
      if (Math.max(Math.abs(x), Math.abs(z)) >= 40 || Math.abs(y) >= limiteY) erros.push(`${parte}: voxel longe demais (${x}, ${y}, ${z})`);
    });
  expect(erros.slice(0, 5)).toEqual([]);
  for (const malha of Object.values(r.malhas)) malha!.geometry.dispose();
  r.cajado.geometry.dispose();
}

describe('Catálogo', () => {
  it('ids únicos e cores padrão válidas', () => {
    const ids = [...PECAS.map((p) => p.id), ...CABELOS.map((c) => c.id)];
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PECAS) for (const c of p.cores) expect(corValida(c.padrao), `${p.id}: ${c.nome}`).toBe(true);
    for (const t of Object.keys(TRACOS) as Traco[]) {
      const l = TRACOS[t].map((o) => o.id);
      expect(new Set(l).size, t).toBe(l.length);
    }
  });
});

// a varredura passa por todo o catálogo, um teste por corpo e idade (cada um curto: um laço de minutos trava o worker)
describe('Montagem', { timeout: 60_000 }, () => {
  const corpos = GENEROS.flatMap((g) => ([...IDADES, 'crianca'] as Idade[]).map((idade) => [g, idade] as const));
  it.each(corpos)('monta cada peça e cada cabelo no corpo %s, %s (a criança é dos NPCs)', (g, idade) => {
    const base = copiar(identidadePadrao(g));
    base.idade = idade;
    for (const p of PECAS) {
      const id = copiar(base);
      // sem normalizar: os itens só de NPC (e a mão direita) o normalizar do save tira
      id.pecas[p.encaixe] = { id: p.id, cores: p.cores.map((c) => c.padrao) };
      conferir(id, idade);
    }
    for (const c of CABELOS) {
      const id = copiar(base);
      id.cabelo.id = c.id;
      conferir(id, idade);
    }
  });

  it('monta cada traço do rosto e cada corpo', () => {
    for (const t of Object.keys(TRACOS) as Traco[])
      for (const o of TRACOS[t]) {
        const id = copiar(identidadePadrao());
        id.rosto[t] = o.id;
        conferir(id, 'idoso');
      }
    for (const g of GENEROS)
      for (const altura of ALTURAS)
        for (const compleicao of COMPLEICOES) {
          const id = copiar(identidadePadrao(g));
          id.corpo = { altura, compleicao };
          for (const idade of IDADES) conferir(id, idade);
        }
  });

  it('o chapéu de aba vai na parte que balança e esconde o alto do cabelo', () => {
    const com = copiar(identidadePadrao());
    com.cabelo.id = 'black_power'; // passa do alto da cabeça
    const sem = copiar(com);
    delete sem.pecas.cabeca;
    expect(montarPeregrino(visualDe(com)).molaChapeu).toBe(true);
    expect(montarPeregrino(visualDe(sem)).malhas.chapeu).toBeUndefined();
    const m = medidas(com);
    const topo = (id: Identidade) => {
      let alto = -Infinity;
      pintarParte('cabeca', visualDe(id), m).cada((_x, y) => (alto = Math.max(alto, y)));
      return alto;
    };
    expect(topo(com)).toBeLessThan(m.cabeca.h);
    expect(topo(sem)).toBeGreaterThanOrEqual(m.cabeca.h);
  });

  it('a marca só aparece sobre a pele', () => {
    const id = copiar(identidadePadrao());
    id.marcas.pontos = [{ tipo: 'pinta', parte: 'cabeca', x: 6, y: 6, z: 11 }, { tipo: 'pinta', parte: 'tronco', x: 4, y: 10, z: 9 }];
    const v = visualDe(id), m = medidas(id);
    expect(pintarParte('cabeca', v, m).corEm(6, 6, 11)).not.toBe(v.corPele);
    // no tronco ela fica debaixo da túnica
    expect(pintarParte('tronco', v, m).corEm(4, 10, 9)).toBe(id.pecas.tronco!.cores[0]);
  });
  it('as sardas caem só na pele da área escolhida, e mais com mais intensidade', () => {
    const id = copiar(identidadePadrao());
    id.pecas = { tronco: { id: 'tunica_simples', cores: [0x777777, 0x888888] } };
    const m = medidas(id);
    /** Quantos voxels mudam com as sardas, comparando com o mesmo boneco sem elas. */
    const contar = (sardas: number, area: Identidade['marcas']['areaSardas'], parte: 'cabeca' | 'bracoE') => {
      const i = copiar(id);
      i.marcas.sardas = sardas;
      i.marcas.areaSardas = area;
      const sem = pintarParte(parte, visualDe(id), m);
      let n = 0;
      pintarParte(parte, visualDe(i), m).cada((x, y, z, c) => void (c !== sem.corEm(x, y, z) && n++));
      return n;
    };
    expect(contar(0, 'rosto', 'cabeca')).toBe(0);
    expect(contar(1, 'rosto', 'cabeca')).toBeGreaterThan(0);
    expect(contar(3, 'rosto', 'cabeca')).toBeGreaterThan(contar(1, 'rosto', 'cabeca'));
    // os braços só ganham sardas na área "rosto e braços"
    expect(contar(3, 'rosto', 'bracoE')).toBe(0);
    expect(contar(3, 'rostoBracos', 'bracoE')).toBeGreaterThan(0);
    // e nunca nos olhos
    const i = copiar(id);
    i.marcas.sardas = 3;
    i.marcas.areaSardas = 'rosto';
    const olho = i.rosto.corOlhos;
    expect(pintarParte('cabeca', visualDe(i), m).corEm(3, 6, 11)).toBe(olho);
  });

  it('a corrente passa por baixo do colarinho clerical', () => {
    const id = copiar(identidadePadrao());
    id.pecas = { tronco: { id: 'batina', cores: [0x1c1c22, 0x34343c, 0x1c1c22] } };
    const m = medidas(id), y = m.tronco.corpo;
    const sem = pintarParte('tronco', visualDe(id), m);
    id.pecas.pescoco = { id: 'crucifixo', cores: [0xd8b040] };
    const com = pintarParte('tronco', visualDe(id), m);
    let gola = 0;
    sem.cada((x, yy, z, c, _mat, corpo) => {
      if (yy !== y || corpo) return;
      gola++;
      expect(com.corEm(x, y, z), `${x},${z}`).toBe(c);
    });
    expect(gola).toBeGreaterThan(0);
  });

  it('a pinta posta sobre o olho não aparece', () => {
    const id = copiar(identidadePadrao());
    id.marcas.pontos = [{ tipo: 'pinta', parte: 'cabeca', x: 3, y: 6, z: 11 }];
    expect(pintarParte('cabeca', visualDe(id), medidas(id)).corEm(3, 6, 11)).toBe(id.rosto.corOlhos);
  });
});
