import * as THREE from 'three';
import type { CapelaRegional } from '../mundo/Capela';
import { F } from '../personagem/Medidas';
import { pontaDaMao } from '../personagem/Npcs';
import type { Pose } from '../personagem/Rig';
import { type Sistema, Parte } from './Sistema';

/**
 * Os passos da cena da comunhão, em ordem. Os de andar (`aGrade`, `padreVem`, `padreTraz`) acabam quando quem anda
 * chega; os outros têm duração fixa (`DURACAO`), menos `mostrar`, que espera o "Amém" do jogador.
 */
export const FASES = ['aGrade', 'ajoelhar', 'padreVem', 'genuflexao', 'padreTraz', 'mostrar', 'dar', 'gracas', 'levantar', 'fim'] as const;
export type FaseComunhao = (typeof FASES)[number];

/** Duração (s) dos passos com tempo fixo; `gracasCurta` é a ação de graças quando o jogador encurta a cena. */
export const DURACAO = { ajoelhar: 0.9, genuflexao: 1.8, mostrarMin: 1.2, dar: 1.5, gracas: 6.5, gracasCurta: 3.8, levantar: 0.9 };

/** Em que momento de `dar` (s) a hóstia é recebida: a graça vale daí em diante. */
export const RECEBE_EM = 0.9;

/** Se nada chegar a tempo (um tropeço na física), quem anda é posto no lugar (s). */
const PACIENCIA = { aGrade: 5, padre: 16 };

/** O passo seguinte; na cena encurtada o padre já está na grade (pula a vinda dele). */
export function proximaFase(f: FaseComunhao, curta = false): FaseComunhao {
  if (curta && f === 'ajoelhar') return 'mostrar';
  return FASES[Math.min(FASES.length - 1, FASES.indexOf(f) + 1)];
}

const suave = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
/** Um batimento: sobe e desce em volta de `c` (u da ação de graças). */
const batida = (u: number, c: number) => Math.exp(-(((u - c) / 0.035) ** 2));
/** Os dois batimentos da luz, em `u` da ação de graças. */
export const BATIDAS = [0.22, 0.33];

/**
 * A luz do peito ao longo da ação de graças (`u` de 0 a 1): nasce pequena, pulsa duas vezes como um coração, se
 * expande num halo e se recolhe no peito até apagar. `k` é a força (0 a 1), `raio` o tamanho do halo (m).
 */
export function luzDaComunhao(u: number): { k: number; raio: number } {
  if (u <= 0 || u >= 1) return { k: 0, raio: 0.1 };
  if (u < 0.12) return { k: 0.45 * suave(u / 0.12), raio: 0.15 };
  const pulso = Math.max(...BATIDAS.map((c) => batida(u, c)));
  if (u < 0.45) return { k: 0.45 + 0.35 * pulso, raio: 0.18 + 0.14 * pulso };
  if (u < 0.7) {
    const e = suave((u - 0.45) / 0.25);
    return { k: 0.45 + 0.55 * e, raio: 0.18 + 1.0 * e };
  }
  const r = suave((u - 0.7) / 0.3);
  return { k: 1 - r, raio: 1.18 - 1.05 * r };
}

/**
 * A comunhão: o peregrino em estado de graça vai à grade e se ajoelha; o padre da capela vem do confessionário pelo
 * corredor, faz a genuflexão diante do sacrário, pega o cibório e vem para trás da grade; mostra a hóstia ("O Corpo
 * de Cristo." — "Amém.") e dá a comunhão. Na ação de graças uma luz nasce no peito do peregrino, pulsa como um
 * coração, se expande e se recolhe: Cristo está nele. O padre devolve o cibório ao sacrário e volta ao
 * confessionário. A primeira vez a cena é vista inteira; depois, segurar F encurta.
 *
 * O padre anda só pelo caminho da capela (`caminhoPadre`), que fica longe do lugar onde o peregrino se ajoelha.
 */
export class SistemaComunhao extends Parte implements Sistema {
  /** A cena tem o controle do peregrino (o jogo não lê a entrada para movê-lo). */
  ativa = false;
  fase: FaseComunhao = 'fim';
  private t = 0;
  private cap: CapelaRegional | null = null;
  private curta = false;
  private recebeu = false;
  private segurandoF = 0;
  private ritoTerminou = false;
  /** O passo do caminho do padre (ida ou volta) e se ele ainda está voltando depois que o peregrino se levantou. */
  private idx = 0;
  private volta: THREE.Vector3[] = [];
  private voltando = false;
  private genuflexaoVolta = -1;
  private tempoAndando = 0;
  private relogio = 0;
  private ouroDado = false;
  private batidasDadas = 0;
  private copa: THREE.Object3D | null = null;
  private hostia: THREE.Object3D | null = null;
  private readonly desejoAtual = new THREE.Vector3();

  /** Começa a comunhão nesta capela (o peregrino em estado de graça, ainda sem comungar). */
  iniciar(cap: CapelaRegional) {
    if (this.ativa) return;
    if (this.voltando) this.terminarVolta();
    this.cap = cap;
    this.ativa = true;
    this.fase = 'aGrade';
    this.t = 0;
    this.relogio = 0;
    this.curta = false;
    this.recebeu = false;
    this.ritoTerminou = false;
    this.segurandoF = 0;
    this.ouroDado = false;
    this.batidasDadas = 0;
    const per = this.ctx.peregrino;
    per.acao = 'livre';
    per.comunhao.receber = per.comunhao.gracas = per.comunhao.levantar = 0;
    cap.padre.fixo = true;
    cap.padre.semOlhar = true;
    this.montarObjetos(cap);
  }

  /** Para onde o peregrino quer andar neste quadro (só em `aGrade`; nos outros, parado). */
  desejo() {
    return this.desejoAtual;
  }

  /** F segurado (fora da caixa de diálogo): a partir da segunda comunhão, encurta a cena. */
  segurarF(segurando: boolean, dt: number) {
    if (!this.ativa || this.curta || !this.ctx.estado.flags.has('capela_comunhao')) return;
    this.segurandoF = segurando ? this.segurandoF + dt : 0;
    if (this.segurandoF > 0.6) this.encurtar();
  }

  /** Pula a vinda do padre (ele aparece atrás da grade) e abrevia a ação de graças. */
  encurtar() {
    if (!this.ativa || this.curta || !this.cap) return;
    this.curta = true;
    const cap = this.cap, per = this.ctx.peregrino;
    if (FASES.indexOf(this.fase) < FASES.indexOf('mostrar')) {
      this.porNaGrade();
      per.iniciar('comungando');
      per.tempoAcao = DURACAO.ajoelhar;
      cap.colocarPadre(cap.padreComunhao, 0);
      this.copa!.visible = this.hostia!.visible = true;
      this.irPara('mostrar');
    } else if (this.fase === 'gracas') {
      // salta para o recolher da luz
      this.t = Math.max(this.t, 0.7 * DURACAO.gracasCurta);
    }
  }

  /** Interrompe tudo (troca de área, queda, volta ao título): o padre volta ao lugar e o peregrino fica livre. */
  cancelar() {
    if (!this.ativa && !this.voltando) return;
    const per = this.ctx.peregrino;
    if (this.ativa) {
      if (per.acao === 'comungando') per.acao = 'livre';
      per.comunhao.receber = per.comunhao.gracas = per.comunhao.levantar = 0;
      per.brilhoPeito(0);
      this.ctx.dialogos.apelidos = {};
    }
    this.ativa = false;
    this.fase = 'fim';
    this.terminarVolta();
  }

  aoMorrer() {
    this.cancelar();
  }

  aoVoltarAoTitulo() {
    this.cancelar();
  }

  /**
   * O plano de câmera da cena (ou null, a câmera de sempre). Enquanto o padre vem: por trás do peregrino ajoelhado,
   * olhando o altar e o sacrário. No rito: de perfil, do lado do corredor, os dois na grade. Na ação de graças: de
   * frente, à altura do peito, chegando perto.
   */
  plano(): { guinada: number; arfagem: number; distancia: number } | null {
    if (!this.ativa) return null;
    if (this.fase === 'gracas') {
      const u = this.t / this.duracaoGracas;
      return { guinada: -Math.PI / 2 - 0.6, arfagem: 0.06, distancia: 2.6 - 0.5 * suave(u / 0.6) };
    }
    if (this.fase === 'mostrar' || this.fase === 'dar') return { guinada: -Math.PI / 2 + 0.12, arfagem: 0.12, distancia: 2.9 };
    // por trás e à esquerda: a linha até o sacrário passa ao lado do peregrino, e o padre aparece
    return { guinada: -0.45, arfagem: 0.2, distancia: 3.3 };
  }

  private get duracaoGracas() {
    return this.curta ? DURACAO.gracasCurta : DURACAO.gracas;
  }

  atualizar(dt: number) {
    const cap = this.cap;
    if (!cap) return;
    // a cena é desta capela: saiu da área (ou ela foi descarregada), acabou
    if (this.ctx.area.capela !== cap) {
      this.cancelar();
      return;
    }
    if (this.voltando) this.atualizarVolta(dt);
    if (!this.ativa) return;
    this.t += dt;
    this.relogio += dt;
    this.desejoAtual.set(0, 0, 0);
    const per = this.ctx.peregrino, padre = cap.padre;
    switch (this.fase) {
      case 'aGrade': {
        const alvo = cap.joelhoComunhao;
        const dx = alvo.x - per.pos.x, dz = alvo.z - per.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.12 || this.t > PACIENCIA.aGrade) {
          this.porNaGrade();
          per.iniciar('comungando');
          this.irPara('ajoelhar');
        } else this.desejoAtual.set(dx / d, 0, dz / d).multiplyScalar(Math.min(1, d * 2 + 0.35));
        break;
      }
      case 'ajoelhar':
        if (this.t >= DURACAO.ajoelhar) {
          this.irPara(proximaFase('ajoelhar', this.curta));
          this.idx = 0;
          this.tempoAndando = 0;
        }
        break;
      case 'padreVem':
        if (this.seguirCaminho(cap.caminhoPadre, dt)) {
          if (cap.andarPadre(cap.genuflexao, dt)) {
            cap.colocarPadre(cap.genuflexao, -Math.PI / 2);
            this.irPara('genuflexao');
          }
        }
        break;
      case 'genuflexao':
        // de joelho diante do Santíssimo; ao levantar, já com o cibório (a hóstia na mão direita)
        padre.ajustePose = (p) => genuflexao(p, this.t / DURACAO.genuflexao, padre.humano.m.perna.coxa * F);
        if (this.t > DURACAO.genuflexao * 0.6) this.copa!.visible = this.hostia!.visible = true;
        if (this.t >= DURACAO.genuflexao) {
          padre.ajustePose = segurarCiborio;
          this.idx = 0;
          this.tempoAndando = 0;
          this.volta = [cap.caminhoPadre[cap.caminhoPadre.length - 1], cap.caminhoPadre[cap.caminhoPadre.length - 2], cap.padreComunhao];
          this.irPara('padreTraz');
        }
        break;
      case 'padreTraz':
        if (this.seguirCaminho(this.volta, dt)) {
          cap.colocarPadre(cap.padreComunhao, 0);
          this.irPara('mostrar');
        }
        break;
      case 'mostrar':
        // o padre ergue a hóstia diante do peregrino; a campainha; "O Corpo de Cristo." — "Amém."
        padre.ajustePose = (p) => mostrarHostia(p, suave(this.t / 0.6));
        if (this.t - dt <= 0 && this.t > 0) this.ctx.som.campainha();
        if (this.t >= 0.6 && !this.ritoComecou) {
          this.ritoComecou = true;
          this.ctx.dialogos.apelidos = { padre: padre.def.falante };
          this.ctx.dialogos.tocar('capela_comunhao_rito', () => {
            this.ctx.dialogos.apelidos = {};
            this.ritoTerminou = true;
          });
        }
        if (this.ritoTerminou && this.t >= DURACAO.mostrarMin) this.irPara('dar');
        break;
      case 'dar': {
        // a hóstia desce até a boca do peregrino, que ergue um pouco o rosto
        const k = suave(this.t / 0.8);
        padre.ajustePose = (p) => darHostia(p, k);
        per.comunhao.receber = suave(this.t / 0.6);
        if (this.t >= RECEBE_EM && !this.recebeu) {
          this.recebeu = true;
          this.hostia!.visible = false;
          this.receberEucaristia();
        }
        if (this.t >= DURACAO.dar) {
          this.irPara('gracas');
          this.ctx.som.comunhao();
          cap.avivarLampada = this.duracaoGracas;
        }
        break;
      }
      case 'gracas': {
        const u = Math.min(1, this.t / this.duracaoGracas);
        per.comunhao.gracas = suave(this.t / 0.8);
        per.comunhao.receber = 1 - per.comunhao.gracas;
        const luz = luzDaComunhao(u);
        per.brilhoPeito(luz.k, luz.raio, this.relogio);
        while (this.batidasDadas < BATIDAS.length && u >= BATIDAS[this.batidasDadas] - 0.02) {
          this.batidasDadas++;
          this.ctx.som.batida();
        }
        if (!this.ouroDado && u >= 0.5) {
          this.ouroDado = true;
          this.ctx.efeitos.ouro = 1.1;
        }
        // o padre traça o sinal da cruz sobre ele e volta, levando o cibório ao sacrário
        if (this.t < 1.8) padre.ajustePose = (p) => sinalDaCruz(p, this.t / 1.8);
        else if (!this.voltando) this.comecarVolta();
        if (u >= 1) {
          per.brilhoPeito(0);
          this.irPara('levantar');
        }
        break;
      }
      case 'levantar':
        per.comunhao.levantar = suave(this.t / DURACAO.levantar);
        if (this.t >= DURACAO.levantar) this.terminar();
        break;
    }
  }

  private ritoComecou = false;

  private irPara(f: FaseComunhao) {
    this.fase = f;
    this.t = 0;
    if (f === 'mostrar') this.ritoComecou = false;
  }

  /** O peregrino exatamente no lugar, de frente para o altar (−z). */
  private porNaGrade() {
    const cap = this.cap!, per = this.ctx.peregrino;
    const j = cap.joelhoComunhao;
    per.teleportar(j.x, this.ctx.area.altura(j.x, j.z), j.z);
    per.rumo = Math.PI;
  }

  /** O padre anda pelos pontos de `caminho`, um a um; devolve true quando passou pelo último. */
  private seguirCaminho(caminho: THREE.Vector3[], dt: number) {
    const cap = this.cap!;
    this.tempoAndando += dt;
    if (this.tempoAndando > PACIENCIA.padre) {
      this.idx = caminho.length;
      cap.colocarPadre(caminho[caminho.length - 1], cap.padre.raiz.rotation.y);
    }
    while (this.idx < caminho.length && cap.andarPadre(caminho[this.idx], dt)) this.idx++;
    return this.idx >= caminho.length;
  }

  /** A graça: o coração dourado a mais até a próxima queda, tudo restaurado e o caminho guardado. */
  private receberEucaristia() {
    const e = this.ctx.estado;
    e.comungou = true;
    e.restaurar();
    e.salvar();
  }

  /** O peregrino se levantou: o controle volta, com o aviso e (na primeira vez) a palavra do Espírito. */
  private terminar() {
    const per = this.ctx.peregrino;
    per.acao = 'livre';
    per.comunhao.receber = per.comunhao.gracas = per.comunhao.levantar = 0;
    this.ativa = false;
    this.fase = 'fim';
    this.ctx.som.graca();
    this.ctx.hud.anunciar('💛 Eucaristia: um coração a mais até a próxima queda.', 3.2);
    if (this.ctx.primeiraVez('capela_comunhao')) this.ctx.dialogos.tocar('capela_comunhao');
  }

  /** O padre leva o cibório de volta ao sacrário (com a genuflexão) e volta ao confessionário pelo mesmo caminho. */
  private comecarVolta() {
    const cap = this.cap!;
    this.voltando = true;
    this.genuflexaoVolta = -1;
    this.idx = 0;
    this.tempoAndando = 0;
    cap.padre.ajustePose = segurarCiborio;
    const c = cap.caminhoPadre;
    this.volta = [c[c.length - 2], c[c.length - 1], cap.genuflexao];
  }

  private atualizarVolta(dt: number) {
    const cap = this.cap!, padre = cap.padre;
    if (this.genuflexaoVolta >= 0) {
      this.genuflexaoVolta += dt;
      padre.ajustePose = (p) => genuflexao(p, this.genuflexaoVolta / DURACAO.genuflexao, padre.humano.m.perna.coxa * F);
      if (this.genuflexaoVolta > DURACAO.genuflexao * 0.4) this.copa!.visible = false;
      if (this.genuflexaoVolta >= DURACAO.genuflexao) {
        padre.ajustePose = null;
        this.genuflexaoVolta = -2;
        this.idx = 0;
        this.tempoAndando = 0;
        this.volta = [...cap.caminhoPadre].reverse().concat(cap.lugarPadre);
      }
      return;
    }
    if (!this.seguirCaminho(this.volta, dt)) return;
    if (this.genuflexaoVolta === -1) {
      cap.colocarPadre(cap.genuflexao, -Math.PI / 2);
      this.genuflexaoVolta = 0;
    } else this.terminarVolta();
  }

  /** O padre de volta ao confessionário, como estava. */
  private terminarVolta() {
    const cap = this.cap;
    this.voltando = false;
    if (!cap) return;
    cap.colocarPadre(cap.lugarPadre, cap.rumoPadre);
    cap.padre.ajustePose = null;
    cap.padre.fixo = false;
    cap.padre.semOlhar = false;
    if (this.copa) this.copa.visible = false;
    if (this.hostia) this.hostia.visible = false;
  }

  /** O cibório (mão esquerda do padre) e a hóstia (mão direita), feitos uma vez por padre. */
  private montarObjetos(cap: CapelaRegional) {
    const h = cap.padre.humano;
    const ud = h.raiz.userData as { ciborio?: THREE.Object3D; hostia?: THREE.Object3D };
    if (!ud.ciborio) {
      const ponta = pontaDaMao(h.m);
      const frente = (h.m.braco.d * F) / 2;
      const c = ciborio();
      c.position.copy(ponta).add(new THREE.Vector3(0, -0.02, frente + 0.03));
      h.bracoE.add(c);
      const o = hostia();
      o.position.copy(ponta).add(new THREE.Vector3(0, -0.015, frente + 0.015));
      h.bracoD.add(o);
      ud.ciborio = c;
      ud.hostia = o;
    }
    this.copa = ud.ciborio;
    this.hostia = ud.hostia!;
    this.copa.visible = this.hostia.visible = false;
  }
}

// ——— as poses do padre (por cima do passo, via `Npc.ajustePose`) ———

/** O cibório seguro na mão esquerda, diante do peito; a direita, junto dele. */
function segurarCiborio(p: Pose) {
  p.bE = -0.75;
  p.bEz = 0.12;
  p.bD = -0.55;
  p.bDz = -0.12;
}

/** A genuflexão: o joelho direito desce até o chão e volta (`u` de 0 a 1), a cabeça inclinada. */
function genuflexao(p: Pose, u: number, coxa: number) {
  const k = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);
  p.pD = -0.05 * k;
  p.jD = 1.55 * k;
  p.pE = -1.35 * k;
  p.jE = 1.35 * k;
  p.corpoY = -coxa * 0.92 * k;
  p.cabecaRx = 0.35 * k;
  p.bE = -0.3 * k;
  p.bD = -0.3 * k;
}

/** "O Corpo de Cristo": a hóstia erguida diante dos olhos de quem vai comungar; o cibório embaixo dela. */
function mostrarHostia(p: Pose, k: number) {
  segurarCiborio(p);
  p.bD += (-1.75 - p.bD) * k;
  p.bDz += (-0.1 - p.bDz) * k;
  p.cabecaRx = 0.08 * k;
}

/** A hóstia desce até a boca do peregrino: o braço baixa e o corpo se inclina por cima da grade. */
function darHostia(p: Pose, k: number) {
  mostrarHostia(p, 1);
  p.bD += (-1.45 - p.bD) * k;
  p.corpoRx = 0.2 * k;
  p.cabecaRx = 0.3 * k;
}

/** O sinal da cruz sobre o peregrino, com a mão direita: de cima para baixo, da esquerda para a direita. */
function sinalDaCruz(p: Pose, u: number) {
  segurarCiborio(p);
  const v = Math.min(1, Math.max(0, u));
  const ida = Math.sin(v * Math.PI);
  // vertical na primeira metade, horizontal na segunda
  p.bD = v < 0.5 ? -1.9 + 0.9 * suave(v / 0.5) : -1.45;
  p.bDz = v < 0.5 ? -0.05 : -0.05 + 0.5 * Math.sin(((v - 0.5) / 0.5) * Math.PI) * (v < 0.75 ? -1 : 1);
  p.cabecaRx = 0.1 * ida;
}

// ——— os objetos ———

const OURO = new THREE.MeshLambertMaterial({ color: 0xd8b04a, emissive: 0x3a2a08 });
const BRANCO = new THREE.MeshLambertMaterial({ color: 0xfaf6ea, emissive: 0x4a4638 });

/** O cibório: o pé, a copa e a tampa com a cruzinha, todo dourado (uns 12 cm). */
function ciborio() {
  const g = new THREE.Group();
  const caixa = (w: number, h: number, d: number, y: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), OURO);
    m.position.y = y;
    m.castShadow = true;
    g.add(m);
  };
  caixa(0.06, 0.01, 0.06, 0); // o pé
  caixa(0.018, 0.04, 0.018, 0.025); // a haste
  caixa(0.07, 0.04, 0.07, 0.065); // a copa
  caixa(0.074, 0.012, 0.074, 0.091); // a tampa
  caixa(0.008, 0.03, 0.008, 0.11); // a cruz
  caixa(0.022, 0.008, 0.008, 0.115);
  return g;
}

/** A hóstia: um disco branco fino. */
function hostia() {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.004, 16), BRANCO);
  m.rotation.x = Math.PI / 2; // de pé, de frente para quem recebe
  return m;
}
