import * as THREE from 'three';
import { ARFAGEM_LIVRE } from '../core/Camera';
import { REGIOES } from '../historia/Regioes';
import type { Mundo } from '../mundo/Mundo';
import { Parte } from './Sistema';
import { girarPara } from '../entidades/Peregrino';
import { F, alturaQuadril } from '../personagem/Medidas';
import type { Enquadre } from '../ui/criacao/Criador';

/** A câmera de jogo (dentro das capelas, no barco, na confissão), a de conversa, a da criação, a mira e o quadro. */
export class SistemaCameras extends Parte {
  rumoCriacao = 0;

  /** Depois do jogo andar: posiciona as câmeras, a mira e a luz, atualiza a tela e desenha o quadro. */
  atualizar(dt: number) {
    const alvoCam = this.ctx.combate.travado ? this.ctx.combate.travado.centro() : null;
    // dentro da capela o telhado some e a câmera passa por cima das paredes, como na cripta
    const cap = this.ctx.area.capela;
    const naCapela = !!cap && cap.dentro(this.ctx.peregrino.pos);
    // a primeira vez em certas capelas (a do deserto, o Bonfim), o Espírito conta de quem elas são
    const historia = !this.ctx.regioes.dormente;
    if (naCapela && historia && this.ctx.comecou && !this.ctx.hud.dialogoAberto) for (const m of this.ctx.modulos) m.naCapela?.();
    // no galinheiro da Bahia (e na enfermaria), o mesmo: o telhado some e a câmera passa por cima das paredes
    const hosp = this.ctx.area.id === 'bahiabaixa' ? this.ctx.bahiaBaixa.hospital : null;
    const noHospital = !!hosp && hosp.dentro(this.ctx.peregrino.pos);
    hosp?.mostrarTelhado(!noHospital);
    const dentro = naCapela || noHospital;
    // os ritos têm planos próprios, baixos (a confissão e a comunhão)
    const plano = this.ctx.comunhao.plano();
    const rito = this.ctx.sacramentos.emConfissao || !!plano;
    if (this.ctx.area.id !== 'cripta') {
      this.ctx.camera.subirAoBater = dentro && !rito;
      this.ctx.camera.arfagemMin = dentro && !rito ? 0.35 : ARFAGEM_LIVRE;
    }
    // de joelhos na grade, a câmera segue o peito, não o alto da cabeça de quem está de pé
    this.ctx.camera.alturaFoco += ((plano ? 0.95 : 1.55) - this.ctx.camera.alturaFoco) * Math.min(1, dt * 3);
    if (plano) {
      // a comunhão: de lado e baixo, do lado do corredor; na ação de graças, de frente e chegando ao peito
      const cam = this.ctx.camera;
      cam.guinada += angulo(plano.guinada - cam.guinada) * Math.min(1, dt * 2.5);
      cam.arfagem += (plano.arfagem - cam.arfagem) * Math.min(1, dt * 2.5);
      cam.distancia += (plano.distancia - cam.distancia) * Math.min(1, dt * 2);
      cam.elevacaoMira = 0.15;
    } else if (this.ctx.sacramentos.emConfissao) {
      // de fora da abertura do confessionário, de lado, à altura de quem está ajoelhado
      this.ctx.camera.guinada = Math.PI / 2 + 0.35;
      this.ctx.camera.arfagem = 0.12;
      this.ctx.camera.distancia = 2.9;
    } else {
      // braço mais curto dentro da capela, para não ter de subir tanto por cima das paredes
      const alvo = this.ctx.barco.aBordo ? 10.5 : dentro ? 4.3 : 6.2;
      this.ctx.camera.elevacaoMira = this.ctx.comecou ? (dentro ? 0.5 : 1.05) : 0;
      this.ctx.camera.distancia += (alvo - this.ctx.camera.distancia) * Math.min(1, dt * 3);
    }
    const area = this.ctx.regioes.fisica;
    const solo = area.alturaCamera ? (x: number, z: number) => area.alturaCamera!(x, z) : (x: number, z: number) => area.altura(x, z);
    // a superfície da água também segura a câmera: ela nunca mergulha (debaixo do mar se veria o terreno por baixo)
    const chao = area.nivelAgua ? (x: number, z: number) => Math.max(solo(x, z), area.nivelAgua!(x, z) ?? -Infinity) : solo;
    const alturaCam = naCapela ? (x: number, z: number) => cap!.alturaCamera(x, z, chao) : noHospital ? (x: number, z: number) => hosp!.alturaCamera(x, z, chao) : chao;
    this.ctx.camera.atualizar(dt, this.ctx.peregrino.posVisual, alvoCam, alturaCam);
    if (this.ctx.comecou) this.ctx.conversa.atualizarConversa(dt, alturaCam);
    if (this.ctx.area.id === 'navio') this.ctx.navio.balancar(this.ctx.camera.cam);
    if (this.ctx.modoCriacao) this.quadroCriacao(dt);
    this.ctx.hud.posicionarMira(this.ctx.combate.travado ? this.ctx.combate.travado.centro().add(new THREE.Vector3(0, 0.9, 0)) : null, this.ctx.camera.cam);
    this.ctx.combate.atualizarMiraLivre(dt);
    const cor = this.ctx.ambiente.corVisivel(dt);
    this.ctx.hud.atualizar(dt, this.ctx.estado, cor, REGIOES[this.ctx.regioes.idDaRegiao()].barraDeCor);
    this.ctx.ambiente.misturarAmbiente(dt);

    // sol acompanha o peregrino para a sombra ficar nítida por perto
    const p = this.ctx.peregrino.pos;
    this.ctx.ambiente.sol.position.set(p.x + 30, p.y + 45, p.z - 40);
    this.ctx.ambiente.sol.target.position.copy(p);
    const vale = this.ctx.carga.area('vale') as Mundo | undefined;
    if (vale) vale.luzFogueira.intensity = 7 + Math.sin(performance.now() * 0.013) * 1.2 + Math.sin(performance.now() * 0.031) * 0.8;
    this.ctx.combate.flashLuz.intensity = Math.max(0, this.ctx.combate.flashLuz.intensity - dt * 40);

    this.ctx.ambiente.ceu.position.copy(this.ctx.camera.cam.position); // o céu acompanha a câmera (o deserto fica longe da origem)
    // o torpor tira a cor do mundo
    const peso = Math.min(1, this.ctx.oracao.torpor / 2);
    this.ctx.efeitos.renderizar(dt, this.ctx.modoCriacao ? 1 : cor * (1 - peso * 0.8));
  }

  // ——— a criação do personagem ———

  private enquadre: Enquadre = 'corpo';
  private zoomCri = 1;
  /** Altura do alvo e distância atuais (seguem as do enquadre aos poucos). */
  private criY = 1.05;
  private criDist = 3.4;
  /** Por quanto tempo ainda girar o boneco para o lado que o enquadre pede (s). */
  private girando = 0;

  entrarCriacao() {
    this.enquadre = 'corpo';
    this.zoomCri = 1;
    this.criY = 1.05;
    this.criDist = 3.4;
    this.girando = 0;
  }

  enquadrarCriacao(e: Enquadre) {
    if (e === this.enquadre) return;
    this.enquadre = e;
    this.zoomCri = 1;
    this.girando = 1.4;
  }

  zoomCriacao(fator: number) {
    this.zoomCri = Math.min(1.8, Math.max(0.45, this.zoomCri * fator));
  }

  /** Altura do alvo (m acima dos pés), distância e para onde o boneco olha em cada enquadre (π = de frente). */
  private alvoDoEnquadre() {
    const { m } = this.ctx.peregrino.montado;
    const quadril = alturaQuadril(m) * F;
    const ombro = quadril + m.tronco.h * F;
    const rosto = ombro + m.cabeca.h * F * 0.5;
    const pulso = quadril + (m.bracoY - m.braco.comp + m.braco.mao) * F;
    const fr = Math.PI - 0.3; // três quartos
    switch (this.enquadre) {
      case 'corpo':
        return { y: 1.05, dist: 3.4, rumo: null };
      case 'rosto':
        return { y: rosto + 0.02, dist: 1.75, rumo: fr };
      case 'busto':
        return { y: ombro + 0.2, dist: 2.6, rumo: fr }; // com folga para o chapéu e o coque
      case 'tronco':
        return { y: quadril + m.tronco.h * F * 0.6, dist: 2.9, rumo: fr };
      case 'pernas':
        return { y: quadril * 0.6, dist: 2.6, rumo: fr };
      case 'pes':
        return { y: 0.16, dist: 1.5, rumo: fr };
      case 'pulsoE':
        return { y: pulso, dist: 1.3, rumo: Math.PI / 2 + 0.45 };
      case 'pulsoD':
        return { y: pulso, dist: 1.3, rumo: -Math.PI / 2 - 0.45 };
      case 'costas':
        return { y: quadril + m.tronco.h * F * 0.6, dist: 3.0, rumo: 0.3 };
    }
  }

  /** Câmera de retrato: o peregrino fica à direita do painel (ou acima dele, em tela estreita). */
  quadroCriacao(dt: number) {
    const per = this.ctx.peregrino;
    const alvoE = this.alvoDoEnquadre();
    // girar o boneco: arrastando o mouse ou no analógico direito; no corpo inteiro ele gira sozinho, devagar
    const giro = this.ctx.entrada.controle.direito[0];
    const mexendo = this.ctx.entrada.segurando('Mouse0') || !!giro;
    this.rumoCriacao -= this.ctx.entrada.mouseDx * 0.01 + giro * dt * 3;
    this.girando = mexendo ? 0 : Math.max(0, this.girando - dt);
    if (this.girando > 0 && alvoE.rumo !== null) this.rumoCriacao = girarPara(this.rumoCriacao, alvoE.rumo, dt * 5);
    else if (!mexendo && alvoE.rumo === null) this.rumoCriacao += dt * 0.25;
    per.rumo = this.rumoCriacao;
    per.atualizar(dt, this.ctx.regioes.fisica, new THREE.Vector3(), 0, false, null);

    const k = Math.min(1, dt * 5);
    this.criY += (alvoE.y - this.criY) * k;
    this.criDist += (alvoE.dist * this.zoomCri - this.criDist) * k;
    const estreita = innerWidth < 760;
    const dist = this.criDist * (estreita ? 1.5 : 1);
    const alvo = per.pos.clone().add(new THREE.Vector3(0, this.criY, 0));
    const cam = this.ctx.camera.cam;
    cam.position.set(alvo.x, alvo.y + 0.1 * dist, alvo.z - dist);
    const olhar = alvo.clone();
    // de -z olhando para +z, a direita da tela é -x: o boneco vai para a direita do painel (ou para cima dele)
    if (estreita) olhar.y -= 0.2 * dist;
    else olhar.x += 0.28 * dist;
    cam.lookAt(olhar);
  }
}

/** O ângulo entre −π e π (o caminho mais curto até ele). */
function angulo(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
