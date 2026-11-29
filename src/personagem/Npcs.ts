/**
 * Os NPCs no sistema do personagem: a mesma `Identidade`, as mesmas `Medidas`, o mesmo catálogo e o mesmo rig do
 * peregrino. `montarNpc` devolve um `Humano` (o que `Npc`, os gestos e os retratos usam), com pernas e tronco
 * articulados. A geometria fica num cache por identidade: os soldados iguais, os passantes repetidos e a mesma
 * pessoa em várias regiões dividem as malhas.
 */
import * as THREE from 'three';
import { materialVoxel } from '../voxel/Malha';
import { peca } from './catalogo';
import { identidadePadrao, visualDe } from './Identidade';
import { F, alturaQuadril, medidas, type Medidas } from './Medidas';
import { pecasVestidas, pintarParte, pivoDa } from './Montagem';
import { criarJuntas, vestirJuntas, type Juntas } from './Rig';
import { PARTES, type Compleicao, type Encaixe, type Genero, type Idade, type Identidade, type Marca, type Parte, type Rosto } from './tipos';

/** A ficha escrita à mão de um NPC nomeado (os santos): o que difere do padrão. */
export interface FichaNpc {
  genero: Genero;
  idade: Idade;
  pele: number;
  altura?: number;
  compleicao?: Compleicao;
  rosto?: Partial<Rosto>;
  cabelo: string;
  corCabelo: number;
  /** Os fios grisalhos (as mechas do cabelo). */
  mechas?: number;
  /** As peças, por encaixe: o id, ou o id e as cores (as que faltam ficam na padrão da peça). */
  pecas: Partial<Record<Encaixe, string | [string, ...number[]]>>;
  marcas?: Marca[];
}

/** Traduz uma ficha numa identidade completa. */
export function identidadeDaFicha(f: FichaNpc): Identidade {
  const id = identidadePadrao(f.genero);
  id.nome = '';
  id.idade = f.idade;
  id.pele = f.pele;
  id.corpo = { altura: f.altura ?? 0, compleicao: f.compleicao ?? 'medio' };
  id.rosto = { ...id.rosto, ...f.rosto };
  id.cabelo = { id: f.cabelo, cor: f.corCabelo, mechas: f.mechas ?? null };
  id.marcas = { sardas: 0, areaSardas: 'nariz', pontos: f.marcas ?? [] };
  id.pecas = {};
  for (const [e, v] of Object.entries(f.pecas) as [Encaixe, string | [string, ...number[]]][]) {
    const [idPeca, ...cores] = typeof v === 'string' ? [v] : v;
    const def = peca(idPeca);
    if (!def) throw new Error(`peça desconhecida: ${idPeca}`);
    id.pecas[e] = { id: idPeca, cores: def.cores.map((c, i) => cores[i] ?? c.padrao) };
  }
  return id;
}

/** Um humano montado: o que os NPCs, os gestos e os retratos usam. */
export interface Humano {
  raiz: THREE.Group;
  /** O que a respiração estica: o tronco (no modelo antigo, o corpo inteiro). */
  corpo: THREE.Object3D;
  /** Grupo no pescoço: girar em Y vira a cabeça. */
  cabeca: THREE.Group;
  /** Altura dos olhos em metros (para enquadrar o retrato e a câmera de conversa). */
  alturaOlhos: number;
  /**
   * Braços articulados no ombro, com o que a mão segura. No rig novo o direito do personagem (D) fica em +x; no
   * modelo antigo (`voxel/Humano.ts`), em −x. Modelos inteiros (santos antigos de malha única) não têm.
   */
  bracoD?: THREE.Group;
  bracoE?: THREE.Group;
  /** Qual mão está ocupada com um objeto (os gestos de uma mão usam a outra). */
  maoOcupada?: 'd' | 'e';
  /** O rig novo (pernas, joelhos, tronco): quem tem anda de verdade. */
  juntas?: Juntas;
  /** Anda curvado e mais devagar. */
  idoso?: boolean;
  /** As medidas do corpo (rig novo), para pendurar coisas na mão. */
  m?: Medidas;
}

interface Pecas {
  m: Medidas;
  geos: Partial<Record<Parte, THREE.BufferGeometry>>;
  molaChapeu: boolean;
  maoOcupada?: 'd' | 'e';
}

const cache = new Map<string, Pecas>();

/** As geometrias de uma identidade, pintadas uma vez só. */
function pecasDe(id: Identidade): Pecas {
  const chave = JSON.stringify(id);
  const pronto = cache.get(chave);
  if (pronto) return pronto;
  const v = visualDe(id);
  const m = medidas(id);
  const geos: Partial<Record<Parte, THREE.BufferGeometry>> = {};
  for (const parte of PARTES) {
    const g = pintarParte(parte, v, m);
    if (!g.vazia) geos[parte] = g.modelo().malha(F, pivoDa(parte, m), materialVoxel).geometry;
  }
  const vestidas = pecasVestidas(v);
  const naCabeca = vestidas.find((p) => p.encaixe === 'cabeca');
  // a mão ocupada (a que não gesticula): a do objeto firme (o cajado, o báculo), senão a direita, senão a esquerda
  const naMao = vestidas
    .filter((p) => p.encaixe === 'maoD' || p.encaixe === 'maoE')
    .sort((a, b) => Number(!!b.def.firme) - Number(!!a.def.firme) || (a.encaixe === 'maoD' ? -1 : 1));
  const mao = naMao[0] ? (naMao[0].encaixe === 'maoD' ? 'd' : 'e') : undefined;
  const p: Pecas = { m, geos, molaChapeu: !!naCabeca?.def.mola, maoOcupada: mao };
  cache.set(chave, p);
  return p;
}

/** Quantas identidades diferentes já foram pintadas (para os testes e o overlay do modo dev). */
export const tamanhoDoCache = () => cache.size;

/** A ponta da mão (m), no grupo do braço: onde pendurar o que ela segura. */
export function pontaDaMao(m: Medidas) {
  return new THREE.Vector3(0, -(m.braco.comp - m.braco.mao / 2) * F, 0);
}

/** Monta um NPC a partir de uma identidade, de pé e em repouso. */
export function montarNpc(id: Identidade): Humano {
  const p = pecasDe(id);
  const malhas: Partial<Record<Parte, THREE.Mesh>> = {};
  for (const [parte, geo] of Object.entries(p.geos) as [Parte, THREE.BufferGeometry][]) {
    const malha = new THREE.Mesh(geo, materialVoxel);
    malha.castShadow = malha.receiveShadow = true;
    // a geometria é do cache: quem descarta (o retrato, a troca de roupa) não pode apagá-la
    malha.userData.compartilhada = true;
    malha.userData.parte = parte;
    malhas[parte] = malha;
  }
  const j = criarJuntas();
  vestirJuntas(j, { m: p.m, malhas, molaChapeu: p.molaChapeu }, new Set(), false);
  const raiz = new THREE.Group();
  raiz.add(j.centro);
  const olhos = (alturaQuadril(p.m) + p.m.tronco.h + 5.5) * F;
  return {
    raiz,
    corpo: j.tronco,
    cabeca: j.cabeca,
    alturaOlhos: olhos,
    bracoD: j.bracoD,
    bracoE: j.bracoE,
    maoOcupada: p.maoOcupada,
    juntas: j,
    idoso: id.idade === 'idoso',
    m: p.m,
  };
}
