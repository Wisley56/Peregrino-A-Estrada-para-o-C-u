import * as THREE from 'three';
import type { Visual } from '../personagem/Identidade';
import { F } from '../personagem/Medidas';
import { montarPeregrino, type Montado } from '../personagem/Montagem';
import { aplicarCorpo, aplicarMembros, criarJuntas, poseDePasso, vestirJuntas, type Juntas } from '../personagem/Rig';
import { lamparinaModelo } from '../mundo/Cenario';
import type { Timoneiro } from './Barco';
import { AJUSTES } from '../config/ajustes';

/** A unidade das poses e dos encaixes (o voxel do mundo, m); o boneco em si é desenhado em voxels de `F`. */
const S = 0.085;

export interface Fisica {
  altura(x: number, z: number): number;
  /** Empurra um círculo (x, z) para fora dos obstáculos. */
  colidir(pos: THREE.Vector3, raio: number): void;
  /** Altura mínima para quem flutua (ex.: a superfície da água). */
  nivelMinimo?: number;
  /**
   * A superfície da água em (x, z), com as ondas, ou `null` onde não há água. Sem esta função, vale `nivelMinimo`.
   * Onde a água passa de `AJUSTES.nado.profundidade`, o peregrino nada.
   */
  nivelAgua?(x: number, z: number): number | null;
}

/** Corações que uma queda de `altura` m tira (0 se não fere). */
export function danoDeQueda(altura: number, coracoesMax: number) {
  if (altura <= AJUSTES.queda.segura) return 0;
  if (altura >= AJUSTES.queda.fatal) return coracoesMax;
  return Math.ceil((altura - AJUSTES.queda.segura) / AJUSTES.queda.porMeio) * 0.5;
}

/** Mola amortecida de um grau de liberdade: segue o alvo com atraso e balança um pouco ao parar. */
class Mola {
  x = 0;
  v = 0;
  constructor(private rigidez: number, private amortecimento: number) {}
  passo(alvo: number, dt: number) {
    // integra em subpassos para não explodir com dt grande (aba escondida, queda de quadros)
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = Math.min(dt, 0.1) / n;
    for (let i = 0; i < n; i++) {
      this.v += ((alvo - this.x) * this.rigidez - this.v * this.amortecimento) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

export type Acao = 'livre' | 'golpe' | 'luz' | 'esquiva' | 'rezando' | 'ferido' | 'carinho' | 'comungando';

/**
 * A pose da comunhão, que a cena (src/sistemas/Comunhao.ts) vai mudando: de 0 a 1 em cada passo, por cima do
 * ajoelhar. `receber`: o rosto sobe um pouco para a hóstia; `gracas`: as mãos cruzadas no peito e a cabeça bem
 * inclinada; `levantar`: volta a ficar de pé.
 */
export interface PoseComunhao {
  receber: number;
  gracas: number;
  levantar: number;
}

/** Duração do carinho num bicho (s). */
export const DURACAO_CARINHO = 2.2;

export class Peregrino {
  readonly raiz = new THREE.Group();
  /** As juntas do boneco (src/personagem/Rig.ts). */
  private j: Juntas = criarJuntas();
  readonly cajado: THREE.Object3D;
  /** O cajado pendurado nas costas, em diagonal (no nado, quando as mãos estão nas braçadas). */
  private cajadoCostas: THREE.Object3D;

  readonly pos = new THREE.Vector3();
  /**
   * Onde desenhar o peregrino e para onde a câmera olha: `pos` interpolada entre o passo de física anterior e o
   * atual (ver `interpolar` e `PassoFixo`). Sem interpolação, é a própria `pos`.
   */
  readonly posVisual = new THREE.Vector3();
  private posAntes = new THREE.Vector3();
  /** A posição da malha no passo anterior e no atual (com a altura suavizada), para a interpolação. */
  private raizAntes = new THREE.Vector3();
  private raizAgora = new THREE.Vector3();
  vy = 0;
  noChao = true;
  rumo = 0; // ângulo para onde olha (0 = +z)
  velocidadeHoriz = 0;
  /** A criação mostra o passo sem o peregrino sair do lugar. */
  previaAndando = false;
  acao: Acao = 'livre';
  /** No carinho: bicho grande (cavalo, boi…) é afagado de pé; o pequeno, agachado. */
  carinhoAlto = false;
  /** Na comunhão: os passos da pose (ver `PoseComunhao`). */
  readonly comunhao: PoseComunhao = { receber: 0, gracas: 0, levantar: 0 };
  tempoAcao = 0;
  invulneravel = 0;
  private fase = 0;
  private yVisual = 0;
  /** 0 parado … 1 andando: sobe e desce aos poucos, para o passo começar e terminar macio. */
  private passoK = 0;
  /** Ritmo à parte para o idle (respiração), que não salta quando o passo para. */
  private respira = Math.random() * 10;
  private rumoAntes = 0;
  private inclinaCurva = 0;
  /** Agachada ao cair de um pulo (1 = queda forte), some em ~0,3 s. */
  private impacto = 0;
  /** O ponto mais alto desde que saiu do chão (m), para medir a queda. */
  private picoNoAr = 0;
  /**
   * De que altura caiu no último pouso em terra (m, do ponto mais alto do salto ao chão): o `Jogo` lê, aplica o dano
   * e zera. Cair na água funda não conta (a água freia), nem descer degraus andando.
   */
  queda = 0;
  private chapeu: THREE.Object3D | null = null;
  private molaChapeu = new Mola(160, 9);
  private molaCajado = new Mola(90, 7);
  private molaLamparina = new Mola(40, 2.6);
  private yAntes = 0;
  private dirEsquiva = new THREE.Vector3();

  /** Visual atual (gênero, idade, cores...). Trocar com `vestir()`. */
  visual: Visual;

  constructor(visual: Visual) {
    this.visual = visual;
    this.cajado = new THREE.Group();
    this.cajado.position.set(0, -6 * S, 0.5 * S);
    this.j.bracoD.add(this.cajado);
    // nas costas: atravessado do ombro direito ao quadril esquerdo, por fora da capa
    this.cajadoCostas = new THREE.Group();
    this.cajadoCostas.position.set(0, 4.5 * S, -4.2 * S);
    this.cajadoCostas.rotation.set(0, 0, -0.75);
    this.cajadoCostas.visible = false;
    this.j.tronco.add(this.cajadoCostas);
    this.raiz.add(this.j.centro);
    this.vestir(visual);
  }

  /** A última montagem do boneco (as malhas e os voxels de cada parte), para a criação achar onde se clicou. */
  montado!: Montado;
  /** O comprimento da coxa (m): quanto o corpo desce ao ajoelhar. */
  private alturaCoxa = 4 * S;

  /** Remonta as peças do boneco com outro visual, sem mexer na pose. */
  vestir(visual: Visual) {
    this.visual = visual;
    const r = montarPeregrino(visual);
    this.montado = r;
    this.alturaCoxa = r.m.perna.coxa * F;
    const manter = new Set<THREE.Object3D>([this.cajado, this.cajadoCostas]);
    if (this.lamparina) manter.add(this.lamparina);
    if (this.peito) manter.add(this.peito.grupo);
    this.chapeu = vestirJuntas(this.j, r, manter).chapeu;
    for (const filho of [...this.cajado.children]) {
      (filho as THREE.Mesh).geometry?.dispose();
      this.cajado.remove(filho);
    }
    this.cajado.add(r.cajado);
    for (const filho of [...this.cajadoCostas.children]) {
      (filho as THREE.Mesh).geometry?.dispose();
      this.cajadoCostas.remove(filho);
    }
    this.cajadoCostas.add(new THREE.Mesh(r.cajado.geometry.clone(), r.cajado.material));
    this.raiz.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
  }

  private lamparina: THREE.Group | null = null;
  private luzLamparina: THREE.PointLight | null = null;

  /** Mostra a Lamparina da Fé na mão esquerda; acesa, ela ilumina em volta. */
  segurarLamparina(visivel: boolean, acesa: boolean) {
    if (visivel && !this.lamparina) {
      this.lamparina = lamparinaModelo(0.045);
      this.lamparina.position.set(0, -9.5 * S, 0.6 * S);
      this.luzLamparina = new THREE.PointLight(0xffd88a, 0, 13, 1.3);
      this.luzLamparina.position.y = 0.15;
      this.lamparina.add(this.luzLamparina);
      this.j.bracoE.add(this.lamparina);
    }
    if (this.lamparina) this.lamparina.visible = visivel;
    if (this.luzLamparina) this.luzLamparina.intensity = visivel && acesa ? 9 : 0;
  }

  private peito: { grupo: THREE.Group; luz: THREE.PointLight; nucleo: THREE.Sprite; halo: THREE.Sprite; faiscas: THREE.Points } | null = null;

  /**
   * A luz que nasce no peito na comunhão (Cristo no coração de quem O recebe): `k` vai de 0 (apagada) a 1 (no auge),
   * `raio` é o tamanho do halo (m) e `t`, o relógio da cena (as faíscas sobem com ele). Com `k` 0 tudo some.
   */
  brilhoPeito(k: number, raio = 0.4, t = 0) {
    if (k <= 0.001) {
      if (this.peito) this.peito.grupo.visible = false;
      return;
    }
    const p = (this.peito ??= this.criarPeito());
    const m = this.montado.m;
    // o coração: um pouco acima do meio do tronco, à esquerda do corpo (−x), rente à frente da roupa
    p.grupo.position.set(-m.tronco.w * F * 0.12, m.tronco.h * F * 0.66, (m.tronco.d * F) / 2 + 0.03);
    p.grupo.visible = true;
    p.luz.intensity = 7 * k;
    p.nucleo.scale.setScalar(0.08 + 0.1 * k);
    (p.nucleo.material as THREE.SpriteMaterial).opacity = Math.min(1, k * 1.4);
    p.halo.scale.setScalar(Math.max(0.05, raio * 2));
    (p.halo.material as THREE.SpriteMaterial).opacity = 0.55 * k;
    // as faíscas sobem do peito em espiral e somem no alto
    const pos = p.faiscas.geometry.getAttribute('position') as THREE.BufferAttribute;
    const n = pos.count;
    for (let i = 0; i < n; i++) {
      const f = (t * 0.32 + i / n) % 1;
      const a = i * 2.39996 + t * 1.3;
      const r = 0.06 + f * raio * 0.7;
      pos.setXYZ(i, Math.cos(a) * r, f * 0.9 - 0.1, Math.sin(a) * r * 0.6);
    }
    pos.needsUpdate = true;
    (p.faiscas.material as THREE.PointsMaterial).opacity = 0.9 * k;
  }

  private criarPeito() {
    const grupo = new THREE.Group();
    const luz = new THREE.PointLight(0xffd890, 0, 3.5, 1.5);
    const textura = texturaDeBrilho();
    // a luz vem de dentro: passa por cima das mãos e da roupa (sem teste de profundidade), desenhada por último
    const sprite = (cor: THREE.Color) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, color: cor, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
      s.renderOrder = 10;
      return s;
    };
    const nucleo = sprite(new THREE.Color(0xfff4d0).multiplyScalar(2.2));
    const halo = sprite(new THREE.Color(0xffd27a).multiplyScalar(1.3));
    halo.position.z = 0.05;
    const N = 28;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const faiscas = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xffe6a0, size: 0.035, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }),
    );
    faiscas.frustumCulled = false;
    faiscas.renderOrder = 10;
    grupo.add(luz, halo, nucleo, faiscas);
    grupo.visible = false;
    this.j.tronco.add(grupo);
    return { grupo, luz, nucleo, halo, faiscas };
  }

  /** Força do pulo (1 = normal, 0 = não pula): o ouro da Gula e as pedras de São Damião pesam. */
  forcaPulo = 1;
  private saco: THREE.Mesh | null = null;
  private carga: THREE.Object3D | null = null;
  /** A carga vai nas costas (alguém carregado): os braços seguram as pernas atrás e o cajado fica guardado. */
  private cargaNasCostas = false;

  /** O saco de ouro pendurado na cintura, maior quanto mais pesa (0 esconde). */
  mostrarPeso(n: number) {
    if (n > 0 && !this.saco) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(3 * S, 3.4 * S, 2.6 * S), new THREE.MeshLambertMaterial({ color: 0x8a6a3a, emissive: 0x2a1a04 }));
      const ouro = new THREE.Mesh(new THREE.BoxGeometry(2 * S, 0.8 * S, 1.6 * S), new THREE.MeshLambertMaterial({ color: 0xe8c050, emissive: 0x6a4a08 }));
      ouro.position.y = 2 * S;
      m.add(ouro);
      m.castShadow = true;
      this.saco = m;
      this.j.corpo.add(m);
    }
    if (!this.saco) return;
    this.saco.visible = n > 0;
    const k = 0.8 + Math.min(n, 6) * 0.14;
    this.saco.scale.setScalar(k);
    this.saco.position.set(-4.6 * S, 7.2 * S - 1.7 * S * k, 0.8 * S);
  }

  /**
   * Leva um objeto no ombro (a pedra de São Damião) ou alguém nas costas (os enfermos da Bahia); `null` larga.
   */
  /** Velocidade vinda de fora (m/s), que se desfaz sozinha: a onda que varre o convés do navio. */
  readonly empurrao = new THREE.Vector3();

  carregar(obj: THREE.Object3D | null, lugar: 'ombro' | 'costas' = 'ombro') {
    if (this.carga) this.j.corpo.remove(this.carga);
    this.carga = obj;
    this.cargaNasCostas = !!obj && lugar === 'costas';
    this.cajado.visible = !this.cargaNasCostas;
    if (obj) {
      if (lugar === 'ombro') obj.position.set(5.2 * S, 18.6 * S, -0.6 * S);
      else obj.position.set(0, 0, 0); // quem vai nas costas já vem posto (Enfermos.nasCostas)
      this.j.corpo.add(obj);
    }
  }

  get carregando() {
    return this.carga !== null;
  }

  /**
   * De joelhos (Temor de Deus: fazer-se pequeno). O peregrino anda devagar sobre os joelhos, de mãos postas e
   * curvado, como os romeiros nos santuários; não pula. É assim que se passa pela porta estreita (Mt 7,13).
   */
  ajoelhado = false;
  /** 0 em pé … 1 de joelhos: a pose desce e sobe aos poucos. */
  private joelhosK = 0;

  /**
   * Nadando: a água passa de `AJUSTES.nado.profundidade`. O peregrino boia com a onda, sem pulo nem cajado na mão (o cajado
   * vai pendurado nas costas); parado, fica de pé na água batendo as pernas; andando, nada de peito.
   */
  nadando = false;
  /** A superfície da água debaixo do peregrino (ou `null` em terra seca). */
  superficie: number | null = null;
  /** 0 boiando parado … 1 nadando: a pose deita aos poucos. */
  private nadoK = 0;
  /** Entrou na água fundo agora (para o respingo): vira false depois de lido. */
  mergulhou = false;
  /** 0 fora … 1 dentro da água funda (a pose de nado entra aos poucos) e o ritmo da braçada. */
  private aguaK = 0;
  private bracada = 0;

  /**
   * No barco: sentado no banco da popa, a mão do cajado na cana do leme e a outra na escota (o cajado vai nas
   * costas). `null` fora do barco. Quem prende o boneco ao casco (que arfa e aderna) é o `Jogo`.
   */
  timoneiro: Timoneiro | null = null;
  /** 0 de pé … 1 sentado ao leme (a pose entra aos poucos). */
  private sentadoK = 0;

  /** O idoso anda mais devagar. */
  get fatorVelocidade() {
    return this.visual.idade === 'idoso' ? 0.82 : 1;
  }

  /** Ponto do alto do cajado, para onde sai a luz. */
  pontaDoCajado(destino = new THREE.Vector3()) {
    return this.cajado.localToWorld(destino.set(0, 13 * S, 0));
  }

  frente(destino = new THREE.Vector3()) {
    return destino.set(Math.sin(this.rumo), 0, Math.cos(this.rumo));
  }

  teleportar(x: number, y: number, z: number) {
    this.pos.set(x, y, z);
    // sem rastro: o passo anterior também fica no destino
    this.posAntes.set(x, y, z);
    this.posVisual.set(x, y, z);
    this.raizAntes.set(x, y, z);
    this.raizAgora.set(x, y, z);
    this.raiz.position.set(x, y, z);
    this.yVisual = y;
    this.vy = 0;
    this.picoNoAr = y;
    this.queda = 0;
  }

  /**
   * Desenha o peregrino a uma fração `k` (0 a 1) do caminho entre o passo de física anterior e o atual, para o
   * movimento não tremer quando a tela roda mais quadros por segundo que a física (60 passos por segundo).
   */
  interpolar(k: number) {
    this.raiz.position.lerpVectors(this.raizAntes, this.raizAgora, k);
    this.posVisual.lerpVectors(this.posAntes, this.pos, k);
  }

  iniciar(acao: Acao, dir?: THREE.Vector3) {
    this.acao = acao;
    this.tempoAcao = 0;
    if (acao === 'esquiva') {
      this.dirEsquiva.copy(dir && dir.lengthSq() > 0 ? dir : this.frente().multiplyScalar(-1)).normalize();
      this.invulneravel = 0.5;
    }
  }

  /**
   * Move o peregrino. `desejo` é a direção no mundo (comprimento 0..1).
   * `olharPara` (opcional) mantém o rosto virado para o alvo travado.
   */
  atualizar(dt: number, fis: Fisica, desejo: THREE.Vector3, velocidade: number, pular: boolean, olharPara: THREE.Vector3 | null) {
    this.posAntes.copy(this.pos);
    this.raizAntes.copy(this.raizAgora);
    this.tempoAcao += dt;
    this.invulneravel = Math.max(0, this.invulneravel - dt);

    let vx = 0, vz = 0;
    const travadoNaAcao = this.acao === 'rezando' || this.acao === 'luz' || this.acao === 'ferido' || this.acao === 'carinho' || this.acao === 'comungando';
    if (this.acao === 'esquiva') {
      const P = AJUSTES.peregrino;
      const k = Math.max(0, 1 - this.tempoAcao / P.esquivaDuracao);
      vx = this.dirEsquiva.x * P.esquivaVelocidade * (0.4 + k);
      vz = this.dirEsquiva.z * P.esquivaVelocidade * (0.4 + k);
      if (this.tempoAcao > P.esquivaDuracao) this.acao = 'livre';
    } else if (!travadoNaAcao) {
      const fator = this.acao === 'golpe' ? AJUSTES.peregrino.lentidaoNoGolpe : 1;
      vx = desejo.x * velocidade * fator;
      vz = desejo.z * velocidade * fator;
    }
    if (this.acao === 'golpe' && this.tempoAcao > AJUSTES.peregrino.golpeDuracao) this.acao = 'livre';
    if (this.acao === 'luz' && this.tempoAcao > AJUSTES.peregrino.luzDuracao) this.acao = 'livre';
    if (this.acao === 'ferido' && this.tempoAcao > AJUSTES.peregrino.feridoDuracao) this.acao = 'livre';
    if (this.acao === 'carinho' && this.tempoAcao > DURACAO_CARINHO) this.acao = 'livre';

    // na água: vadeando, mais devagar; nadando, bem mais devagar (correr vira nadar com força)
    const agua = fis.nivelAgua ? fis.nivelAgua(this.pos.x, this.pos.z) : fis.nivelMinimo ?? null;
    if (this.nadando) {
      vx *= 0.5;
      vz *= 0.5;
    } else if (agua !== null && this.pos.y < agua - 0.3) {
      vx *= 0.55;
      vz *= 0.55;
    }

    // um empurrão de fora (a onda que varre o convés): passa pela mesma física, e as paredes o param
    vx += this.empurrao.x;
    vz += this.empurrao.z;
    this.empurrao.multiplyScalar(Math.max(0, 1 - dt * 2.2));
    this.velocidadeHoriz = Math.hypot(vx, vz);

    // movimento por eixo, com degrau de até 1 bloco. Nadando, sobe-se à margem que fique até 0,6 m acima da água.
    const raio = AJUSTES.peregrino.raio;
    const base = this.nadando && this.superficie !== null ? Math.max(this.pos.y, this.superficie - 0.45) : this.pos.y;
    const tentar = (dx: number, dz: number) => {
      const nx = this.pos.x + dx, nz = this.pos.z + dz;
      const h = Math.max(
        fis.altura(nx + Math.sign(dx) * raio, nz + Math.sign(dz) * raio),
        fis.altura(nx, nz),
      );
      if (h > base + AJUSTES.peregrino.degrau) return; // parede
      this.pos.x = nx;
      this.pos.z = nz;
    };
    tentar(vx * dt, 0);
    tentar(0, vz * dt);
    fis.colidir(this.pos, raio);

    // água funda: nada, boiando com a onda (a margem baixa é chão: lá ele sai andando)
    const chao = fis.altura(this.pos.x, this.pos.z);
    this.superficie = fis.nivelAgua ? fis.nivelAgua(this.pos.x, this.pos.z) : fis.nivelMinimo ?? null;
    const fundo = this.superficie !== null && this.superficie - chao > AJUSTES.nado.profundidade;
    // entra no nado quando o corpo chega à água funda (caindo de um pulo, só quando bate na água)
    const entrar = fundo && this.pos.y <= this.superficie! - AJUSTES.nado.afundaNadando + 0.2;
    if (fundo && (this.nadando || entrar)) {
      this.picoNoAr = this.pos.y;
      if (!this.nadando) {
        this.nadando = true;
        this.mergulhou = this.vy < -3 || this.velocidadeHoriz > 1;
        this.ajoelhado = false;
      }
      this.nadoK += ((this.velocidadeHoriz > 0.3 ? 1 : 0) - this.nadoK) * Math.min(1, dt * 3);
      const alvo = this.superficie! - (AJUSTES.nado.afundaParado + (AJUSTES.nado.afundaNadando - AJUSTES.nado.afundaParado) * this.nadoK);
      // a queda é freada pela água e o corpo volta à tona aos poucos
      this.vy = this.vy * Math.max(0, 1 - dt * 6) + (alvo - this.pos.y) * dt * 30;
      this.pos.y += this.vy * dt;
      this.pos.y = Math.max(this.pos.y, chao);
      this.noChao = false;
      this.rumoPorDesejo(olharPara, vx, vz, dt);
      this.animar(dt);
      return;
    }
    this.nadando = false;
    this.nadoK = 0;

    // gravidade e pulo
    if (pular && this.noChao && !travadoNaAcao && !this.ajoelhado && this.acao !== 'esquiva' && this.forcaPulo > 0) {
      this.vy = AJUSTES.peregrino.pulo * this.forcaPulo;
      this.noChao = false;
    }
    this.vy -= AJUSTES.peregrino.gravidade * dt;
    this.pos.y += this.vy * dt;
    this.picoNoAr = this.noChao ? this.pos.y : Math.max(this.picoNoAr, this.pos.y);
    if (this.pos.y <= chao) {
      // degrau: sobe direto se estava no chão; vindo do ar, agacha conforme a força da queda
      if (!this.noChao && this.vy < -4) this.impacto = Math.max(this.impacto, Math.min(1, -this.vy / 16));
      if (!this.noChao) this.queda = Math.max(this.queda, this.picoNoAr - chao);
      this.picoNoAr = chao;
      this.pos.y = chao;
      this.vy = 0;
      this.noChao = true;
    } else if (this.noChao && this.pos.y - chao < AJUSTES.peregrino.degrau && this.vy <= 0) {
      this.pos.y = chao; // desce degraus sem "voar"
      this.vy = 0;
    } else {
      this.noChao = this.pos.y - chao < 0.02;
    }

    this.rumoPorDesejo(olharPara, vx, vz, dt);
    this.animar(dt);
  }

  /** Vira o rosto para o alvo travado ou para onde anda. */
  private rumoPorDesejo(olharPara: THREE.Vector3 | null, vx: number, vz: number, dt: number) {
    if (olharPara && this.acao !== 'esquiva') {
      const alvo = Math.atan2(olharPara.x - this.pos.x, olharPara.z - this.pos.z);
      this.rumo = girarPara(this.rumo, alvo, dt * 14);
    } else if (this.velocidadeHoriz > 0.1 && this.acao !== 'esquiva') {
      this.rumo = girarPara(this.rumo, Math.atan2(vx, vz), dt * (this.nadando ? 5 : 12));
    }
  }

  private animar(dt: number) {
    // na prévia da criação ele anda sem sair do lugar
    const vh = this.previaAndando ? 2.8 : this.velocidadeHoriz;
    const andando = vh > 0.2 && this.noChao;
    // o passo acompanha o chão percorrido; a amplitude entra e sai aos poucos
    const alvoPasso = andando ? Math.min(1, vh / 5) : 0;
    this.passoK += (alvoPasso - this.passoK) * Math.min(1, dt * (alvoPasso > this.passoK ? 8 : 6));
    if (this.passoK > 0.02) this.fase += dt * Math.max(vh, 1.2) * 2.3;
    this.respira += dt;
    const balanco = this.passoK * (this.visual.idade === 'idoso' ? 0.7 : 1);
    // curva: o corpo inclina para dentro, proporcional ao giro e à velocidade
    let giro = this.rumo - this.rumoAntes;
    while (giro > Math.PI) giro -= Math.PI * 2;
    while (giro < -Math.PI) giro += Math.PI * 2;
    this.rumoAntes = this.rumo;
    const alvoCurva = dt > 0 ? Math.max(-0.18, Math.min(0.18, (giro / dt) * 0.035 * this.passoK)) : 0;
    this.inclinaCurva += (alvoCurva - this.inclinaCurva) * Math.min(1, dt * 6);
    this.impacto = Math.max(0, this.impacto - dt * 3.2);
    const subida = dt > 0 ? (this.yVisual - this.yAntes) / dt : 0;
    this.yAntes = this.yVisual;

    this.yVisual += (this.pos.y - this.yVisual) * Math.min(1, dt * 18);
    this.raiz.position.set(this.pos.x, this.yVisual, this.pos.z);
    this.raizAgora.copy(this.raiz.position);
    this.posVisual.copy(this.pos);
    this.raiz.rotation.set(0, this.rumo, 0);

    // pose base: o passo e, parado e livre no chão, o idle (src/personagem/Rig.ts)
    const idoso = this.visual.idade === 'idoso';
    let { pE, pD, jE, jD, bE, bD, bEz, bDz, corpoY, corpoRx, corpoRy, cabecaRx, cabecaRy } = poseDePasso(this.fase, balanco, this.respira, idoso, this.acao === 'livre' && this.noChao);
    let cajadoRx = 0.15;
    if (!this.noChao) {
      pE = -0.6;
      pD = 0.3;
      jE = 0.8;
      jD = 0.5;
      bE = -0.9;
      bD = -0.5;
    }
    if (this.impacto > 0 && this.noChao) {
      const k = Math.sin(Math.min(1, this.impacto) * Math.PI * 0.5);
      corpoY -= k * 0.16;
      pE -= k * 0.55;
      pD -= k * 0.55;
      jE += k * 1.0;
      jD += k * 1.0;
      bE -= k * 0.35;
      corpoRx += k * 0.12;
    }

    // nadando: parado, de pé na água pedalando e remando com as mãos; andando, deitado em nado de peito (os braços
    // vão à frente juntos e abrem para os lados, as pernas encolhem e chutam). O cajado vai pendurado nas costas.
    this.aguaK += ((this.nadando ? 1 : 0) - this.aguaK) * Math.min(1, dt * 5);
    if (this.nadando) this.bracada += dt * (1.6 + this.velocidadeHoriz * 0.8);
    if (this.aguaK > 0.01) {
      const a = this.aguaK, n = this.nadoK, c = this.bracada * 2.2;
      const mistura = (de: number, para: number) => de + (para - de) * a;
      const entre = (boiando: number, nado: number) => boiando + (nado - boiando) * n;
      const abre = Math.max(0, Math.sin(c)); // os braços abrem para os lados
      const chute = Math.max(0, Math.sin(c + Math.PI * 0.6)); // as pernas chutam logo depois
      pE = mistura(pE, entre(Math.sin(c * 0.7) * 0.4, 0.15 + chute * 0.35));
      pD = mistura(pD, entre(-Math.sin(c * 0.7) * 0.4, 0.15 + chute * 0.35));
      jE = mistura(jE, entre(0.5 + Math.max(0, Math.sin(c * 0.7)) * 0.5, 0.25 + (1 - chute) * 0.9));
      jD = mistura(jD, entre(0.5 + Math.max(0, -Math.sin(c * 0.7)) * 0.5, 0.25 + (1 - chute) * 0.9));
      bE = mistura(bE, entre(-0.55 + Math.sin(c) * 0.12, -2.75 + abre * 0.85));
      bD = mistura(bD, entre(-0.55 - Math.sin(c) * 0.12, -2.75 + abre * 0.85));
      bEz = mistura(bEz, entre(-0.35 + Math.sin(c) * 0.25, -abre * 0.7));
      bDz = mistura(bDz, entre(0.35 - Math.sin(c) * 0.25, abre * 0.7));
      corpoRx = mistura(corpoRx, entre(0.12, 1.3));
      corpoRy *= 1 - a;
      corpoY = mistura(corpoY, Math.sin(c * 0.7) * 0.03);
      cabecaRx = mistura(cabecaRx, entre(0, -1.0)); // deitado, ergue a cabeça para ver aonde vai
    }
    // ao leme: sentado no banco, as coxas para a frente e as canelas para baixo; a mão direita segue a cana do leme,
    // a esquerda segura a escota e dá um puxão de vez em quando; o corpo pende contra o adernamento e a cabeça às
    // vezes sobe para a vela
    let contrapeso = 0;
    const tim = this.timoneiro;
    this.sentadoK += ((tim ? 1 : 0) - this.sentadoK) * Math.min(1, dt * 6);
    if (this.sentadoK > 0.01) {
      const k = this.sentadoK;
      const mistura = (de: number, para: number) => de + (para - de) * k;
      const leme = tim?.leme ?? 0, puxa = (tim?.escota ?? 0) * (0.5 + 0.5 * Math.sin(this.respira * 0.9));
      pE = mistura(pE, -1.42);
      pD = mistura(pD, -1.38);
      jE = mistura(jE, 1.25);
      jD = mistura(jD, 1.32);
      corpoY = mistura(corpoY, -0.2 + Math.sin(this.respira * 1.7) * 0.008);
      corpoRx = mistura(corpoRx, 0.06 + puxa * 0.05);
      corpoRy = mistura(corpoRy, -leme * 0.12);
      bD = mistura(bD, -0.42 + Math.abs(leme) * 0.08);
      bDz = mistura(bDz, -0.05 + leme * 0.55);
      bE = mistura(bE, -0.6 - puxa * 0.22);
      bEz = mistura(bEz, 0.32);
      const olha = tim?.olharVela ?? 0;
      cabecaRx = mistura(cabecaRx, -0.42 * olha);
      cabecaRy = mistura(cabecaRy, olha * 0.5 * (tim?.ladoVela ?? 1) - leme * 0.15);
      contrapeso = -(tim?.aderna ?? 0) * 0.6 * k;
    }

    // no nado e ao leme o cajado sai da mão e vai para as costas (com alguém carregado, as costas são da carga)
    // na comunhão também: as mãos ficam postas, o cajado não se mete entre o peregrino e o altar
    const costas = this.aguaK >= 0.5 || this.sentadoK >= 0.5 || this.acao === 'comungando';
    this.cajado.visible = !this.cargaNasCostas && !costas;
    this.cajadoCostas.visible = !this.cargaNasCostas && costas;

    // de joelhos: as coxas quase retas, as canelas deitadas para trás, o corpo curvado e as mãos postas; a cada
    // passo um joelho vai à frente e o quadril balança
    const alvoJoelhos = this.ajoelhado && this.acao === 'livre' ? 1 : 0;
    this.joelhosK += (alvoJoelhos - this.joelhosK) * Math.min(1, dt * 7);
    if (this.joelhosK > 0.01 && this.acao === 'livre') {
      const k = this.joelhosK;
      const passo = Math.sin(this.fase * 0.8) * this.passoK;
      const mistura = (a: number, b: number) => a + (b - a) * k;
      pE = mistura(pE, -0.12 + passo * 0.22);
      pD = mistura(pD, -0.12 - passo * 0.22);
      jE = mistura(jE, 1.57);
      jD = mistura(jD, 1.57);
      corpoY = mistura(corpoY, -this.alturaCoxa + Math.abs(passo) * 0.02);
      corpoRx = mistura(corpoRx, 0.5);
      corpoRy += passo * 0.1 * k;
      bE = mistura(bE, -0.95);
      bD = mistura(bD, -0.95);
      bEz = mistura(bEz, 0.42);
      bDz = mistura(bDz, -0.42);
      cabecaRx = mistura(cabecaRx, -0.25); // a cabeça levanta um pouco para ver o caminho
      cajadoRx = mistura(cajadoRx, 1.15);
    }

    if (this.cargaNasCostas && this.acao === 'livre') {
      // as mãos para trás, segurando as pernas de quem vai nas costas; o corpo um pouco curvado sob o peso
      bE = 0.55 + bE * 0.3;
      bD = 0.55 + bD * 0.3;
      bEz = 0.12;
      bDz = -0.12;
      corpoRx += 0.1;
    }
    const t = this.tempoAcao;
    switch (this.acao) {
      case 'golpe': {
        const k = Math.min(1, t / 0.32);
        // ergue e desce o cajado num arco
        bD = k < 0.35 ? -2.6 * (k / 0.35) : -2.6 + (k - 0.35) / 0.65 * 3.3;
        cajadoRx = 0.15 + (k < 0.35 ? 0 : 0.6);
        corpoRx = k < 0.35 ? -0.05 : 0.15;
        break;
      }
      case 'luz':
        bD = -1.5;
        bE = -1.3;
        bEz = 0.3;
        bDz = -0.3;
        cajadoRx = 1.3;
        break;
      case 'rezando': {
        // ajoelhado nos dois joelhos: coxas retas, canelas deitadas para trás, mãos postas e cabeça inclinada
        const k = Math.min(1, t / 0.35);
        pE = pD = -0.05 * k;
        jE = jD = 1.57 * k;
        corpoY = -this.alturaCoxa * k;
        bE = bD = -0.95;
        bEz = 0.42;
        bDz = -0.42;
        cabecaRx = 0.4 * k;
        cajadoRx = 1.15; // o cajado fica apoiado, inclinado para a frente
        break;
      }
      case 'comungando': {
        // de joelhos na grade, as mãos postas e o olhar no altar; o rosto sobe para receber a hóstia; na ação de
        // graças, as mãos se recolhem junto ao peito e a cabeça se inclina bem; no fim, levanta-se
        const c = this.comunhao;
        const k = Math.min(1, t / 0.8) * (1 - c.levantar);
        const ease = k * k * (3 - 2 * k);
        pE = pD = -0.05 * ease;
        jE = jD = 1.57 * ease;
        corpoY = -this.alturaCoxa * ease;
        const g = c.gracas * (1 - c.levantar);
        // os braços saem e voltam junto com os joelhos (de pé, ficam como no parado)
        const m = Math.min(1, t / 0.5) * (1 - c.levantar);
        const mistura = (de: number, para: number) => de + (para - de) * m;
        // na ação de graças as mãos postas descem e se recolhem junto ao corpo (o peito fica à mostra para a luz)
        bE = mistura(bE, -0.95 + 0.3 * g);
        bD = mistura(bD, -0.95 + 0.3 * g);
        bEz = mistura(bEz, 0.42 + 0.04 * g);
        bDz = mistura(bDz, -0.42 - 0.04 * g);
        corpoRx = 0.1 * g * ease;
        cabecaRx = (0.05 - 0.2 * c.receber * (1 - c.gracas) + 0.36 * g) * ease;
        cabecaRy = 0;
        cajadoRx = 1.15 * ease;
        break;
      }
      case 'esquiva':
        corpoRx = Math.min(1, t / 0.45) * Math.PI * 2;
        pE = pD = -1.2;
        jE = jD = 1.8;
        bE = bD = -1.2;
        break;
      case 'carinho': {
        // a mão esquerda afaga o bicho, indo e voltando; a direita segura o cajado de lado
        const k = Math.min(1, t / 0.3) * Math.min(1, (DURACAO_CARINHO - t) / 0.3);
        const afago = Math.sin(t * 7) * 0.22 * k;
        if (this.carinhoAlto) {
          bE = (-1.45 + afago) * k;
          bEz = 0.15 * k;
          cabecaRx = 0.1 * k;
        } else {
          // agachado num joelho, inclinado para a frente
          pE = -1.25 * k;
          jE = 1.35 * k;
          pD = 0.15 * k;
          jD = 1.65 * k;
          corpoY = -this.alturaCoxa * k;
          corpoRx = 0.28 * k;
          bE = (-1.05 + afago) * k;
          bEz = (0.1 + Math.sin(t * 3.5) * 0.08) * k;
          cabecaRx = 0.3 * k;
        }
        bD = -0.15 * k;
        cajadoRx = 0.2 * k;
        break;
      }
      case 'ferido':
        corpoRx = -0.3;
        bE = bD = -0.6;
        break;
    }

    const pose = { pE, pD, jE, jD, bE, bD, bEz, bDz, corpoY, corpoRx, corpoRy, cabecaRx, cabecaRy };
    aplicarMembros(this.j, pose, dt);
    this.j.centro.rotation.z = this.acao === 'esquiva' ? 0 : -this.inclinaCurva + contrapeso;
    // movimento secundário: o cajado acompanha a mão com atraso, o chapéu balança no passo e na queda,
    // a lamparina pende como pêndulo (fica de pé enquanto o braço balança)
    this.cajado.rotation.x = this.molaCajado.passo(cajadoRx, dt);
    if (this.chapeu) {
      const alvo = -balanco * 0.06 + Math.sin(this.fase * 2) * 0.025 * balanco - Math.max(-6, Math.min(6, subida)) * 0.012;
      this.chapeu.rotation.x = this.molaChapeu.passo(alvo, dt);
    }
    if (this.lamparina) this.lamparina.rotation.x = this.molaLamparina.passo(-this.j.bracoE.rotation.x - this.j.centro.rotation.x, dt);
    if (this.acao === 'esquiva') {
      this.j.centro.rotation.x = corpoRx;
      this.j.corpo.position.y = -0.85 - 0.3 + 0.3 * Math.cos(Math.min(1, t / 0.45) * Math.PI * 2);
    } else aplicarCorpo(this.j, pose, dt);
  }
}

let brilho: THREE.Texture | null = null;
/** Um disco de luz que esmaece do centro para a borda (a luz do peito), desenhado uma vez. */
function texturaDeBrilho() {
  if (brilho) return brilho;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,0.6)');
  r.addColorStop(0.6, 'rgba(255,255,255,0.15)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  brilho = new THREE.CanvasTexture(c);
  brilho.colorSpace = THREE.SRGBColorSpace;
  return brilho;
}

export function girarPara(atual: number, alvo: number, passo: number) {
  let d = alvo - atual;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return atual + Math.max(-passo, Math.min(passo, d));
}
