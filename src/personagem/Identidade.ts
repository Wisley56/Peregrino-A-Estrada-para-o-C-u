/**
 * A identidade do peregrino (Documento base seção 2; GDD seção 10): o que o jogador escolhe na criação e vai no save.
 * A idade não é escolhida: o jogo envelhece o peregrino ao longo da história.
 *
 * `normalizar` aceita qualquer coisa (o save antigo, um save mexido à mão) e devolve uma identidade válida: o formato
 * da primeira versão (índices de cor, roupa inteiriça, chapéu sim/não) é convertido peça a peça.
 */
import { CABELOS, ORDEM_ENCAIXES, TRACOS, type Traco, cabelo as defCabelo, doJogador, peca as defPeca } from './catalogo';
import { CABELOS_V1, FIXAS, PELES_V1, ROUPAS_V1 } from './catalogo/cores';
import { corValida, misturar, sombra } from './cor';
import type { AreaSardas, Compleicao, Encaixe, Genero, Idade, Identidade, Marca, PecaVestida, Rosto, TipoMarca } from './tipos';
import { PARTES } from './tipos';

export type * from './tipos';

export const NOMES_IDADE: Record<Idade, string> = { crianca: 'Criança', jovem: 'Jovem', adulto: 'Adulto', idoso: 'Idoso' };

/** Sugestões de nomes bíblicos e de santos. */
export const NOMES_SUGERIDOS: Record<Genero, string[]> = {
  m: ['Tiago', 'Bento', 'Francisco', 'Tomé', 'Elias', 'Davi', 'Inácio', 'Estêvão', 'Agostinho', 'André', 'Lucas', 'Domingos', 'Jerônimo', 'Antônio', 'Simão', 'Bartolomeu'],
  f: ['Maria', 'Clara', 'Teresa', 'Rute', 'Ana', 'Mônica', 'Catarina', 'Rita', 'Isabel', 'Inês', 'Cecília', 'Lúcia', 'Ester', 'Marta', 'Joana', 'Bernadete'],
};

export const TAMANHO_NOME = 14;
/** Quantas marcas (pintas, sinais, cicatrizes) cabem. */
export const MAX_MARCAS = 40;
export const ALTURAS = [-2, -1, 0, 1, 2];
export const COMPLEICOES: Compleicao[] = ['magro', 'medio', 'forte'];
const AREAS_SARDAS: AreaSardas[] = ['nariz', 'rosto', 'rostoBracos'];
const TIPOS_MARCA: TipoMarca[] = ['pinta', 'sinal', 'cicatriz'];

const vestir = (id: string, cores?: number[]): PecaVestida => {
  const def = defPeca(id)!;
  return { id, cores: def.cores.map((c, i) => (cores && corValida(cores[i]) ? cores[i] : c.padrao)) };
};

export function rostoPadrao(g: Genero): Rosto {
  return {
    formato: 'quadrado',
    olhos: g === 'f' ? 'altos' : 'simples',
    corOlhos: FIXAS.olho,
    sobrancelhas: g === 'f' ? 'finas' : 'grossas',
    corSobrancelhas: null,
    nariz: 'reto',
    boca: g === 'f' ? 'labios' : 'neutra',
    corLabios: null,
    orelhas: 'pequenas',
    barba: g === 'f' ? 'nenhuma' : 'caminho',
    bigode: 'nenhum',
  };
}

export function identidadePadrao(genero: Genero = 'm'): Identidade {
  const couro = ROUPAS_V1[5].valor;
  return {
    versao: 2,
    nome: genero === 'm' ? 'Tiago' : 'Clara',
    genero,
    idade: 'jovem',
    corpo: { altura: 0, compleicao: 'medio' },
    pele: PELES_V1[3],
    rosto: rostoPadrao(genero),
    marcas: { sardas: 0, areaSardas: 'nariz', pontos: [] },
    cabelo: { id: genero === 'm' ? 'social' : 'liso_solto', cor: CABELOS_V1[1].valor, mechas: null },
    pecas: {
      tronco: vestir('tunica_simples', [couro]),
      porCima: vestir('capa_santiago', [sombra(couro)]),
      pernas: genero === 'm' ? vestir('calca_linho') : vestir('saia_longa', [couro, sombra(couro)]),
      pes: vestir('sandalia'),
      cabeca: vestir('chapeu_peregrino'),
    },
  };
}

// ——— a primeira versão do save ———

interface IdentidadeV1 {
  nome?: unknown;
  genero?: unknown;
  idade?: unknown;
  pele?: unknown;
  corCabelo?: unknown;
  corRoupa?: unknown;
  cabelo?: unknown;
  roupa?: unknown;
  chapeu?: unknown;
}

const CABELO_DA_V1: Record<string, string> = {
  curto: 'social', raspado: 'raspado', cacheado: 'cachos_curtos', crespo: 'black_power', longo: 'liso_solto', tranca: 'tranca', coque: 'coque_baixo',
};

/** Converte a identidade da primeira versão (índices nas paletas antigas, roupa inteiriça). */
export function migrarV1(v: IdentidadeV1): Identidade {
  const g: Genero = v.genero === 'f' ? 'f' : 'm';
  const base = identidadePadrao(g);
  const ind = (i: unknown, n: number, padrao: number) =>
    typeof i === 'number' && Number.isFinite(i) ? Math.min(Math.max(0, Math.round(i)), n - 1) : padrao;
  const r = ROUPAS_V1[ind(v.corRoupa, ROUPAS_V1.length, 5)].valor;
  const r2 = sombra(r);
  const roupa = typeof v.roupa === 'string' ? v.roupa : 'capa';
  const pecas: Partial<Record<Encaixe, PecaVestida>> = { pes: vestir('sandalia') };
  switch (roupa) {
    case 'tunica':
      pecas.tronco = vestir('tunica_galao', [r]);
      break;
    case 'veste':
      pecas.tronco = vestir('veste_capuz', [r]);
      break;
    case 'faixa':
      pecas.tronco = vestir('tunica_estola', [r, r === ROUPAS_V1[2].valor ? FIXAS.galao : FIXAS.estola]);
      break;
    default:
      pecas.tronco = vestir('tunica_simples', [r]);
      pecas.porCima = vestir('capa_santiago', [r2]);
  }
  // a saia longa era parte de toda roupa feminina; a barra da túnica com galão era dourada
  pecas.pernas = g === 'f' ? vestir('saia_longa', [r, roupa === 'tunica' ? FIXAS.galao : r2]) : vestir('calca_linho');
  if (v.chapeu !== false) pecas.cabeca = vestir('chapeu_peregrino');
  const cab = CABELO_DA_V1[typeof v.cabelo === 'string' ? v.cabelo : ''] ?? base.cabelo.id;
  return {
    ...base,
    nome: typeof v.nome === 'string' ? v.nome : base.nome,
    idade: v.idade === 'adulto' || v.idade === 'idoso' ? v.idade : 'jovem',
    pele: PELES_V1[ind(v.pele, PELES_V1.length, 3)],
    cabelo: { id: cab, cor: CABELOS_V1[ind(v.corCabelo, CABELOS_V1.length, 1)].valor, mechas: null },
    pecas,
  };
}

// ——— validação ———

const inteiro = (n: unknown, min: number, max: number, padrao: number) =>
  typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : padrao;
const umDe = <T,>(v: unknown, lista: readonly T[], padrao: T): T => (lista.includes(v as T) ? (v as T) : padrao);
const corOu = (c: unknown, padrao: number) => (corValida(c) ? c : padrao);
const corOuNulo = (c: unknown) => (corValida(c) ? c : null);

/** Garante que um save antigo ou mexido à mão vire uma identidade válida. */
export function normalizar(entrada: unknown): Identidade {
  const bruto = (entrada && typeof entrada === 'object' ? entrada : {}) as Record<string, unknown>;
  const id = bruto.versao === 2 ? (bruto as unknown as Partial<Identidade>) : migrarV1(bruto as IdentidadeV1);
  const g: Genero = id.genero === 'f' ? 'f' : 'm';
  const base = identidadePadrao(g);
  const nome = typeof id.nome === 'string' && id.nome.trim() ? id.nome.trim().slice(0, TAMANHO_NOME) : base.nome;

  const ro = (id.rosto ?? {}) as Partial<Rosto>;
  const rp = base.rosto;
  const opcao = (t: Traco) => {
    const v = ro[t];
    return TRACOS[t].some((o) => o.id === v) ? (v as string) : rp[t];
  };
  const rosto: Rosto = {
    formato: opcao('formato'),
    olhos: opcao('olhos'),
    corOlhos: corOu(ro.corOlhos, rp.corOlhos),
    sobrancelhas: opcao('sobrancelhas'),
    corSobrancelhas: corOuNulo(ro.corSobrancelhas),
    nariz: opcao('nariz'),
    boca: opcao('boca'),
    corLabios: corOuNulo(ro.corLabios),
    orelhas: opcao('orelhas'),
    barba: opcao('barba'),
    bigode: opcao('bigode'),
  };

  const ma = (id.marcas ?? {}) as Partial<Identidade['marcas']>;
  const pontos: Marca[] = (Array.isArray(ma.pontos) ? ma.pontos : [])
    .filter((m): m is Marca => !!m && TIPOS_MARCA.includes(m.tipo) && PARTES.includes(m.parte) && [m.x, m.y, m.z].every(Number.isInteger))
    .slice(0, MAX_MARCAS)
    .map((m) => ({ tipo: m.tipo, parte: m.parte, x: m.x, y: m.y, z: m.z }));

  const ca = (id.cabelo ?? {}) as Partial<Identidade['cabelo']>;
  const cab = { id: defCabelo(ca.id) ? ca.id! : base.cabelo.id, cor: corOu(ca.cor, base.cabelo.cor), mechas: corOuNulo(ca.mechas) };

  const pecas: Partial<Record<Encaixe, PecaVestida>> = {};
  const pe = (id.pecas ?? {}) as Partial<Record<Encaixe, PecaVestida>>;
  for (const e of ORDEM_ENCAIXES) {
    const def = defPeca(pe[e]?.id);
    // os itens só de NPC (auréola, mitra, báculo…) e a mão do cajado não vão para o peregrino
    if (def && def.encaixe === e && doJogador(def)) pecas[e] =vestir(def.id, Array.isArray(pe[e]!.cores) ? pe[e]!.cores : undefined);
  }
  // o essencial não pode faltar: o tronco, as pernas (se o tronco não as cobre) e os pés
  if (!pecas.tronco) pecas.tronco = base.pecas.tronco;
  const ocupadas = new Set(Object.values(pecas).flatMap((p) => defPeca(p!.id)!.ocupa ?? []));
  for (const e of ocupadas) delete pecas[e];
  if (!pecas.pernas && !ocupadas.has('pernas')) pecas.pernas = base.pecas.pernas;
  if (!pecas.pes) pecas.pes = base.pecas.pes;

  const co = (id.corpo ?? {}) as Partial<Identidade['corpo']>;
  return {
    versao: 2,
    nome,
    genero: g,
    idade: id.idade === 'adulto' || id.idade === 'idoso' ? id.idade : 'jovem',
    corpo: { altura: inteiro(co.altura, -2, 2, 0), compleicao: umDe(co.compleicao, COMPLEICOES, 'medio') },
    pele: corOu(id.pele, base.pele),
    rosto,
    marcas: { sardas: inteiro(ma.sardas, 0, 3, 0), areaSardas: umDe(ma.areaSardas, AREAS_SARDAS, 'nariz'), pontos },
    cabelo: cab,
    pecas,
  };
}

// ——— o visual resolvido, pronto para montar o boneco ———

/** A identidade com as cores da idade já aplicadas. */
export interface Visual {
  id: Identidade;
  genero: Genero;
  idade: Idade;
  corPele: number;
  corCabelo: number;
  corMechas: number | null;
  /** Barba e bigode (a cor do cabelo, também grisalha com a idade). */
  corPelos: number;
  corSobrancelhas: number;
}

const GRISALHO = 0xc9c5bd;

/** O cabelo fica grisalho com a idade (Documento base). */
export function corCabeloNaIdade(cor: number, idade: Idade): number {
  if (idade === 'idoso') return misturar(cor, GRISALHO, 0.78);
  if (idade === 'adulto') return misturar(cor, GRISALHO, 0.12);
  return cor;
}

export function visualDe(id: Identidade, idade: Idade = id.idade): Visual {
  const cor = corCabeloNaIdade(id.cabelo.cor, idade);
  return {
    id,
    genero: id.genero,
    idade,
    corPele: id.pele,
    corCabelo: cor,
    corMechas: id.cabelo.mechas === null ? null : corCabeloNaIdade(id.cabelo.mechas, idade),
    corPelos: cor,
    corSobrancelhas: id.rosto.corSobrancelhas === null ? cor : corCabeloNaIdade(id.rosto.corSobrancelhas, idade),
  };
}

/** Cópia funda (para o desfazer da criação e para não dividir objetos com o save). */
export const copiar = (id: Identidade): Identidade => JSON.parse(JSON.stringify(id)) as Identidade;

export { CABELOS };
