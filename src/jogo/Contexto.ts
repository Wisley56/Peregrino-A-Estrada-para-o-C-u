import * as THREE from 'three';
import { CameraTerceira } from '../core/Camera';
import { Entrada } from '../core/Entrada';
import { Estado } from '../core/Estado';
import type { Flag } from '../historia/Flags';
import type { EventoInk } from '../historia/EventosInk';
import { Agenda } from '../core/Agenda';
import { Eventos } from '../core/Eventos';
import { Som } from '../core/Som';
import { identidadePadrao, visualDe } from '../core/Aparencia';
import { Efeitos } from '../fx/Efeitos';
import { Hud } from '../ui/Hud';
import { Dialogos } from '../dialogo/Dialogos';
import type { Mundo } from '../mundo/Mundo';
import type { Cripta } from '../mundo/Cripta';
import type { Area, IdArea } from '../mundo/Area';
import { Ermo } from '../mundo/aberto/MundoAberto';
import { TerrenoMundo } from '../mundo/aberto/TerrenoMundo';
import type { MundoLeve } from '../mundo/aberto/MundoLeve';
import type { Deserto } from '../mundo/Deserto';
import type { PocoMeioDia } from '../mundo/PocoMeioDia';
import type { Cidade } from '../mundo/Cidade';
import type { BahiaAlta, BahiaBaixa } from '../mundo/Bahia';
import type { Creta } from '../mundo/Creta';
import type { Tempestade } from '../mundo/Tempestade';
import type { Naufragio } from '../mundo/Naufragio';
import type { Malta } from '../mundo/Malta';
import type { Banquete } from '../mundo/Banquete';
import { Barco } from '../entidades/Barco';
import { Peregrino } from '../entidades/Peregrino';
import { Pomba } from '../entidades/Pomba';
import { Preferencias } from '../core/Preferencias';
import { ResolucaoDinamica } from '../core/ResolucaoDinamica';
import type { OpcoesDev } from '../dev/tipos';
import type { ModuloRegiao } from '../regioes/Modulo';
import type { Sistema } from '../sistemas/Sistema';
import { SistemaRegioes } from '../sistemas/Regioes';
import { SistemaAmbiente } from '../sistemas/Ambiente';
import { SistemaInteracoes } from '../sistemas/Interacoes';
import { SistemaConversa } from '../sistemas/Conversa';
import { SistemaViagem } from '../sistemas/Viagem';
import { SistemaNavegacao } from '../sistemas/Navegacao';
import { SistemaOracao } from '../sistemas/Oracao';
import { SistemaGraca } from '../sistemas/Graca';
import { SistemaSacramentos } from '../sistemas/Sacramentos';
import { SistemaComunhao } from '../sistemas/Comunhao';
import { SistemaDons } from '../sistemas/Dons';
import { SistemaCombate } from '../sistemas/Combate';
import { SistemaMapas } from '../sistemas/Mapas';
import { SistemaFauna } from '../sistemas/Fauna';
import { SistemaMenus } from '../sistemas/Menus';
import { SistemaControle } from '../sistemas/Controle';
import { SistemaCameras } from '../sistemas/Cameras';
import { Carga, PACOTES, type IdPacote } from '../regioes/Carga';
import type { HistoriaDoVale } from '../regioes/vale/historia';
import type { HistoriaDoDeserto } from '../regioes/deserto/historia';
import type { HistoriaDaCidade } from '../regioes/cidade/historia';
import type { HistoriaDaBahia } from '../regioes/bahia/historia';
import type { HistoriaDeCreta } from '../regioes/creta/historia';
import type { HistoriaDoNavio } from '../regioes/navio/historia';
import type { HistoriaDoNaufragio } from '../regioes/naufragio/historia';
import type { HistoriaDeMalta } from '../regioes/malta/historia';

/** A história de cada região, por pacote. */
export interface Historias {
  vale: HistoriaDoVale; deserto: HistoriaDoDeserto; cidade: HistoriaDaCidade; bahia: HistoriaDaBahia;
  creta: HistoriaDeCreta; navio: HistoriaDoNavio; naufragio: HistoriaDoNaufragio; malta: HistoriaDeMalta;
}

/** O que o `Jogo` faz quando um sistema pede (a tela de Gráficos mudou; o jogador saiu para o título). */
export interface AcoesDoJogo {
  graficos(): void;
  sair(): void;
}

/**
 * O que os sistemas e os módulos de região compartilham: os serviços (estado, HUD, som, diálogos, câmera), as áreas
 * do mundo, o estado do momento (a área atual, uma passagem ou uma queda em curso) e os próprios sistemas. O `Jogo`
 * cria um só e o entrega a todos; ninguém precisa conhecer o `Jogo`.
 */
export class Contexto {
  readonly cena = new THREE.Scene();
  readonly estado = new Estado();
  readonly hud = new Hud();
  /** Conversas e falas, escritas em Ink (src/dialogos/*.ink). */
  readonly dialogos: Dialogos = new Dialogos(this.hud, {
    // o build confere as flags dos roteiros contra o registro (tools/vite-plugin-ink.ts)
    tem: (f) => this.estado.flags.has(f as Flag),
    marcar: (f) => this.marcar(f as Flag),
    nivel: (d) => this.estado.nivel(d as Parameters<Estado['nivel']>[0]),
    valor: (k) => this.conversa.valorDialogo(k),
    nome: () => (this.estado.identidade ?? identidadePadrao()).nome,
    feminino: () => (this.estado.identidade ?? identidadePadrao()).genero === 'f',
    evento: (e) => this.conversa.eventoDialogo(e as EventoInk),
    descobriu: (p) => this.estado.pontos.has(p),
  });
  readonly som = new Som();
  /** As regiões sob demanda: o que está carregado, o que carregar e o que liberar (`src/regioes/Carga.ts`). */
  readonly carga: Carga = new Carga(this);
  /** Área onde o peregrino está agora (definida na largada, em `posicionarNoCheckpoint`). */
  area!: Area;
  readonly peregrino = new Peregrino(visualDe(identidadePadrao()));
  /** Opções do painel de desenvolvedor (`src/dev`). Só existe no modo dev; em produção fica sempre null. */
  dev: OpcoesDev | null = null;
  readonly pomba = new Pomba();
  /** Cenas com atraso ("daqui a 0,9 s, toque a fala"): contam o tempo do jogo, param na pausa e somem ao sair. */
  agenda = new Agenda();
  /** Os acontecimentos do jogo, para quem quiser ouvir (ver `MapaDeEventos`). */
  readonly eventos = new Eventos();
  readonly prefs = new Preferencias();
  /** A resolução dinâmica (a escala sobre a resolução da tela de Gráficos). */
  readonly resolucao = new ResolucaoDinamica();
  /** Quadros por segundo (média suave), mostrados na aba Gráficos. */
  qps = 60;
  readonly relogio = new THREE.Clock();
  /** O barco do peregrino (o saveiro pequeno que ele mesmo conduz pelo mar). */
  readonly barco = new Barco();

  // As áreas das regiões. Cada uma só existe com o pacote da região carregado: quem as usa é a própria região, ou
  // um sistema que já sabe que ela está carregada (a área atual, o checkpoint). Ver `Carga.exigir`.
  get mundo() { return this.carga.exigir('vale') as Mundo; }
  get cripta() { return this.carga.exigir('cripta') as Cripta; }
  set cripta(c: Cripta) { this.carga.registrar(c); }
  get deserto() { return this.carga.exigir('deserto') as Deserto; }
  get meiodia() { return this.carga.exigir('meiodia') as PocoMeioDia; }
  get cidade() { return this.carga.exigir('cidade') as Cidade; }
  /** O Salão do Banquete, dentro do palácio: a arena da Gula. */
  get banquete() { return this.carga.exigir('palacio') as Banquete; }
  get bahiaBaixa() { return this.carga.exigir('bahiabaixa') as BahiaBaixa; }
  get bahiaAlta() { return this.carga.exigir('bahiaalta') as BahiaAlta; }
  get creta() { return this.carga.exigir('creta') as Creta; }
  get navio() { return this.carga.exigir('navio') as Tempestade; }
  get naufragio() { return this.carga.exigir('naufragio') as Naufragio; }
  get malta() { return this.carga.exigir('malta') as Malta; }

  /** A posição `<área>.<marco>` do mundo leve (as chegadas, o início do Vale, os lugares dos pontos de viagem). */
  marco(chave: string): THREE.Vector3 {
    const m = this.mundoLeve.marcos[chave];
    if (!m) throw new Error(`mundo leve: sem o marco ${chave}`);
    return new THREE.Vector3(...m);
  }

  /** O que se sabe das regiões sem construí-las (o chão assado e os marcos): chega no começo de `Jogo.carregar`. */
  mundoLeve!: MundoLeve;
  /** O chão do mundo inteiro (as regiões e a terra entre elas). */
  terrenoDoMundo: TerrenoMundo | null = null;
  get terrenoMundo() {
    return (this.terrenoDoMundo ??= this.regioes.criarTerrenoMundo());
  }

  ermoDoMundo: Ermo | null = null;
  /** A terra de ligação e o mar aberto, e a física de todo o mundo aberto. */
  get ermo() {
    if (!this.ermoDoMundo) {
      this.ermoDoMundo = new Ermo(this.terrenoMundo, (id: IdArea) => this.carga.area(id) ?? null, this.mundoLeve.carimbos);
      this.cena.add(this.ermoDoMundo.grupo);
    }
    return this.ermoDoMundo;
  }

  /** A peregrinação começou (fora da tela inicial e da criação do personagem). */
  comecou = false;
  /** A criação do personagem está aberta. */
  modoCriacao = false;
  /** Uma passagem (o véu escuro entre duas áreas, uma cena) está em curso: o peregrino não anda. */
  transitando = false;
  /** O peregrino caiu e está voltando ao último descanso. */
  morrendo = false;
  /** Neste quadro o peregrino não age (conversa, passagem ou queda): calculado no começo do quadro. */
  parado = false;
  /** Havia uma conversa aberta no começo do quadro. */
  emDialogo = false;
  /**
   * Quem vai nas costas do peregrino: o menino ('menino'), um dos enfermos (o id) ou ninguém. Não vai para o save:
   * ao recarregar, o menino volta para Dulce e o enfermo para onde estava caído.
   */
  nasCostas: string | null = null;
  /** O que fazer quando a conversa do naufrágio fechar (os presos salvos: todos ao mar). */
  aposDialogo: (() => void) | null = null;

  readonly efeitos: Efeitos;
  readonly regioes: SistemaRegioes;
  readonly ambiente: SistemaAmbiente;
  readonly interacoes: SistemaInteracoes;
  readonly conversa: SistemaConversa;
  readonly viagem: SistemaViagem;
  readonly navegacao: SistemaNavegacao;
  readonly oracao: SistemaOracao;
  readonly graca: SistemaGraca;
  readonly sacramentos: SistemaSacramentos;
  /** A cena da comunhão (src/sistemas/Comunhao.ts). */
  readonly comunhao: SistemaComunhao;
  readonly dons: SistemaDons;
  readonly combate: SistemaCombate;
  readonly mapas: SistemaMapas;
  readonly fauna: SistemaFauna;
  readonly menus: SistemaMenus;
  readonly controle: SistemaControle;
  readonly cameras: SistemaCameras;
  /**
   * A história de cada região carregada (`src/regioes/<id>/historia.ts`). Pedir a de uma região que não está
   * carregada é erro: para chamar outra região (o embarque em Creta leva ao navio), use `carga.garantir` antes.
   */
  readonly historias = Object.defineProperties({}, Object.fromEntries((Object.keys(PACOTES) as IdPacote[]).map((p) => [p, {
    get: () => this.carga.modulo(p) ?? (() => { throw new Error(`a história de ${p} não está carregada`); })(),
  }]))) as Historias;
  /** As das regiões carregadas, na ordem em que o jogo as consulta (a carga as mantém). */
  readonly modulos: ModuloRegiao[] = [];
  /** Os sistemas com o que fazer numa queda ou na volta ao título. */
  readonly sistemas: Sistema[];

  constructor(
    readonly renderer: THREE.WebGLRenderer,
    readonly camera: CameraTerceira,
    readonly entrada: Entrada,
    acoes: AcoesDoJogo,
  ) {
    this.efeitos = new Efeitos(renderer, this.cena, camera.cam);
    this.ambiente = new SistemaAmbiente(this);
    this.cena.add(this.barco.grupo, this.barco.efeitos);
    this.regioes = new SistemaRegioes(this);
    this.interacoes = new SistemaInteracoes(this);
    this.conversa = new SistemaConversa(this);
    this.viagem = new SistemaViagem(this);
    this.navegacao = new SistemaNavegacao(this);
    this.oracao = new SistemaOracao(this);
    this.graca = new SistemaGraca(this);
    this.sacramentos = new SistemaSacramentos(this);
    this.comunhao = new SistemaComunhao(this);
    this.dons = new SistemaDons(this);
    this.combate = new SistemaCombate(this);
    this.mapas = new SistemaMapas(this);
    this.fauna = new SistemaFauna(this);
    this.menus = new SistemaMenus(this, acoes);
    this.controle = new SistemaControle(this);
    this.cameras = new SistemaCameras(this);
    this.sistemas = [this.oracao, this.dons, this.combate, this.comunhao];
    this.cena.add(this.peregrino.raiz, this.pomba.raiz);
    this.graca.coluna.visible = false;
    this.cena.add(this.graca.coluna, this.combate.flashLuz);
  }

  marcar(flag: Flag) {
    this.estado.flags.add(flag);
    this.estado.salvar();
    this.eventos.emitir('flagMarcada', { flag });
  }

  primeiraVez(flag: Flag) {
    if (this.estado.flags.has(flag)) return false;
    this.marcar(flag);
    return true;
  }
}
