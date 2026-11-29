/**
 * O sorteio da criação: combinações coerentes (uma época por vez, cores das paletas), sem mexer no nome nem no corpo
 * escolhido (masculino ou feminino).
 */
import { CABELOS, TRACOS, pecasDoJogador as pecasDo, type DefPeca, type Traco } from './catalogo';
import { CORES_CABELO, CORES_OLHOS, CORES_TECIDO, PELES } from './catalogo/cores';
import { ALTURAS, COMPLEICOES, copiar, normalizar } from './Identidade';
import type { Encaixe, Epoca, Genero, Identidade } from './tipos';

export type Rng = () => number;
const um = <T,>(l: readonly T[], r: Rng): T => l[Math.floor(r() * l.length) % l.length];

/** O que cada aba da criação sorteia. */
export type ParteDoSorteio = 'corpo' | 'rosto' | 'marcas' | 'cabelo' | 'roupas' | 'acessorios';

const OPCIONAIS_ROUPA: Encaixe[] = ['porCima'];
export const ENCAIXES_ACESSORIO: Encaixe[] = ['cabeca', 'olhos', 'orelhas', 'pescoco', 'pulsoE', 'pulsoD', 'costas'];

/** Escolhe preferindo o que é sugerido ao corpo (7 em 10), sem proibir o resto. */
function preferindo<T extends { sugerido?: Genero }>(l: T[], g: Genero, r: Rng): T {
  const deste = l.filter((i) => !i.sugerido || i.sugerido === g);
  return um(deste.length && r() < 0.7 ? deste : l, r);
}

const daEpoca = (l: DefPeca[], e: Epoca) => {
  const f = l.filter((p) => p.epoca === e || p.epoca === 'atemporal');
  return f.length ? f : l;
};

/** As cores de uma peça: a principal da paleta de tecidos, as outras seguem o padrão ou também sorteiam. */
function cores(def: DefPeca, r: Rng) {
  return def.cores.map((c, i) => (i === 0 || r() < 0.3 ? um(CORES_TECIDO, r).valor : c.padrao));
}

export function sortear(base: Identidade, partes: ParteDoSorteio[], r: Rng = Math.random): Identidade {
  const id = copiar(base);
  const g = id.genero;
  const tem = (p: ParteDoSorteio) => partes.includes(p);
  if (tem('corpo')) {
    id.corpo = { altura: um(ALTURAS, r), compleicao: um(COMPLEICOES, r) };
    id.pele = um(PELES, r);
  }
  if (tem('rosto')) {
    for (const t of Object.keys(TRACOS) as Traco[]) {
      // pelos no rosto são mais raros em quem tem corpo feminino, mas não proibidos
      if ((t === 'barba' || t === 'bigode') && (g === 'f' ? r() < 0.97 : r() < 0.5)) {
        id.rosto[t] = TRACOS[t][0].id;
        continue;
      }
      id.rosto[t] = um(TRACOS[t], r).id;
    }
    id.rosto.corOlhos = um(CORES_OLHOS, r).valor;
  }
  if (tem('marcas')) {
    id.marcas.sardas = r() < 0.6 ? 0 : 1 + Math.floor(r() * 3);
    id.marcas.areaSardas = um(['nariz', 'rosto', 'rostoBracos'] as const, r);
  }
  if (tem('cabelo')) {
    id.cabelo.id = preferindo(CABELOS, g, r).id;
    // cores naturais quase sempre; as tingidas às vezes
    id.cabelo.cor = um(r() < 0.85 ? CORES_CABELO.slice(0, 8) : CORES_CABELO, r).valor;
    id.cabelo.mechas = r() < 0.12 ? um(CORES_CABELO, r).valor : null;
  }
  const epoca: Epoca = r() < 0.5 ? 'antigo' : 'moderno';
  if (tem('roupas')) {
    const tronco = preferindo(daEpoca(pecasDo('tronco'), epoca), g, r);
    id.pecas.tronco = { id: tronco.id, cores: cores(tronco, r) };
    delete id.pecas.pernas;
    if (!tronco.ocupa?.includes('pernas')) {
      const pernas = preferindo(daEpoca(pecasDo('pernas'), epoca), g, r);
      id.pecas.pernas = { id: pernas.id, cores: cores(pernas, r) };
    }
    const pes = um(daEpoca(pecasDo('pes'), epoca), r);
    id.pecas.pes = { id: pes.id, cores: cores(pes, r) };
    for (const e of OPCIONAIS_ROUPA) {
      const l = daEpoca(pecasDo(e), epoca);
      if (l.length && r() < 0.4) {
        const d = um(l, r);
        id.pecas[e] = { id: d.id, cores: cores(d, r) };
      } else delete id.pecas[e];
    }
  }
  if (tem('acessorios')) {
    for (const e of ENCAIXES_ACESSORIO) {
      const l = daEpoca(pecasDo(e), epoca);
      if (l.length && r() < (e === 'cabeca' ? 0.45 : 0.22)) {
        const d = preferindo(l, g, r);
        id.pecas[e] = { id: d.id, cores: d.cores.map((c, i) => (i === 0 && r() < 0.5 ? um(CORES_TECIDO, r).valor : c.padrao)) };
      } else delete id.pecas[e];
    }
  }
  return normalizar(id);
}

