import * as THREE from 'three';
import { materialVoxel } from '../voxel/Malha';
import { ORDEM_ENCAIXES, cabelo as defCabelo, peca as defPeca, traco, type DefPeca } from './catalogo';
import { FIXAS } from './catalogo/cores';
import { envelhecer } from './catalogo/rosto';
import { corpoDa } from './Corpo';
import type { Visual } from './Identidade';
import { F, type Medidas, medidas } from './Medidas';
import { Grade, Mat, Pintura } from './Pintura';
import { marcar } from './Marcas';
import { PARTES, type Encaixe, type Parte } from './tipos';

export interface Montado {
  m: Medidas;
  /** Uma malha por parte (sem malha quando a parte fica vazia, como o chapéu sem chapéu). */
  malhas: Partial<Record<Parte, THREE.Mesh>>;
  /** Os voxels de cada parte, para achar onde o jogador clicou (as marcas da criação). */
  grades: Record<Parte, Grade>;
  /** O que está na parte `chapeu` balança no passo. */
  molaChapeu: boolean;
  cajado: THREE.Mesh;
}

/** O pivô de cada parte, em voxels: onde ela se prende à articulação. */
export function pivoDa(parte: Parte, m: Medidas): [number, number, number] {
  const { perna: p, tronco: t, braco: b, cabeca: c } = m;
  switch (parte) {
    case 'coxaE':
    case 'coxaD':
      return [p.w / 2, p.coxa, p.d / 2];
    case 'canelaE':
    case 'canelaD':
      return [p.w / 2, p.canela, p.d / 2];
    case 'tronco':
      return [t.w / 2, 0, t.d / 2];
    case 'bracoE':
    case 'bracoD':
      return [b.w / 2, b.comp, b.d / 2];
    case 'cabeca':
      return [c.w / 2, 0, c.d / 2];
    case 'chapeu':
      return [c.w / 2, c.h, c.d / 2];
  }
}

/** As peças vestidas, na ordem de pintura, sem as que outra peça ocupa (as pernas debaixo do vestido). */
export function pecasVestidas(v: Visual): { def: DefPeca; cores: number[]; encaixe: Encaixe }[] {
  const pecas = v.id.pecas;
  const ocupadas = new Set<Encaixe>();
  for (const p of Object.values(pecas)) for (const e of defPeca(p?.id)?.ocupa ?? []) ocupadas.add(e);
  const lista: { def: DefPeca; cores: number[]; encaixe: Encaixe }[] = [];
  for (const e of ORDEM_ENCAIXES) {
    const p = pecas[e];
    const def = defPeca(p?.id);
    if (p && def && !ocupadas.has(e)) lista.push({ def, cores: p.cores, encaixe: e });
  }
  return lista;
}

/** Pinta uma parte do boneco: o corpo, o rosto, as marcas, as roupas de baixo para cima, o cabelo e o chapéu. */
export function pintarParte(parte: Parte, v: Visual, m: Medidas): Grade {
  const id = v.id;
  const g = corpoDa(parte, m, v.corPele);
  const pecas = pecasVestidas(v);
  const naCabeca = pecas.find((p) => p.encaixe === 'cabeca');
  const corte = naCabeca?.def.cortaCabelo === undefined ? Infinity : m.cabeca.h - naCabeca.def.cortaCabelo;
  const p = new Pintura(parte, m, v, g, corte);

  if (parte === 'cabeca') {
    for (const t of ['formato', 'olhos', 'sobrancelhas', 'nariz', 'boca', 'orelhas'] as const) traco(t, id.rosto[t]).pintar(p);
    envelhecer(p);
    traco('barba', id.rosto.barba).pintar(p);
    traco('bigode', id.rosto.bigode).pintar(p);
  }
  marcar(p);
  for (const pc of pecas) if (pc.encaixe !== 'cabeca') pc.def.pintar(p, pc.cores);
  if (parte === 'cabeca') (defCabelo(id.cabelo.id) ?? defCabelo('social'))!.pintar(p);
  if (naCabeca) naCabeca.def.pintar(p, naCabeca.cores);
  return g;
}

/** O voxel que um raio acertou numa malha do boneco (para o pincel de marcas), ou null. */
export function voxelAcertado(r: Montado, hit: THREE.Intersection): { parte: Parte; x: number; y: number; z: number; pele: boolean } | null {
  const malha = hit.object as THREE.Mesh;
  const parte = malha.userData.parte as Parte | undefined;
  if (!parte || !hit.face) return null;
  const l = malha.worldToLocal(hit.point.clone());
  const n = hit.face.normal;
  const pv = pivoDa(parte, r.m);
  const x = Math.floor(l.x / F + pv[0] - n.x * 0.5);
  const y = Math.floor(l.y / F + pv[1] - n.y * 0.5);
  const z = Math.floor(l.z / F + pv[2] - n.z * 0.5);
  const g = r.grades[parte];
  if (!g.tem(x, y, z)) return null;
  // pele à mostra: não os olhos, a boca, a barba ou a roupa
  return { parte, x, y, z, pele: g.ehCorpo(x, y, z) && g.matEm(x, y, z) === Mat.Pele };
}

/** O cajado com a cabaça: igual para todos (faz parte do jogo, não da roupa). */
export function malhaCajado() {
  const p = new Pintura('chapeu', null as never, null as never, new Grade(), Infinity);
  p.caixa(0, 0, 0, 2, 48, 2, FIXAS.cajado, Mat.Couro);
  p.caixa(-2, 34, -2, 6, 6, 6, FIXAS.cabaca, Mat.Couro);
  p.caixa(0, 40, 0, 2, 2, 2, FIXAS.corda);
  return p.g.modelo().malha(F, [1, 22, 1], materialVoxel);
}

export function montarPeregrino(v: Visual): Montado {
  const m = medidas(v.id);
  const malhas: Partial<Record<Parte, THREE.Mesh>> = {};
  const grades = {} as Record<Parte, Grade>;
  for (const parte of PARTES) {
    const g = pintarParte(parte, v, m);
    grades[parte] = g;
    if (g.vazia) continue;
    const malha = g.modelo().malha(F, pivoDa(parte, m));
    malha.userData.parte = parte;
    malhas[parte] = malha;
  }
  const naCabeca = pecasVestidas(v).find((p) => p.encaixe === 'cabeca');
  return { m, malhas, grades, molaChapeu: !!naCabeca?.def.mola, cajado: malhaCajado() };
}

/** O boneco montado de pé, sem animação (as miniaturas da criação). */
export function bonecoParado(r: Montado, partes: Parte[] = PARTES): THREE.Group {
  const { m, malhas } = r;
  const raiz = new THREE.Group();
  const quadril = (m.perna.coxa + m.perna.canela) * F;
  const por = (parte: Parte, x: number, y: number) => {
    const malha = malhas[parte];
    if (!malha || !partes.includes(parte)) return;
    malha.position.set(x, y, 0);
    raiz.add(malha);
  };
  for (const [l, s] of [['E', -1], ['D', 1]] as const) {
    por(`coxa${l}`, s * m.pernaX * F, quadril);
    por(`canela${l}`, s * m.pernaX * F, quadril - m.perna.coxa * F);
    por(`braco${l}`, s * m.bracoX * F, quadril + m.bracoY * F);
  }
  por('tronco', 0, quadril);
  por('cabeca', 0, quadril + m.tronco.h * F);
  por('chapeu', 0, quadril + (m.tronco.h + m.cabeca.h) * F);
  return raiz;
}
