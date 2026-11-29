/**
 * O figurino: a ficha curta com que se escreve a gente do jogo (gênero, idade, pele, penteado, traje, cores e o que
 * leva na mão). `identidadeDoFigurino` a traduz numa `Identidade` completa do sistema do personagem, com o rosto e o
 * corpo variando de pessoa para pessoa (sempre iguais para a mesma ficha). `figurinoDoPovo` sorteia uma pessoa do povo
 * a partir de uma semente.
 */
import { peca } from './catalogo';
import { FIXAS, PELES_V1 } from './catalogo/cores';
import { misturar, sombra } from './cor';
import { identidadePadrao, rostoPadrao } from './Identidade';
import { montarNpc, type Humano } from './Npcs';
import type { Compleicao, Encaixe, Genero, Idade, Identidade, PecaVestida } from './tipos';

export type Penteado = 'curto' | 'longo' | 'coque' | 'tranca' | 'calvo' | 'tonsura' | 'veu' | 'capuz';
export type Traje = 'tunica' | 'vestido' | 'trapos' | 'manto_rico' | 'habito' | 'avental';
export type Acessorio = 'cajado' | 'cesto' | 'muleta' | 'bolsa' | 'pao' | 'livro' | 'guarda_chuva';

/** Ficha visual de uma pessoa do jogo. */
export interface Figurino {
  genero: Genero;
  idade: Idade;
  pele: number;
  penteado: Penteado;
  corCabelo: number;
  barba?: 'curta' | 'longa';
  traje: Traje;
  /** Cor principal da roupa. */
  cor: number;
  /** Cor de detalhe: cinto, barra, véu, galão, a estola do confessor. */
  cor2?: number;
  acessorio?: Acessorio;
  /** Auréola dourada (santos e imagens). */
  halo?: boolean;
  /** Um chapéu (os passantes da Bahia). */
  chapeu?: { id: string; cores?: number[] };
}

const OURO = 0xd9b24a;

/** Um número de 0 a 1 fixo para uma ficha e um "assunto" (o mesmo figurino sempre dá o mesmo rosto). */
function hash(texto: string, assunto: number) {
  let h = 2166136261 ^ assunto;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

const um = <T,>(l: readonly T[], r: number) => l[Math.floor(r * l.length) % l.length];

/** Os cabelos de cada penteado (o modelo exato varia com a pessoa). */
const CABELOS_DO_PENTEADO: Record<Penteado, string[]> = {
  curto: ['social', 'repicado', 'cachos_curtos', 'social', 'repartido'],
  longo: ['liso_solto', 'longo_ondulado', 'cachos_longos'],
  coque: ['coque_baixo', 'coque_alto'],
  tranca: ['tranca', 'duas_trancas'],
  calvo: ['calvo_coroa'],
  tonsura: ['tonsura'],
  veu: ['coque_baixo'],
  capuz: ['social'],
};

const MAO: Record<Acessorio, [Encaixe, string]> = {
  cajado: ['maoD', 'bastao'],
  muleta: ['maoD', 'muleta'],
  guarda_chuva: ['maoD', 'guarda_chuva'],
  cesto: ['maoE', 'cesto'],
  bolsa: ['maoE', 'bolsa'],
  pao: ['maoE', 'pao'],
  livro: ['maoE', 'livro'],
};

/** Traduz a ficha numa identidade completa. */
export function identidadeDoFigurino(f: Figurino): Identidade {
  const chave = JSON.stringify(f);
  const r = (assunto: number) => hash(chave, assunto);
  const g = f.genero;
  const id = identidadePadrao(g);
  id.nome = '';
  id.idade = f.idade;
  id.pele = f.pele;
  const crianca = f.idade === 'crianca';
  const compleicao: Compleicao = f.traje === 'trapos' ? um(['magro', 'magro', 'medio'], r(1)) : f.traje === 'manto_rico' ? um(['medio', 'forte'], r(1)) : um(['magro', 'medio', 'medio', 'forte'], r(1));
  id.corpo = { altura: crianca ? 0 : um([-1, 0, 0, 1], r(2)), compleicao };

  // o rosto: cada pessoa com o seu
  const rosto = rostoPadrao(g);
  rosto.formato = um(['quadrado', 'redondo', 'oval', 'fino'], r(3));
  rosto.olhos = um(['simples', 'amendoados', 'sonolentos', 'puxados', 'simples'], r(4));
  rosto.nariz = um(['reto', 'pequeno', 'largo', 'comprido'], r(5));
  rosto.boca = g === 'f' && !crianca ? um(['labios', 'neutra', 'sorriso'], r(6)) : um(['neutra', 'fina', 'sorriso'], r(6));
  rosto.sobrancelhas = g === 'f' ? um(['finas', 'arqueadas'], r(7)) : um(['grossas', 'finas', 'grossas'], r(7));
  rosto.corOlhos = um([0x3a2414, 0x2a1a10, 0x4a3018, 0x5a6a3a, 0x3a5a7a], r(8));
  if (f.halo) {
    // as imagens sacras: o rosto sereno, nunca o sorteado (sobrancelha arqueada e sorriso largo destoam)
    // o olhar recolhido das imagens, de pálpebra baixa
    rosto.olhos = 'sonolentos';
    rosto.sobrancelhas = 'finas';
    rosto.boca = g === 'f' ? 'labios' : 'neutra';
    // a sobrancelha leve: a cor do cabelo esmaecida na pele, para não pesar o olhar
    rosto.corSobrancelhas = misturar(f.corCabelo, f.pele, 0.5);
  }
  rosto.orelhas = 'pequenas';
  rosto.barba = f.barba === 'longa' ? 'longa' : f.barba === 'curta' ? 'curta' : 'nenhuma';
  rosto.bigode = f.barba === 'curta' && r(9) < 0.4 ? 'cheio' : 'nenhum';
  id.rosto = rosto;
  id.marcas = { sardas: !f.halo && f.pele > 0xd8b090 && r(10) < 0.25 ? 1 : 0, areaSardas: 'nariz', pontos: [] };
  id.cabelo = { id: um(CABELOS_DO_PENTEADO[f.penteado], r(11)), cor: f.corCabelo, mechas: null };

  // a roupa
  const detalhe = f.cor2 ?? sombra(f.cor, 0.35);
  const pecas: Partial<Record<Encaixe, PecaVestida>> = {};
  const vestir = (e: Encaixe, idPeca: string, ...cores: number[]) => (pecas[e] = { id: idPeca, cores });
  const pernas = () => (g === 'f' ? vestir('pernas', 'saia_longa', sombra(f.cor, 0.2), sombra(f.cor, 0.35), FIXAS.meia) : vestir('pernas', 'calca_linho', sombra(f.cor, 0.3)));
  switch (f.traje) {
    case 'tunica':
      vestir('tronco', 'tunica_simples', f.cor, detalhe);
      pernas();
      vestir('pes', 'sandalia', FIXAS.sandalia);
      break;
    case 'vestido':
      vestir('tronco', 'vestido_longo', f.cor, detalhe);
      vestir('pes', 'sandalia', FIXAS.sandalia);
      break;
    case 'trapos':
      vestir('tronco', 'trapos', f.cor, detalhe);
      vestir('pes', 'descalco');
      break;
    case 'manto_rico':
      vestir('tronco', 'tunica_galao', f.cor, OURO);
      vestir('porCima', 'manto', f.cor2 && f.cor2 !== OURO ? f.cor2 : sombra(f.cor, 0.3), OURO);
      pernas();
      vestir('pes', 'sandalia', FIXAS.sandalia);
      break;
    case 'habito':
      vestir('tronco', 'habito', f.cor, FIXAS.cordaBranca, f.cor2 ?? f.cor);
      vestir('pes', 'sandalia', FIXAS.sandalia);
      break;
    case 'avental':
      if (g === 'f') vestir('tronco', 'vestido_campones', f.cor, 0xeeeae0, 0xe8dfcc);
      else {
        vestir('tronco', 'tunica_simples', f.cor, detalhe);
        pernas();
        vestir('porCima', 'avental', 0xe8dfcc);
      }
      vestir('pes', 'sandalia', FIXAS.sandalia);
      break;
  }
  if (f.penteado === 'veu') vestir('cabeca', 'veu_pano', f.cor2 ?? f.cor);
  if (f.penteado === 'capuz') vestir('cabeca', 'capuz', f.traje === 'habito' ? f.cor : sombra(f.cor, 0.15));
  if (f.chapeu) pecas.cabeca = { id: f.chapeu.id, cores: f.chapeu.cores ?? [] };
  if (f.acessorio) vestir(...MAO[f.acessorio]);
  if (f.halo) vestir('aureola', 'aureola', OURO);
  // as cores que faltam (o chapéu sem cores) ficam com o padrão da peça
  for (const p of Object.values(pecas)) {
    const def = peca(p!.id);
    if (def) p!.cores = def.cores.map((c, i) => p!.cores[i] ?? c.padrao);
  }
  id.pecas = pecas;
  return id;
}

/** Monta a pessoa da ficha (com a geometria do cache de NPCs). */
export const montarFigurino = (f: Figurino): Humano => montarNpc(identidadeDoFigurino(f));

/** Gerador simples e determinístico (mulberry32): a mesma semente dá sempre a mesma pessoa. */
export function sorteador(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PANOS_SIMPLES = [0x8a7a5a, 0x6a5a48, 0x7a6248, 0x5a6a72, 0x8a6a5a, 0x5e6a4a, 0x9a8a6a];
const PANOS_RICOS = [0x7a1a2a, 0x2a3a7a, 0x1e5a4a, 0x5a2a6a];
const CORES_CABELO = [0x231a17, 0x3b2618, 0x6e4628, 0x9c4822, 0xd0a865];

/**
 * Uma pessoa do povo, sorteada a partir da semente (variedade de multidão sem arte extra). O que vier em `fixo`
 * (o gênero, a idade, o penteado…) vale antes do sorteio: o cabelo e a barba saem de acordo com o gênero e a idade
 * pedidos, e não do que a semente teria sorteado.
 */
export function figurinoDoPovo(semente: number, tipo: 'pobre' | 'povo' | 'rico' = 'povo', fixo: Partial<Figurino> = {}): Figurino {
  const r = sorteador(semente);
  const sorteia = <T,>(lista: readonly T[]) => lista[Math.floor(r() * lista.length)];
  const genero = fixo.genero ?? (r() < 0.5 ? 'm' : 'f');
  const idade = fixo.idade ?? sorteia(['jovem', 'adulto', 'adulto', 'idoso'] as const);
  const pano = tipo === 'rico' ? sorteia(PANOS_RICOS) : sorteia(PANOS_SIMPLES);
  const sorteado: Figurino = {
    genero,
    idade,
    pele: sorteia(PELES_V1),
    penteado: genero === 'm' ? sorteia(['curto', 'curto', 'calvo', 'capuz'] as const) : sorteia(['longo', 'coque', 'tranca', 'veu'] as const),
    corCabelo: sorteia(CORES_CABELO),
    barba: genero === 'm' && idade !== 'jovem' && idade !== 'crianca' && r() < 0.6 ? (r() < 0.3 ? 'longa' : 'curta') : undefined,
    traje: tipo === 'pobre' ? 'trapos' : tipo === 'rico' ? 'manto_rico' : genero === 'f' ? sorteia(['vestido', 'avental'] as const) : sorteia(['tunica', 'avental'] as const),
    cor: pano,
    cor2: tipo === 'rico' ? OURO : undefined,
    acessorio: tipo === 'pobre' ? sorteia(['muleta', undefined, undefined] as const) : tipo === 'rico' ? 'bolsa' : sorteia(['cesto', 'pao', undefined, undefined] as const),
  };
  // a criança não tem calva nem capuz de adulto
  if (idade === 'crianca' && (sorteado.penteado === 'calvo' || sorteado.penteado === 'capuz')) sorteado.penteado = 'curto';
  return { ...sorteado, ...fixo };
}
