import * as THREE from 'three';
import type { IdFalante } from '../dialogo/Falantes';
import { registrarRetrato } from '../dialogo/Retratos';
import { montarNpc, type Humano } from '../personagem/Npcs';
import { aplicarCorpo, aplicarMembros, poseDePasso, type Pose } from '../personagem/Rig';
import { montarFigurino, type Figurino } from '../personagem/Figurino';
import type { Identidade } from '../personagem/tipos';
import { Gesticulador, type Gesto } from './Gestos';

/** Ficha de um personagem com quem se conversa. */
export interface DefNpc {
  /** Id único (também usado no save e no minimapa). */
  id: string;
  /** Quem fala nos roteiros. */
  falante: IdFalante;
  /** Nó do roteiro Ink tocado ao interagir. */
  no: string;
  /** Texto da interação ("F: falar com …"). Padrão: o nome do falante. */
  rotulo?: string;
  /**
   * Aparência: uma `Identidade` do sistema do personagem (src/personagem/Npcs.ts), uma ficha curta de figurino
   * (src/personagem/Figurino.ts) ou um modelo próprio.
   */
  visual: Identidade | (() => Humano) | Figurino;
  /** Santo da história: some enquanto a região dele dorme (src/sistemas/Regioes.ts). */
  santo?: boolean;
  /**
   * A postura dele, por cima do passo e antes dos gestos (as mãos juntas, os braços erguidos, o colo). Só no rig
   * novo; vale também para o retrato e para o primeiro quadro.
   */
  pose?: (pose: Pose, t: number) => void;
  /** Os braços ficam na postura: os gestos mexem só na cabeça e no tronco (os braços erguidos com as pombas, o colo). */
  bracosFixos?: boolean;
}

/** Até onde o NPC anima tudo (m); até `LONGE`, só respira, um quadro em quatro; além, a pose congela. */
const PERTO = 30;
const LONGE = 60;
/** Além disto (m) o NPC não projeta sombra. */
const SOMBRA = 40;

/** Monta o corpo de um NPC a partir da aparência da ficha. */
export function fabricaDe(visual: DefNpc['visual'], postura?: DefNpc['pose']): () => Humano {
  const montar = typeof visual === 'function' ? visual : 'versao' in visual ? () => montarNpc(visual) : () => montarFigurino(visual);
  if (!postura) return montar;
  return () => {
    const h = montar();
    if (h.juntas) {
      // já nasce na postura (o retrato e o primeiro quadro não passam pelos braços caídos)
      const pose = poseDePasso(0, 0, 0, !!h.idoso, true);
      postura(pose, 0);
      aplicarMembros(h.juntas, pose, 1);
      aplicarCorpo(h.juntas, pose, 1);
    }
    return h;
  };
}

/** Um santo da história (os de modelo próprio contam, até a migração terminar). */
export const ehSanto = (d: DefNpc) => d.santo ?? typeof d.visual === 'function';

const ALCANCE_OLHAR = 9;
const LIMITE_CABECA = 1.0;

/**
 * Um NPC: respira, vira o corpo para o peregrino quando ele chega perto, acompanha com a cabeça
 * e gesticula enquanto fala. Não tem física própria; fica onde a área o pôs.
 */
export class Npc {
  /** Todos os NPCs criados (de todas as áreas), para achar o corpo de quem fala no roteiro. */
  private static todos: Npc[] = [];

  /** O NPC visível mais perto de `perto` que fala como `falante` (até `raio` metros), ou null. */
  static doFalante(falante: string, perto: THREE.Vector3, raio = 14): Npc | null {
    let melhor: Npc | null = null;
    let d2 = raio * raio;
    for (const n of Npc.todos) {
      if (n.def.falante !== falante || !n.visivel) continue;
      const d = n.pos.distanceToSquared(perto);
      if (d < d2) {
        d2 = d;
        melhor = n;
      }
    }
    return melhor;
  }

  /** Esquece os NPCs que estão dentro de `grupo` (a região foi liberada). */
  static descartarDe(grupo: THREE.Object3D) {
    Npc.todos = Npc.todos.filter((n) => {
      for (let o: THREE.Object3D | null = n.raiz; o; o = o.parent) if (o === grupo) return false;
      return true;
    });
  }

  /** Todos os NPCs criados, de todas as áreas (só leitura). */
  static get lista(): readonly Npc[] {
    return Npc.todos;
  }

  readonly raiz = new THREE.Group();
  readonly gestos: Gesticulador;
  readonly pos: THREE.Vector3;
  readonly humano: Humano;
  /** Verdadeiro enquanto a conversa com ele está aberta. */
  falando = false;
  /** Andando para algum lugar: o corpo segue o caminho, não o peregrino. */
  andando = false;
  /** Não vira o corpo para ninguém (quem está deitado num leito). */
  fixo = false;
  private t = Math.random() * 10;
  private rumoBase: number;
  private alturaPescoco: number;

  constructor(
    readonly def: DefNpc,
    pos: THREE.Vector3,
    rumo: number,
  ) {
    this.pos = pos.clone();
    this.rumoBase = rumo;
    const fabrica = fabricaDe(def.visual, def.pose);
    this.humano = fabrica();
    registrarRetrato(def.falante, fabrica);
    this.alturaPescoco = this.humano.cabeca.position.y;
    this.raiz.add(this.humano.raiz);
    this.raiz.position.copy(this.pos);
    this.raiz.rotation.y = rumo;
    this.gestos = new Gesticulador(this.humano);
    // no rig novo a inclinação vem da pose (a postura soma a dela a cada quadro)
    this.inclinacaoCabeca = this.humano.juntas ? 0 : this.humano.cabeca.rotation.x;
    Npc.todos.push(this);
  }

  /** Põe o NPC noutro lugar, virado para `rumo`. */
  colocar(p: THREE.Vector3, rumo = this.rumoBase) {
    this.pos.copy(p);
    this.raiz.position.copy(p);
    this.rumoBase = rumo;
    this.raiz.rotation.y = rumo;
    this.andando = false;
  }

  /**
   * Anda em linha reta até `destino` (sem física: quem chama escolhe um caminho livre), com o passo balançando um
   * pouco. `chao` dá a altura do chão em cada ponto. Devolve true quando chega.
   */
  andarPara(destino: THREE.Vector3, dt: number, chao: (x: number, z: number) => number, vel = 1.8) {
    const dx = destino.x - this.pos.x, dz = destino.z - this.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) {
      this.andando = false;
      this.raiz.position.copy(this.pos);
      return true;
    }
    const passo = Math.min(d, vel * dt);
    this.pos.x += (dx / d) * passo;
    this.pos.z += (dz / d) * passo;
    this.pos.y = chao(this.pos.x, this.pos.z);
    this.rumoBase = Math.atan2(dx, dz);
    this.andando = true;
    this.raiz.position.copy(this.pos);
    // o modelo antigo não tem pernas: o passo é um balanço
    if (!this.humano.juntas) this.raiz.position.y += Math.abs(Math.sin(this.t * 8)) * 0.035;
    this.velocidade = vel;
    return false;
  }

  private inclinacaoCabeca: number;
  private olharY = 0;
  /** O passo do rig novo: a fase, a amplitude (0 parado … 1 andando) e a velocidade do último `andarPara`. */
  private fase = 0;
  private passoK = 0;
  private velocidade = 1.8;
  private quadro = Math.floor(Math.random() * 4);
  private comSombra = true;
  /**
   * Uma pose da cena por cima do passo e dos gestos (impor as mãos, erguer os braços): mexe na pose antes de ela ir
   * para as juntas. Só no rig novo.
   */
  ajustePose: ((pose: Pose, t: number) => void) | null = null;

  /** Está na cena (ele e todos os pais visíveis e ligados ao mundo). */
  get visivel() {
    let o: THREE.Object3D | null = this.raiz;
    for (; o; o = o.parent) {
      if (!o.visible) return false;
      if (o.type === 'Scene') return true;
    }
    return false;
  }

  /** Onde estão os olhos dele, no mundo (para a câmera de conversa). */
  olhos(destino = new THREE.Vector3()) {
    this.raiz.updateWorldMatrix(true, false);
    return destino.set(0, this.humano.alturaOlhos, 0).applyMatrix4(this.raiz.matrixWorld);
  }

  /** Começa uma fala dele: `segundos` é o tempo da caixa escrevendo; `gesto`, o pedido pelo roteiro. */
  fala(segundos: number, gesto?: Gesto) {
    if (gesto) this.gestos.tocar(gesto);
    this.gestos.falar(segundos);
  }

  /** A fala passou para outro: ele para de mexer a boca (e só escuta). */
  calar() {
    this.gestos.calar();
  }

  atualizar(dt: number, jogador: THREE.Vector3) {
    this.t += dt;
    const dx = jogador.x - this.pos.x, dz = jogador.z - this.pos.z;
    const j = this.humano.juntas;
    if (j) {
      // longe: sem sombra, e a animação vai rareando até congelar (quem está andando ou falando nunca congela)
      const d2 = dx * dx + dz * dz;
      const sombra = d2 < SOMBRA * SOMBRA;
      if (sombra !== this.comSombra) {
        this.comSombra = sombra;
        this.humano.raiz.traverse((o) => ((o as THREE.Mesh).isMesh ? (o.castShadow = sombra) : undefined));
      }
      if (!this.falando && !this.andando && d2 > PERTO * PERTO) {
        this.quadro = (this.quadro + 1) % 4;
        if (d2 > LONGE * LONGE || this.quadro !== 0) return;
        this.humano.corpo.scale.y = 1 + Math.sin(this.t * 1.6) * 0.008;
        return;
      }
    }
    const perto = dx * dx + dz * dz < ALCANCE_OLHAR * ALCANCE_OLHAR;
    const paraJogador = Math.atan2(dx, dz);
    // o corpo vira devagar; a cabeça vai na frente, até um limite
    const alvoCorpo = this.andando || this.fixo ? this.rumoBase : this.falando ? paraJogador : perto ? this.rumoBase + angulo(paraJogador - this.rumoBase) * 0.5 : this.rumoBase;
    this.raiz.rotation.y += angulo(alvoCorpo - this.raiz.rotation.y) * Math.min(1, dt * (this.falando ? 4 : 2));
    const cabeca = this.humano.cabeca;
    const alvoCabeca = perto ? THREE.MathUtils.clamp(angulo(paraJogador - this.raiz.rotation.y), -LIMITE_CABECA, LIMITE_CABECA) : Math.sin(this.t * 0.4) * 0.25;
    this.olharY += (alvoCabeca - this.olharY) * Math.min(1, dt * 5);
    // respiração e os gestos de conversa (a cabeça soma o gesto ao olhar)
    this.humano.corpo.scale.y = 1 + Math.sin(this.t * 1.6) * 0.008;
    let inclinacao = this.inclinacaoCabeca;
    let g: { cabX: number; cabY: number; cabZ: number };
    if (j) {
      // o rig novo: o passo (ou o parado, com a troca de peso), com o gesto por cima
      const alvo = this.andando ? Math.min(1, this.velocidade / 5) : 0;
      this.passoK += (alvo - this.passoK) * Math.min(1, dt * (alvo > this.passoK ? 8 : 6));
      if (this.passoK > 0.02) this.fase += dt * Math.max(this.velocidade, 1.2) * 2.3;
      const idoso = !!this.humano.idoso;
      const pose = poseDePasso(this.fase, this.passoK * (idoso ? 0.7 : 1), this.t, idoso, !this.andando);
      this.def.pose?.(pose, this.t);
      const fixos = this.def.bracosFixos ? { bD: pose.bD, bE: pose.bE, bDz: pose.bDz, bEz: pose.bEz, bDy: pose.bDy, bEy: pose.bEy } : null;
      g = this.gestos.atualizar(dt, pose);
      if (fixos) Object.assign(pose, fixos);
      this.ajustePose?.(pose, this.t);
      // a inclinação da cabeça vem depois da postura e da cena (quem olha para o menino, quem impõe as mãos)
      inclinacao += pose.cabecaRx;
      aplicarMembros(j, pose, dt);
      aplicarCorpo(j, pose, dt);
    } else g = this.gestos.atualizar(dt);
    cabeca.rotation.x = inclinacao + g.cabX;
    cabeca.rotation.y = this.olharY + g.cabY;
    cabeca.rotation.z = g.cabZ;
    cabeca.position.y = this.alturaPescoco + Math.max(0, g.cabX) * 0.012;
  }

}

function angulo(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
