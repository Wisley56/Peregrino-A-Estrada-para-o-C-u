import * as THREE from 'three';
import { REGIOES, cumpre } from '../historia/Regioes';
import { type Idade, identidadePadrao, visualDe } from '../core/Aparencia';
import { Npc } from '../entidades/Npc';
import { Area, IdArea } from '../mundo/Area';
import { desassar } from '../mundo/aberto/Assado';
import { REGIOES_ABERTAS } from '../mundo/aberto/MundoLeve';
import { type Carimbo, TerrenoMundo } from '../mundo/aberto/TerrenoMundo';
import type { FonteMapa } from '../ui/Minimapa';
import type { Mundo } from '../mundo/Mundo';
import { type Sistema, Parte } from './Sistema';

/**
 * As áreas e as regiões: qual é a atual, a passagem de uma a outra (a pé ou pelo véu escuro), as regiões que dormem
 * até a hora da história delas, o que se vê do mundo aberto, o checkpoint de chegada e a idade do peregrino.
 */
export class SistemaRegioes extends Parte implements Sistema {
  /** As regiões ao ar livre carregadas agora (as que têm lugar no mapa do mundo; as outras áreas são interiores). */
  regioesAbertas(): Area[] {
    return REGIOES_ABERTAS.flatMap((id) => this.ctx.carga.area(id) ?? []);
  }

  /** A área é uma região ao ar livre (carregada ou não)? */
  ehAberta(id: IdArea) {
    return (REGIOES_ABERTAS as readonly IdArea[]).includes(id);
  }

  /** O peregrino está no mundo aberto (numa região ao ar livre ou no ermo entre elas)? */
  get aberto() {
    return this.ctx.area === this.ctx.ermoDoMundo || this.ehAberta(this.ctx.area.id);
  }

  /**
   * O chão em que o peregrino pisa: no mundo aberto é o do mundo inteiro (o ermo responde pela região que manda em
   * cada ponto), para ele atravessar de uma região a outra sem trocar de chão; num interior, é o da própria área.
   */
  get fisica(): Area {
    return this.aberto ? this.ctx.ermo : this.ctx.area;
  }

  /** A área que dá a cor e o nome da cor na tela: no ermo, a região mais próxima (carregada ou não). */
  idDaRegiao(): IdArea {
    if (this.ctx.area !== this.ctx.ermoDoMundo) return this.ctx.area.id;
    const p = this.ctx.peregrino.pos, t = this.ctx.terrenoMundo;
    let melhor: IdArea = 'vale', d = Infinity;
    for (const c of t.carimbos) {
      const dist = t.distancia(c, p.x, p.z);
      if (dist < d) {
        d = dist;
        melhor = c.id;
      }
    }
    return melhor;
  }

  relogioRegiao = 0;
  /**
   * No mundo aberto, a área atual é a região em que o peregrino está (ou o ermo): muda sozinha quando ele cruza a
   * borda, sem véu. A folga de 3 m evita ficar trocando para lá e para cá em cima da linha.
   */
  reverRegiao(dt: number) {
    if (!this.aberto || this.ctx.transitando) return;
    const p = this.ctx.peregrino.pos, t = this.ctx.terrenoMundo;
    // a primeira região da lista que tem o ponto manda (a Cidade Alta vem antes da Baixa, que a abraça); a atual
    // segura até 3 m fora dela, as outras só tomam 3 m para dentro
    const atual = t.carimboDe(this.ctx.area.id);
    const c = t.carimbos.find((k) => t.distancia(k, p.x, p.z) < (k === atual ? 3 : -3)) ?? null;
    if (c !== atual && (c || !atual || t.distancia(atual, p.x, p.z) > 3)) {
      // a região ainda não chegou (o peregrino veio rápido demais, ou o computador está lento): espera na borda
      if (c && !this.ctx.carga.area(c.id)) this.esperarNaBorda(c.id);
      else {
        const nova = c ? this.areaPorId(c.id) : this.ctx.ermo;
        if (nova !== this.ctx.area) this.entrarEm(nova);
      }
    }
    this.relogioRegiao -= dt;
    if (this.relogioRegiao <= 0) {
      this.relogioRegiao = 0.5;
      this.verRegioes();
    }
  }

  private esperando = false;
  /** Segura o peregrino na borda, sob o véu escuro, até a região carregar. */
  esperarNaBorda(id: IdArea) {
    if (this.esperando) return;
    this.esperando = true;
    this.ctx.transitando = true;
    this.ctx.hud.escurecer(true);
    this.ctx.hud.anunciar('O caminho se abre…', 2);
    const fim = () => {
      this.esperando = false;
      this.ctx.transitando = false;
      this.ctx.hud.escurecer(false);
    };
    this.ctx.carga.garantir(id).then(fim, (e) => {
      console.error(e);
      fim();
    });
  }

  /** A cada quadro: a região muda sozinha na borda, a área anda e o chão do mundo acompanha o peregrino. */
  atualizar(dt: number) {
    const per = this.ctx.peregrino;
    this.reverRegiao(dt);
    this.ctx.area.atualizar?.(dt, per.pos);
    // os chunks e o mar do mundo acompanham o peregrino também dentro das regiões
    if (this.aberto && this.ctx.area !== this.ctx.ermoDoMundo) this.ctx.ermo.atualizar(dt, per.pos);
  }

  /** Entra numa região (ou no ermo) andando: a luz, a névoa e o céu mudam aos poucos, e a cor não salta. */
  entrarEm(nova: Area) {
    const de = this.ctx.ambiente.fotoDoAmbiente();
    const deArea = this.ctx.area.id;
    this.ctx.area = nova;
    this.visitar(nova);
    this.ctx.eventos.emitir('entrouNaArea', { de: deArea, para: nova.id });
    this.ctx.ambiente.aplicarAmbiente();
    this.ctx.ambiente.mistura = { de, para: this.ctx.ambiente.fotoDoAmbiente(), t: 0 };
    this.ctx.ambiente.porAmbiente(de, de, 0);
    this.ctx.ambiente.semSaltoDeCor = true;
    if (!this.ehAberta(nova.id)) return;
    if (this.acordada(nova.id)) this.chegouAndando(nova);
    else this.ctx.hud.anunciar(`${REGIOES[nova.id].nome}: a história daqui ainda dorme. Ela espera a hora dela.`, 3.4);
  }

  /**
   * A história de uma região ao ar livre já chegou lá? Vai-se a qualquer lugar a qualquer hora (a pé, a nado), mas
   * a região alcançada antes do capítulo dela fica **adormecida**: sem cor, sem santos, sem chefão e sem cenas, até
   * a hora dela. As condições são as que antes abriam a passagem com F para ela.
   */
  acordada(id: IdArea) {
    const r = REGIOES[id].acorda;
    return !r || cumpre(r, { tem: (f) => this.ctx.estado.flags.has(f), venceu: (s) => this.ctx.estado.sombrasVencidas.has(s), veuAberto: this.veuAberto() });
  }

  /** O véu do oeste foi desfeito (com o Vale liberado, vale a flag, que é marcada junto). */
  private veuAberto() {
    const vale = this.ctx.carga.area('vale') as Mundo | undefined;
    return vale ? vale.veuAberto : this.ctx.estado.flags.has('veu_oeste');
  }

  /** A área atual é uma região adormecida. */
  get dormente() {
    return this.ctx.area !== this.ctx.ermoDoMundo && this.ehAberta(this.ctx.area.id) && !this.acordada(this.ctx.area.id);
  }

  /** Quais regiões dormiam da última vez que se olhou (para só mexer no que mudou). */
  readonly sono = new Map<IdArea, boolean>();
  /** Os santos escondidos de cada região adormecida, e se estavam visíveis antes. */
  readonly santosEscondidos = new Map<IdArea, Map<Npc, boolean>>();

  /**
   * Põe para dormir (ou acorda) cada região conforme a história: a região sabe o que não pode começar sozinha; os
   * santos dela (os de modelo próprio, com a iconografia) somem até a hora deles.
   */
  revisarSono() {
    const t = this.ctx.terrenoMundo;
    for (const a of this.regioesAbertas()) {
      const dorme = !this.acordada(a.id);
      const c = t.carimboDe(a.id);
      // enquanto dorme, um santo que a própria região tornar a mostrar (ao se rearrumar) volta a sumir
      const esconder = (vistos: Map<Npc, boolean>) => {
        for (const n of Npc.lista)
          if (typeof n.def.visual === 'function' && n.raiz.visible && c && t.distancia(c, n.pos.x, n.pos.z) <= 0) {
            vistos.set(n, true);
            n.raiz.visible = false;
          }
      };
      if (this.sono.get(a.id) === dorme) {
        if (dorme) esconder(this.santosEscondidos.get(a.id) ?? new Map());
        continue;
      }
      this.sono.set(a.id, dorme);
      if (dorme) {
        const vistos = new Map<Npc, boolean>();
        esconder(vistos);
        this.santosEscondidos.set(a.id, vistos);
        a.dormir?.(true);
      } else {
        for (const [n, v] of this.santosEscondidos.get(a.id) ?? []) n.raiz.visible = v;
        this.santosEscondidos.delete(a.id);
        a.dormir?.(false);
      }
      // o tempo de lá muda com o sono (o naufrágio: a enseada calma ou a tempestade)
      if (a === this.ctx.area) this.ctx.ambiente.aplicarAmbiente();
    }
  }

  /**
   * Chegou a pé (ou a nado) a uma região acordada: o que a passagem com F fazia na chegada. Na primeira vez, a fala
   * de chegada, e o lugar de chegada da região passa a ser o checkpoint.
   */
  chegouAndando(a: Area) {
    const def = REGIOES[a.id];
    const fala = () => {
      if (!def.chegada || !def.entrou || !this.ctx.primeiraVez(def.entrou)) return;
      this.guardarChegada(a);
      this.ctx.dialogos.tocar(def.chegada);
    };
    // uma região pode fazer a chegada do jeito dela (a Bahia: os anos passam no caminho)
    for (const m of this.ctx.modulos) if (m.chegouAndando?.(a, fala)) return;
    fala();
  }

  /** O lugar de chegada de uma região passa a ser o checkpoint (o peregrino volta para lá se cair). */
  guardarChegada(a: Area) {
    const c = (a as Area & { chegada?: THREE.Vector3 }).chegada;
    if (!c) return;
    this.ctx.estado.checkpoint = [c.x, a.altura(c.x, c.z), c.z];
    this.ctx.estado.checkpointArea = a.id;
    this.ctx.estado.salvar();
  }

  /**
   * O que do mundo aberto se vê agora: a região em que se está, as vizinhas que a névoa deixa ver, e o ermo. O mar
   * e a chuva próprios de uma região só aparecem com o peregrino dentro dela; fora, vê-se o mar do mundo.
   */
  verRegioes() {
    const ab = this.aberto;
    const p = this.ctx.peregrino.pos, t = this.ctx.terrenoMundo;
    const alcance = Math.max(400, (this.ctx.ambiente.mistura?.para.longe ?? (this.ctx.cena.fog as THREE.Fog).far) + 80);
    for (const a of this.regioesAbertas()) {
      const c = t.carimboDe(a.id);
      const perto = ab && !!c && t.distancia(c, p.x, p.z) < alcance;
      a.grupo.visible = a === this.ctx.area || perto;
      // a baía é a da Cidade Baixa, e é ela que se vê também do alto da escarpa
      a.presente?.(a === this.ctx.area || (a.id === 'bahiabaixa' && this.ctx.area.id === 'bahiaalta'));
    }
    this.revisarSono();
    this.ctx.barco.grupo.visible = ab && Math.hypot(this.ctx.barco.pos.x - p.x, this.ctx.barco.pos.z - p.z) < alcance;
    this.ctx.barco.efeitos.visible = this.ctx.barco.grupo.visible;
    if (ab) this.ctx.viagem.descobrirPelaVolta();
    this.ctx.ermo.grupo.visible = ab;
    const marProprio = (['creta', 'naufragio', 'malta', 'bahiabaixa', 'bahiaalta'] as IdArea[]).includes(this.ctx.area.id);
    this.ctx.ermo.mostrarMar(ab && !marProprio);
    // o que chegou perto carrega, o que ficou longe é liberado
    this.ctx.carga.revisar();
  }

  /** A área (carregada: é a atual, a do checkpoint, ou uma que acabou de ser garantida). */
  areaPorId(id: IdArea): Area {
    return id === 'ermo' ? this.ctx.ermo : this.ctx.carga.exigir(id);
  }

  /** Marca a área como visitada (o mapa-múndi a revela). O ermo não conta: dele ficam as quadras pisadas. */
  visitar(a: Area) {
    if (a === this.ctx.ermoDoMundo || this.ctx.estado.visitadas.has(a.id)) return;
    this.ctx.estado.visitadas.add(a.id);
    this.ctx.estado.salvar();
  }

  /**
   * O chão do mundo inteiro: as regiões ao ar livre carimbadas no terreno procedural. Uma região carregada responde
   * pelo próprio chão (exato); uma que não está, pelo chão assado do mundo leve (a borda exata e o miolo em 4 m).
   */
  criarTerrenoMundo() {
    return new TerrenoMundo(this.ctx.mundoLeve.carimbos.map((cru): Carimbo => {
      const assado = desassar(cru);
      let viva: { a: Area; f: FonteMapa } | null = null;
      const regiao = () => {
        const a = this.ctx.carga.area(cru.id);
        if (!a) return null;
        if (viva?.a !== a) viva = { a, f: a.fonteMapa() };
        return viva;
      };
      return {
        ...assado,
        altura: (x, z) => regiao()?.a.altura(x, z) ?? assado.altura(x, z),
        cor: (x, z) => {
          const r = regiao();
          return r ? r.f.cor(x, z) : assado.cor(x, z);
        },
      };
    }));
  }

  /** Escurece, troca de área, guarda o lugar de chegada como checkpoint e clareia. */
  trocarArea(para: Area | IdArea, pos: THREE.Vector3, rumo: number, depois?: () => void, manterCarga = false) {
    if (this.ctx.transitando) return;
    const id = typeof para === 'string' ? para : para.id;
    this.ctx.transitando = true;
    this.ctx.combate.travado = null;
    if (!manterCarga) this.ctx.peregrino.carregar(null);
    for (const m of this.ctx.modulos) m.tirarPeso?.();
    this.ctx.oracao.torpor = 0;
    this.ctx.hud.escurecer(true);
    // a região de destino pode ainda não estar carregada: carrega no escuro (e avisa se demorar)
    let pronta = false, falhou = false, avisou = false;
    this.ctx.carga.garantir(id).then(() => (pronta = true), (e) => {
      console.error(e);
      falhou = true;
    });
    const chegar = () => {
      if (falhou) {
        this.ctx.hud.escurecer(false);
        this.ctx.transitando = false;
        this.ctx.hud.anunciar('O caminho não se abriu (veja o console).', 3);
        return;
      }
      if (!pronta) {
        if (!avisou) this.ctx.hud.anunciar('O caminho se abre…', 2);
        avisou = true;
        this.ctx.agenda.depois(0.2, chegar);
        return;
      }
      const destino = this.areaPorId(id);
      this.ctx.combate.projeteis.forEach((p) => this.ctx.cena.remove(p.malha));
      this.ctx.combate.projeteis = [];
      this.ctx.barco.aBordo = false;
      const deArea = this.ctx.area.id;
      this.ctx.area = destino;
      this.visitar(destino);
      this.ctx.eventos.emitir('entrouNaArea', { de: deArea, para: destino.id });
      this.ctx.ambiente.aplicarAmbiente();
      const y = destino.altura(pos.x, pos.z);
      // um marco da história (a viagem para a Bahia): os anos passam no escuro da transição
      if (this.idadeDaHistoria() !== this.idadeVestida) this.vestirPeregrino();
      this.ctx.peregrino.teleportar(pos.x, y, pos.z);
      this.ctx.peregrino.rumo = rumo;
      this.ctx.camera.guinada = rumo + Math.PI;
      this.ctx.camera.reposicionar();
      this.ctx.pomba.raiz.position.set(pos.x, y + 3, pos.z);
      this.ctx.estado.checkpoint = [pos.x, y, pos.z];
      this.ctx.estado.checkpointArea = destino.id;
      this.ctx.estado.salvar();
      this.ctx.hud.escurecer(false);
      this.ctx.transitando = false;
      depois?.();
    };
    this.ctx.agenda.depois(0.8, chegar);
  }

  /** Garante a região do checkpoint e põe o peregrino lá. */
  async irAoCheckpoint() {
    await this.ctx.carga.garantir(this.ctx.estado.checkpointArea);
    this.posicionarNoCheckpoint();
  }

  posicionarNoCheckpoint() {
    this.ctx.navegacao.porBarco();
    this.ctx.area = this.areaPorId(this.ctx.estado.checkpointArea);
    this.ctx.ambiente.aplicarAmbiente();
    let [x, y, z] = this.ctx.estado.checkpoint;
    // um checkpoint fora da própria região (as regiões mudaram de lugar no mapa): volta à chegada dela
    const c = this.ehAberta(this.ctx.area.id) ? this.ctx.terrenoMundo.carimboDe(this.ctx.area.id) : null;
    const chegada = (this.ctx.area as Area & { chegada?: THREE.Vector3 }).chegada;
    if (c && chegada && this.ctx.terrenoMundo.distancia(c, x, z) > 0) [x, y, z] = [chegada.x, this.ctx.area.altura(chegada.x, chegada.z), chegada.z];
    this.ctx.peregrino.teleportar(x, y, z);
    this.ctx.peregrino.rumo = Math.PI; // olhando para o norte
    this.ctx.camera.reposicionar();
    this.vestirPeregrino();
    this.ctx.dons.lamparinaAcesa = this.ctx.estado.flags.has('lamparina') && this.ctx.area.id === 'cripta';
    this.ctx.dons.atualizarLamparina();
    this.ctx.pomba.raiz.position.set(x, y + 3, z);
  }

  /**
   * A idade vem da história, não da criação (Documento base): jovem nas primeiras regiões (o Vale, o Deserto e a
   * Cidade Dourada), adulto da Bahia em diante (os anos passam na viagem por mar) e idoso no capítulo final.
   * `?idade=jovem|adulto|idoso` força uma idade para testar.
   */
  idadeDaHistoria(): Idade {
    const teste = new URLSearchParams(location.search).get('idade');
    if (teste === 'jovem' || teste === 'adulto' || teste === 'idoso') return teste;
    const f = this.ctx.estado.flags;
    return f.has('peregrino_adulto') || f.has('bahia_entrou') ? 'adulto' : 'jovem';
  }

  /** A idade com que o peregrino está vestido agora (para só remontar o boneco quando ela muda). */
  idadeVestida: Idade | null = null;

  /** Aplica a identidade salva (ou a padrão) com a idade em que a história está. */
  vestirPeregrino() {
    const id = this.ctx.estado.identidade ?? identidadePadrao();
    this.idadeVestida = this.idadeDaHistoria();
    this.ctx.peregrino.vestir(visualDe(id, this.idadeVestida));
  }

  /** Teleporta dentro da área ou troca de área (modo dev). */
  irPara(id: IdArea, pos: THREE.Vector3, rumo = Math.PI) {
    const destino = this.areaPorId(id);
    if (destino !== this.ctx.area) return this.trocarArea(destino, pos, rumo);
    const y = destino.altura(pos.x, pos.z);
    this.ctx.peregrino.teleportar(pos.x, y, pos.z);
    this.ctx.peregrino.rumo = rumo;
    this.ctx.camera.guinada = rumo + Math.PI;
    this.ctx.camera.reposicionar();
    this.ctx.pomba.raiz.position.set(pos.x, y + 3, pos.z);
    this.ctx.combate.travado = null;
  }

  /** Cura corações e energia e tira o peso, o torpor e o que vai nas costas (o painel do modo dev). */
  curar() {
    this.ctx.estado.restaurar();
    for (const m of this.ctx.modulos) m.tirarPeso?.();
    this.ctx.oracao.torpor = 0;
    this.ctx.peregrino.carregar(null);
  }
}
