/**
 * O esqueleto do boneco, comum ao peregrino e aos NPCs: as juntas (quadril, joelhos, tronco, cabeça, ombros), onde
 * cada uma fica pelas `Medidas`, onde vai cada malha da `Montagem`, e a pose do passo e do parado.
 *
 * Convenção de lado: o boneco olha para +z; o lado esquerdo dele (E) fica em −x e o direito (D) em +x.
 */
import * as THREE from 'three';
import { F, alturaQuadril, type Medidas } from './Medidas';
import type { Montado } from './Montagem';

/** A altura do centro de giro do corpo (m): o boneco inclina e rola em volta dele. */
export const ALTURA_CENTRO = 0.85;

export interface Juntas {
  /** Gira e inclina o corpo inteiro (a corrida, a curva, a esquiva). */
  centro: THREE.Group;
  /** Sobe e desce (o passo, o agachar); fica `ALTURA_CENTRO` abaixo do centro. */
  corpo: THREE.Group;
  pernaE: THREE.Group;
  pernaD: THREE.Group;
  joelhoE: THREE.Group;
  joelhoD: THREE.Group;
  tronco: THREE.Group;
  cabeca: THREE.Group;
  bracoE: THREE.Group;
  bracoD: THREE.Group;
}

/** Monta a árvore de juntas vazia: centro → corpo → pernas (com os joelhos), tronco, cabeça e braços. */
export function criarJuntas(): Juntas {
  const g = () => new THREE.Group();
  const j: Juntas = {
    centro: g(), corpo: g(), pernaE: g(), pernaD: g(), joelhoE: g(), joelhoD: g(), tronco: g(), cabeca: g(), bracoE: g(), bracoD: g(),
  };
  j.pernaE.add(j.joelhoE);
  j.pernaD.add(j.joelhoD);
  j.corpo.add(j.pernaE, j.pernaD, j.tronco, j.cabeca, j.bracoE, j.bracoD);
  j.centro.position.y = ALTURA_CENTRO;
  j.corpo.position.y = -ALTURA_CENTRO;
  j.centro.add(j.corpo);
  return j;
}

/** Põe as juntas nas medidas do corpo (altura, ombros, quadril). */
export function posicionarJuntas(j: Juntas, m: Medidas) {
  const quadril = alturaQuadril(m) * F;
  j.pernaE.position.set(-m.pernaX * F, quadril, 0);
  j.pernaD.position.set(m.pernaX * F, quadril, 0);
  j.joelhoE.position.y = -m.perna.coxa * F;
  j.joelhoD.position.y = -m.perna.coxa * F;
  j.tronco.position.set(0, quadril, 0);
  j.cabeca.position.set(0, quadril + m.tronco.h * F, 0);
  j.bracoE.position.set(-m.bracoX * F, quadril + m.bracoY * F, 0);
  j.bracoD.position.set(m.bracoX * F, quadril + m.bracoY * F, 0);
}

/**
 * Pendura as malhas de uma montagem nas juntas, trocando as que estavam lá (as geometrias velhas são descartadas
 * se `descartar`). Os filhos em `manter` (o cajado, a lamparina, os joelhos) ficam. Devolve o chapéu de aba, se
 * houver, já em cima da cabeça.
 */
export function vestirJuntas(j: Juntas, r: Pick<Montado, 'm' | 'malhas' | 'molaChapeu'>, manter: ReadonlySet<THREE.Object3D> = new Set(), descartar = true) {
  posicionarJuntas(j, r.m);
  const trocar = (junta: THREE.Object3D, ...malhas: (THREE.Mesh | null | undefined)[]) => {
    for (const filho of [...junta.children]) {
      if (manter.has(filho) || filho === j.joelhoE || filho === j.joelhoD) continue;
      if (descartar && (filho as THREE.Mesh).isMesh) (filho as THREE.Mesh).geometry.dispose();
      junta.remove(filho);
    }
    for (const m of malhas) if (m) junta.add(m);
  };
  const M = r.malhas;
  trocar(j.pernaE, M.coxaE);
  trocar(j.joelhoE, M.canelaE);
  trocar(j.pernaD, M.coxaD);
  trocar(j.joelhoD, M.canelaD);
  trocar(j.tronco, M.tronco);
  const chapeu = M.chapeu ?? null;
  if (chapeu) chapeu.position.set(0, r.m.cabeca.h * F, 0);
  trocar(j.cabeca, M.cabeca, chapeu);
  trocar(j.bracoE, M.bracoE);
  trocar(j.bracoD, M.bracoD);
  return { chapeu: r.molaChapeu ? chapeu : null };
}

/** Os ângulos de uma pose (rad) e a descida do corpo (m). */
export interface Pose {
  /** Coxas (para a frente é negativo) e joelhos (dobram só para trás, positivo). */
  pE: number;
  pD: number;
  jE: number;
  jD: number;
  /** Braços: x balança para a frente e para trás; z abre para o lado. */
  bE: number;
  bD: number;
  bEz: number;
  bDz: number;
  /** Giro do braço em torno do próprio eixo (os gestos). */
  bEy?: number;
  bDy?: number;
  /** Quanto o corpo sobe (m), o quanto inclina para a frente e o giro do quadril. */
  corpoY: number;
  corpoRx: number;
  corpoRy: number;
  cabecaRx: number;
  cabecaRy: number;
}

/**
 * A pose do passo: as pernas e os braços em oposição, o joelho da perna da frente dobrado, o corpo subindo a cada
 * passada, inclinado à frente e com o quadril girando (a cabeça compensa). Com `parado`, soma o idle: a respiração,
 * a troca de peso de perna e uma olhada em volta de vez em quando.
 *
 * - `fase`: o ângulo do passo (avança com a distância andada);
 * - `balanco`: 0 parado … 1 andando a toda (já com a redução do idoso);
 * - `respira`: um relógio à parte para o idle (s).
 */
export function poseDePasso(fase: number, balanco: number, respira: number, idoso: boolean, parado: boolean): Pose {
  const s = Math.sin(fase);
  const p: Pose = {
    pE: s * 0.8 * balanco,
    pD: -s * 0.8 * balanco,
    bE: -s * 0.6 * balanco,
    bD: s * 0.5 * balanco - 0.15,
    bEz: 0.08,
    bDz: -0.08,
    corpoY: Math.abs(Math.cos(fase)) * 0.06 * balanco,
    corpoRx: (idoso ? 0.13 : 0) + balanco * 0.1,
    cabecaRx: idoso ? -0.12 : 0,
    jE: Math.max(0, s) * 0.7 * balanco,
    jD: Math.max(0, -s) * 0.7 * balanco,
    corpoRy: s * 0.07 * balanco,
    cabecaRy: 0,
  };
  p.cabecaRy = -p.corpoRy * 0.7;
  if (parado) {
    const k = 1 - balanco;
    const r = respira;
    p.corpoY += Math.sin(r * 1.7) * 0.012 * k;
    p.bE += Math.sin(r * 1.7 - 0.6) * 0.04 * k;
    p.bD += Math.sin(r * 1.7 - 0.9) * 0.025 * k;
    const peso = Math.sin(r * 0.37) * k;
    p.pE += Math.max(0, peso) * 0.06;
    p.jE += Math.max(0, peso) * 0.12;
    p.pD += Math.max(0, -peso) * 0.06;
    p.jD += Math.max(0, -peso) * 0.12;
    p.corpoY -= Math.abs(peso) * 0.012;
    const olhada = Math.floor(r / 3.2);
    p.cabecaRy += Math.sin(olhada * 7331) * 0.35 * k * (Math.sin(olhada * 1337) > 0.2 ? 1 : 0);
  }
  return p;
}

/** Leva as juntas dos membros e da cabeça e o giro do quadril até a pose, suavizando (a cabeça vira mais devagar). */
export function aplicarMembros(j: Juntas, p: Pose, dt: number) {
  const suav = Math.min(1, dt * 16);
  const lerp = (o: THREE.Object3D, eixo: 'x' | 'y' | 'z', v: number) => (o.rotation[eixo] += (v - o.rotation[eixo]) * suav);
  lerp(j.pernaE, 'x', p.pE);
  lerp(j.pernaD, 'x', p.pD);
  lerp(j.joelhoE, 'x', p.jE);
  lerp(j.joelhoD, 'x', p.jD);
  lerp(j.bracoE, 'x', p.bE);
  lerp(j.bracoD, 'x', p.bD);
  lerp(j.bracoE, 'z', p.bEz);
  lerp(j.bracoD, 'z', p.bDz);
  lerp(j.bracoE, 'y', p.bEy ?? 0);
  lerp(j.bracoD, 'y', p.bDy ?? 0);
  lerp(j.cabeca, 'x', p.cabecaRx);
  j.cabeca.rotation.y += (p.cabecaRy - j.cabeca.rotation.y) * Math.min(1, dt * 5);
  j.corpo.rotation.y += (p.corpoRy - j.corpo.rotation.y) * suav;
}

/** Leva a inclinação do corpo e a altura dele até a pose, suavizando. */
export function aplicarCorpo(j: Juntas, p: Pose, dt: number) {
  const suav = Math.min(1, dt * 16);
  if (j.centro.rotation.x > Math.PI) j.centro.rotation.x -= Math.PI * 2;
  j.centro.rotation.x += (p.corpoRx - j.centro.rotation.x) * suav;
  j.corpo.position.y += (-ALTURA_CENTRO + p.corpoY - j.corpo.position.y) * suav;
}
