import * as THREE from 'three';
import type { Visual } from '../../personagem/Identidade';
import { F } from '../../personagem/Medidas';
import { bonecoParado, montarPeregrino } from '../../personagem/Montagem';
import type { Parte } from '../../personagem/tipos';

/** Que pedaço do boneco a miniatura mostra. */
export type Foco = 'cabeca' | 'busto' | 'tronco' | 'costas' | 'pernas' | 'pes' | 'pulsoE' | 'pulsoD';

const LADO = 112;
/** Quantas miniaturas desenhar por quadro (cada uma custa uma montagem e um render pequeno). */
const POR_QUADRO = 2;

const PARTES: Record<Foco, Parte[]> = {
  cabeca: ['cabeca', 'chapeu'],
  busto: ['tronco', 'cabeca', 'chapeu', 'bracoE', 'bracoD'],
  tronco: ['tronco', 'bracoE', 'bracoD'],
  costas: ['tronco', 'bracoE', 'bracoD', 'cabeca', 'chapeu'],
  pernas: ['tronco', 'coxaE', 'coxaD', 'canelaE', 'canelaD'],
  pes: ['canelaE', 'canelaD'],
  // o pulso esquerdo do peregrino é o braço do lado +x (ele olha para +z)
  pulsoE: ['bracoD'],
  pulsoD: ['bracoE'],
};

interface Pedido {
  chave: string;
  visual: () => Visual;
  foco: Foco;
  imgs: HTMLImageElement[];
}

/**
 * As miniaturas dos cartões da criação: cada item vestido num boneco neutro, renderizado fora da tela com o renderer do
 * jogo (como os retratos dos diálogos) e guardado por chave. Os pedidos vão numa fila, poucos por quadro.
 */
export class Miniaturas {
  private cache = new Map<string, string>();
  private fila: Pedido[] = [];
  private quadro = 0;
  private destino: THREE.WebGLRenderTarget | null = null;
  private cena = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 1, 0.02, 20);

  constructor(private renderer: THREE.WebGLRenderer | null) {
    this.cena.add(new THREE.HemisphereLight(0xfff4e0, 0x403528, 1.4));
    const sol = new THREE.DirectionalLight(0xffe8c8, 2.1);
    sol.position.set(-1.2, 1.8, 2.2);
    this.cena.add(sol);
    const recorte = new THREE.DirectionalLight(0xc8d8ff, 0.7);
    recorte.position.set(1.5, 0.6, -1.5);
    this.cena.add(recorte);
  }

  /** Põe a imagem do item em `img` (na hora, se já estiver pronta). */
  pedir(img: HTMLImageElement, chave: string, foco: Foco, visual: () => Visual) {
    const pronta = this.cache.get(chave);
    if (pronta) {
      img.src = pronta;
      return;
    }
    img.removeAttribute('src');
    const p = this.fila.find((f) => f.chave === chave);
    if (p) p.imgs.push(img);
    else this.fila.push({ chave, visual, foco, imgs: [img] });
    if (!this.quadro) this.quadro = requestAnimationFrame(() => this.trabalhar());
  }

  /** Esquece os pedidos ainda na fila (a aba mudou). */
  limparFila() {
    this.fila.length = 0;
  }

  descartar() {
    cancelAnimationFrame(this.quadro);
    this.quadro = 0;
    this.fila.length = 0;
    this.destino?.dispose();
    this.destino = null;
  }

  private trabalhar() {
    this.quadro = 0;
    for (let i = 0; i < POR_QUADRO && this.fila.length; i++) {
      const p = this.fila.shift()!;
      const url = this.desenhar(p);
      if (!url) continue;
      this.cache.set(p.chave, url);
      for (const img of p.imgs) if (img.isConnected) img.src = url;
    }
    if (this.fila.length) this.quadro = requestAnimationFrame(() => this.trabalhar());
  }

  private desenhar(p: Pedido): string | null {
    const r = this.renderer;
    if (!r) return null;
    const montado = montarPeregrino(p.visual());
    const boneco = bonecoParado(montado, PARTES[p.foco]);
    this.cena.add(boneco);
    const { m } = montado;
    const quadril = (m.perna.coxa + m.perna.canela) * F;
    const ombro = quadril + m.tronco.h * F;
    const alvo = new THREE.Vector3();
    let dir = new THREE.Vector3(0.38, 0.2, 1);
    let dist = 1.5;
    switch (p.foco) {
      case 'cabeca':
        alvo.set(0, ombro + m.cabeca.h * F * 0.4, 0);
        dir = new THREE.Vector3(0.75, 0.25, 1);
        dist = 1.75;
        break;
      case 'busto':
        alvo.set(0, ombro - 0.02, 0);
        dist = 1.15;
        break;
      case 'tronco':
        alvo.set(0, quadril + m.tronco.h * F * 0.5, 0);
        dist = 1.75;
        break;
      case 'costas':
        alvo.set(0, quadril + m.tronco.h * F * 0.6, 0);
        dir = new THREE.Vector3(0.38, 0.2, -1);
        dist = 2.1;
        break;
      case 'pernas':
        alvo.set(0, quadril * 0.55, 0);
        dist = 1.85;
        break;
      case 'pes':
        alvo.set(0, 0.12, 0.04);
        dir = new THREE.Vector3(0.5, 0.45, 1);
        dist = 1.0;
        break;
      case 'pulsoE':
      case 'pulsoD': {
        const s = p.foco === 'pulsoE' ? 1 : -1;
        alvo.set(s * m.bracoX * F, quadril + (m.bracoY - m.braco.comp + m.braco.mao + 2) * F, 0);
        dir = new THREE.Vector3(s, 0.3, 0.7);
        dist = 0.62;
        break;
      }
    }
    this.camera.position.copy(alvo).addScaledVector(dir.normalize(), dist);
    this.camera.lookAt(alvo);

    if (!this.destino) {
      this.destino = new THREE.WebGLRenderTarget(LADO, LADO, { samples: 4 });
      this.destino.texture.colorSpace = THREE.SRGBColorSpace;
    }
    const anterior = r.getRenderTarget();
    const corFundo = r.getClearColor(new THREE.Color());
    const alfaFundo = r.getClearAlpha();
    const sombras = r.shadowMap.enabled;
    let url: string | null = null;
    try {
      r.shadowMap.enabled = false;
      r.setRenderTarget(this.destino);
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(this.cena, this.camera);
      const px = new Uint8Array(LADO * LADO * 4);
      r.readRenderTargetPixels(this.destino, 0, 0, LADO, LADO, px);
      const tela = document.createElement('canvas');
      tela.width = tela.height = LADO;
      const ctx = tela.getContext('2d')!;
      const img = ctx.createImageData(LADO, LADO);
      for (let y = 0; y < LADO; y++) img.data.set(px.subarray((LADO - 1 - y) * LADO * 4, (LADO - y) * LADO * 4), y * LADO * 4);
      ctx.putImageData(img, 0, 0);
      url = tela.toDataURL('image/png');
    } catch (e) {
      console.warn('[criação] não foi possível desenhar a miniatura', e);
    } finally {
      r.setRenderTarget(anterior);
      r.setClearColor(corFundo, alfaFundo);
      r.shadowMap.enabled = sombras;
      this.cena.remove(boneco);
      for (const malha of Object.values(montado.malhas)) malha!.geometry.dispose();
      montado.cajado.geometry.dispose();
    }
    return url;
  }
}
