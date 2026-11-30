import * as THREE from 'three';
import { CameraTerceira } from './core/Camera';
import { Entrada, travarPonteiro } from './core/Entrada';
import { visualDe } from './core/Aparencia';
import { iniciarRetratos } from './dialogo/Retratos';
import { Criador } from './ui/criacao/Criador';
import { voxelAcertado } from './personagem/Montagem';
import { rotularTeclas, trocarRotulosDaTela } from './ui/Rotulos';
import type { OpcoesDev } from './dev/tipos';
import { Contexto } from './jogo/Contexto';
import { carregarMundoLeve } from './mundo/aberto/MundoLeve';
import urlMundoLeve from './mundo/aberto/mundo-leve.bin?url';
import { aplicarQualidade } from './config/qualidade';
import { nomeDaPlaca, Sondagem, sugerirPredefinicao } from './core/SugestaoGraficos';
import { PREDEFINICOES } from './core/Preferencias';

/**
 * O orquestrador: cria o renderizador e o `Contexto` (os serviços, as áreas, os sistemas e a história de cada região),
 * liga a tela e o controle, e a cada quadro roda os sistemas numa ordem explícita. Não conhece nenhuma região: quem
 * sabe de cada uma é o módulo dela (`src/regioes/<id>/historia.ts`).
 */
export class Jogo {
  readonly ctx: Contexto;
  /** O que anda a cada quadro de jogo, na ordem (o peregrino primeiro; o minimapa por último). */
  private readonly ordem: ((dt: number) => void)[];

  constructor(recipiente: HTMLElement) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    recipiente.appendChild(renderer.domElement);
    iniciarRetratos(renderer);

    const camera = new CameraTerceira(innerWidth / innerHeight);
    const ent = new Entrada(renderer.domElement);
    const ctx = (this.ctx = new Contexto(renderer, camera, ent, { graficos: () => this.aplicarGraficos(), sair: () => this.sairParaTitulo() }));
    ctx.hud.rotular = (t) => (ent.dispositivo === 'controle' ? rotularTeclas(t, ent.controle.familia) : t);
    ctx.hud.aoExibir = (p, segundos) => ctx.conversa.aoFalar(p, segundos);
    ctx.hud.aoEscolher = () => ctx.conversa.aoEscolhasDaConversa();
    ctx.menus.config.ligarControle(ent.controle);
    ent.aoTrocarDispositivo = () => {
      ctx.menus.config.desenharControle();
      trocarRotulosDaTela(ent.dispositivo === 'controle', ent.controle.familia);
    };
    this.aplicarGraficos();

    const { controle, comunhao, combate, regioes, fauna, graca, interacoes, oracao, mapas, modulos, pomba, peregrino } = ctx;
    this.ordem = [
      (dt) => comunhao.atualizar(dt),
      (dt) => controle.atualizar(dt),
      (dt) => combate.atualizarArmas(dt),
      (dt) => modulos.forEach((m) => m.atualizarAntes?.(dt)),
      (dt) => regioes.atualizar(dt),
      (dt) => combate.atualizarInimigos(dt),
      (dt) => modulos.forEach((m) => m.atualizarDepois?.(dt)),
      (dt) => fauna.atualizar(dt),
      (dt) => pomba.atualizar(dt, peregrino.pos, peregrino.rumo),
      (dt) => graca.atualizarColuna(dt),
      () => interacoes.atualizar(),
      (dt) => oracao.atualizarTorpor(dt),
      () => mapas.atualizarMinimapa(),
    ];

    addEventListener('resize', () => {
      renderer.setSize(innerWidth, innerHeight);
      ctx.efeitos.tamanho(innerWidth, innerHeight);
      camera.cam.aspect = innerWidth / innerHeight;
      camera.cam.updateProjectionMatrix();
    });
  }

  get estado() {
    return this.ctx.estado;
  }

  get area() {
    return this.ctx.area;
  }

  get dev() {
    return this.ctx.dev;
  }

  set dev(op: OpcoesDev | null) {
    this.ctx.dev = op;
  }

  get config() {
    return this.ctx.menus.config;
  }

  get terrenoMundo() {
    return this.ctx.terrenoMundo;
  }

  get ermo() {
    return this.ctx.ermo;
  }

  /** Onde começa a peregrinação (o início do Vale). */
  inicio(): [number, number, number] {
    return this.ctx.marco('vale.inicio').toArray() as [number, number, number];
  }

  lugarDoPonto(id: string) {
    return this.ctx.viagem.lugarDoPonto(id);
  }

  viajarPara(id: string, o: { forcar?: boolean; anuncio?: string } = {}) {
    return this.ctx.viagem.viajarPara(id, o);
  }

  motivoParaNaoViajar() {
    return this.ctx.viagem.motivoParaNaoViajar();
  }

  /** Aplica a tela de Gráficos: resolução, sombras, a cadeia de pós-processamento e o alcance do mundo aberto. */
  aplicarGraficos() {
    const g = this.ctx.prefs.graficos;
    if (aplicarQualidade(g)) {
      // o ermo refaz o chão e a vegetação com o novo alcance, e a névoa acompanha
      this.ctx.ermoDoMundo?.chunks.reconfigurar();
      this.ctx.ermoDoMundo?.recheio.reconfigurar();
      if (this.ctx.area) this.ctx.ambiente.aplicarAmbiente();
    }
    this.ctx.resolucao.reiniciar();
    this.ctx.renderer.setPixelRatio(g.resolucao);
    this.ctx.renderer.setSize(innerWidth, innerHeight);
    const ligadas = g.sombras !== 'desligadas';
    const tipo = g.sombras === 'simples' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    const lado = g.sombras === 'detalhadas' ? 4096 : g.sombras === 'simples' ? 1024 : 2048;
    const sm = this.ctx.renderer.shadowMap;
    const mudou = sm.enabled !== ligadas || sm.type !== tipo;
    sm.enabled = ligadas;
    sm.type = tipo;
    if (this.ctx.ambiente.sol.shadow.mapSize.x !== lado) {
      this.ctx.ambiente.sol.shadow.mapSize.set(lado, lado);
      this.ctx.ambiente.sol.shadow.map?.dispose();
      this.ctx.ambiente.sol.shadow.map = null;
    }
    // ligar/desligar ou trocar o tipo de sombra pede recompilar os materiais
    if (mudou)
      this.ctx.cena.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        if (m) for (const x of Array.isArray(m) ? m : [m]) x.needsUpdate = true;
      });
    this.ctx.efeitos.configurar(g);
  }

  /** Carrega o mundo "limpo" (fundo da tela inicial). O progresso entra depois, em `iniciarSlot`. */
  async carregar() {
    const ctx = this.ctx;
    // o mundo leve e os diálogos (o Ink vem num pedaço à parte) chegam juntos
    [ctx.mundoLeve] = await Promise.all([carregarMundoLeve(urlMundoLeve), ctx.dialogos.carregar()]);
    await ctx.fauna.povoarErmo();
    ctx.estado.checkpoint = this.inicio();
    await ctx.regioes.irAoCheckpoint();
    ctx.interacoes.criarInteracoes();
    // na primeira vez, a tela inicial mede a máquina e escolhe a predefinição
    if (ctx.prefs.primeiraVez) this.sondagem = new Sondagem();
    ctx.renderer.setAnimationLoop(() => this.quadro());
  }

  /**
   * A medida da primeira vez, só na tela inicial: `null` depois dela, ou se o jogador abrir as Configurações ou
   * começar a jogar antes (aí nada é salvo e ela se repete na próxima vez). Fora da tela inicial, a troca de
   * predefinição recompilaria os materiais no meio do jogo.
   */
  private sondagem: Sondagem | null = null;

  private sondar(intervalo: number) {
    if (!this.sondagem) return;
    if (this.ctx.menus.config.aberta || this.ctx.comecou) {
      this.sondagem = null;
      return;
    }
    const qps = this.sondagem.medir(intervalo);
    if (qps === null) return;
    this.sondagem = null;
    const placa = nomeDaPlaca(this.ctx.renderer), p = sugerirPredefinicao(qps, placa);
    console.info(`Gráficos: predefinição ${p} (${qps.toFixed(0)} qps na média; placa: ${placa || 'desconhecida'})`);
    this.ctx.prefs.graficos = { ...this.ctx.prefs.graficos, predefinicao: p, ...PREDEFINICOES[p] };
    this.ctx.prefs.salvar();
    this.aplicarGraficos();
  }

  /**
   * Abre um espaço de jogo: com save, continua de onde parou; vazio, começa um jogo novo
   * (passando pela criação do personagem).
   */
  async iniciarSlot(slot: number) {
    this.ctx.agenda.limpar();
    const temSave = this.ctx.estado.carregarSlot(slot);
    this.ctx.mapas.minimapa.esquecer('deserto');
    this.ctx.mapas.areaNoMapa = '';
    this.reconstruirMundo();
    if (!temSave) this.ctx.estado.checkpoint = this.inicio();
    await this.ctx.regioes.irAoCheckpoint();
    if (this.ctx.estado.identidade === null) this.abrirCriacao();
    else this.comecar();
  }

  /** Recria o que depende do progresso (sombras, véu, arenas, NPCs, a cripta) a partir do estado atual. */
  reconstruirMundo() {
    const ctx = this.ctx;
    for (const m of ctx.modulos) m.reiniciar?.();
    ctx.nasCostas = null;
    ctx.peregrino.carregar(null);
    // as interações guardam as áreas de agora (a cripta acabou de ser refeita)
    ctx.interacoes.criarInteracoes();
  }

  /** Mostra a criação do personagem; ao confirmar, salva e começa o jogo. */
  abrirCriacao() {
    this.ctx.som.ligar();
    this.ctx.modoCriacao = true;
    this.ctx.cameras.rumoCriacao = Math.PI; // de frente para a câmera
    this.ctx.entrada.permitirTrava = false;
    document.getElementById('hud')!.style.visibility = 'hidden';
    this.ctx.hud.escurecer(false);
    this.ctx.cameras.entrarCriacao();
    new Criador(this.ctx.estado.identidade, {
      renderer: this.ctx.renderer,
      vestir: (id, idade) => this.ctx.peregrino.vestir(visualDe(id, idade)),
      enquadrar: (e) => this.ctx.cameras.enquadrarCriacao(e),
      zoom: (f) => this.ctx.cameras.zoomCriacao(f),
      andar: (sim) => (this.ctx.peregrino.previaAndando = sim),
      apontar: (cx, cy) => {
        const per = this.ctx.peregrino;
        const tela = this.ctx.renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(((cx - tela.left) / tela.width) * 2 - 1, -((cy - tela.top) / tela.height) * 2 + 1);
        const raio = new THREE.Raycaster();
        raio.setFromCamera(ndc, this.ctx.camera.cam);
        const hit = raio.intersectObjects(Object.values(per.montado.malhas), false)[0];
        return hit ? voxelAcertado(per.montado, hit) : null;
      },
      confirmar: (id) => {
        this.ctx.estado.identidade = id;
        this.ctx.estado.salvar();
        this.ctx.regioes.vestirPeregrino();
        this.ctx.modoCriacao = false;
        this.ctx.entrada.permitirTrava = true;
        document.getElementById('hud')!.style.visibility = 'visible';
        this.ctx.peregrino.rumo = Math.PI;
        this.ctx.camera.guinada = 0;
        this.comecar();
      },
      voltar: () => this.voltarAoTitulo(),
    });
  }

  /** Chamado ao voltar da criação: a tela inicial reaparece. Definido em main.ts. */
  aoVoltarAoTitulo: () => void = () => {};

  /** Desfaz a abertura do espaço (nada foi salvo) e devolve o mundo limpo para o fundo da tela inicial. */
  voltarAoTitulo() {
    this.ctx.modoCriacao = false;
    this.ctx.entrada.permitirTrava = true;
    this.ctx.estado.zerar();
    this.ctx.estado.slot = null;
    this.reconstruirMundo();
    this.ctx.estado.checkpoint = this.inicio();
    // o fundo da tela inicial é o Vale (que fica carregado: é o checkpoint agora)
    void this.ctx.regioes.irAoCheckpoint();
    this.aoVoltarAoTitulo();
  }

  comecar() {
    this.ctx.som.ligar();
    this.ctx.comecou = true;
    document.getElementById('hud')!.style.visibility = 'visible';
    this.ctx.som.ambienteDe(this.ctx.ambiente.tipoAmbiente());
    this.ctx.hud.escurecer(false);
    travarPonteiro(this.ctx.renderer.domElement);
    if (!this.ctx.estado.flags.has('intro')) this.ctx.dialogos.tocar('vale_intro');
  }

  /** Salva (o checkpoint já está no save) e volta à tela inicial. */
  private sairParaTitulo() {
    const ctx = this.ctx;
    ctx.estado.salvar();
    ctx.agenda.limpar();
    ctx.eventos.emitir('voltouAoTitulo', {});
    ctx.menus.pausado = false;
    ctx.menus.pausa.fechar();
    ctx.menus.telaDons.fechar();
    ctx.viagem.mapaDoMundo?.fechar();
    ctx.comecou = false;
    ctx.hud.encerrar();
    ctx.dialogos.encerrar();
    ctx.hud.mostrarChefe(null);
    for (const s of ctx.sistemas) s.aoVoltarAoTitulo?.();
    ctx.som.ambienteDe(null);
    document.getElementById('hud')!.style.visibility = 'hidden';
    this.voltarAoTitulo();
  }

  /** Um quadro: o tempo, os menus e a pausa, as cenas da agenda, o jogo (se começou), as câmeras e o desenho. */
  /** Mede o quadro para a resolução dinâmica e, se ela mudou, refaz o tamanho do render. */
  private resolucaoDinamica(intervalo: number) {
    const g = this.ctx.prefs.graficos;
    if (g.dinamica === 'desligada' || this.sondagem) return;
    const escala = this.ctx.resolucao.medir(intervalo, Number(g.dinamica));
    if (escala === null) return;
    this.ctx.renderer.setPixelRatio(g.resolucao * escala);
    this.ctx.renderer.setSize(innerWidth, innerHeight);
    this.ctx.efeitos.tamanho(innerWidth, innerHeight);
  }

  private quadro() {
    const ctx = this.ctx;
    const bruto = this.ctx.relogio.getDelta();
    if (bruto > 0) this.ctx.qps += (1 / bruto - this.ctx.qps) * 0.05;
    this.resolucaoDinamica(bruto);
    this.sondar(bruto);
    let dt = Math.min(0.05, bruto);
    const dev = this.ctx.dev;
    if (dev) {
      // modo dev: câmera lenta, tempo congelado e avanço de um quadro por vez
      dt *= dev.escalaTempo;
      if (dev.escalaTempo === 0 && dev.passos > 0) {
        dt = 1 / 60;
        dev.passos--;
      }
    }
    if (ctx.menus.quadro(bruto)) return;
    ctx.agenda.atualizar(dt);
    if (ctx.comecou) this.atualizar(dt);
    else if (!ctx.modoCriacao) ctx.camera.girar(dt * 40, 0);
    ctx.cameras.atualizar(dt);
    ctx.entrada.fimDoQuadro();
  }

  /** Um quadro de jogo: cada sistema na ordem. */
  private atualizar(dt: number) {
    for (const f of this.ordem) f(dt);
  }
}
