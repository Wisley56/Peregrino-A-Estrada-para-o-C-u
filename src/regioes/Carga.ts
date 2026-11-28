import * as THREE from 'three';
import { Npc } from '../entidades/Npc';
import type { Area, IdArea } from '../mundo/Area';
import type { IdRegiaoAberta } from '../mundo/aberto/MundoLeve';
import type { Contexto } from '../jogo/Contexto';
import type { ModuloRegiao } from './Modulo';
import { Parte } from '../sistemas/Sistema';

/** O que o pacote de uma região monta: as áreas dela e, com elas já registradas, o módulo de história. */
export interface PacoteMontado {
  areas: Area[];
  criarModulo(): ModuloRegiao;
}

/** O código de uma região (`src/regioes/<id>/index.ts`), que o Vite põe num pedaço à parte do pacote. */
export interface CodigoDaRegiao {
  montar(ctx: Contexto): PacoteMontado;
}

interface DefPacote {
  /** As áreas do pacote (as interiores também: a cripta vem com o Vale). */
  areas: readonly IdArea[];
  /** As regiões ao ar livre do pacote, cuja distância decide quando ele carrega e quando é liberado. */
  abertas: readonly IdRegiaoAberta[];
  importar(): Promise<CodigoDaRegiao>;
}

/**
 * Os pacotes, na ordem em que os sistemas consultam os módulos (a de antes da divisão: a ordem importa para quem
 * dá a última palavra, como o ambiente do momento). O navio não tem lugar no mapa: carrega quando se embarca.
 */
export const PACOTES = {
  vale: { areas: ['vale', 'cripta'], abertas: ['vale'], importar: () => import('./vale') },
  deserto: { areas: ['deserto', 'meiodia'], abertas: ['deserto'], importar: () => import('./deserto') },
  cidade: { areas: ['cidade', 'palacio'], abertas: ['cidade'], importar: () => import('./cidade') },
  bahia: { areas: ['bahiabaixa', 'bahiaalta'], abertas: ['bahiabaixa', 'bahiaalta'], importar: () => import('./bahia') },
  creta: { areas: ['creta'], abertas: ['creta'], importar: () => import('./creta') },
  navio: { areas: ['navio'], abertas: [], importar: () => import('./navio') },
  naufragio: { areas: ['naufragio'], abertas: ['naufragio'], importar: () => import('./naufragio') },
  malta: { areas: ['malta'], abertas: ['malta'], importar: () => import('./malta') },
} as const satisfies Record<string, DefPacote>;
export type IdPacote = keyof typeof PACOTES;
const IDS = Object.keys(PACOTES) as IdPacote[];

/** O pacote de uma área (o ermo não tem: é sempre carregado). */
export function pacoteDe(id: IdArea): IdPacote | null {
  return IDS.find((p) => (PACOTES[p].areas as readonly IdArea[]).includes(id)) ?? null;
}

/** A esta distância (m) da borda de uma região, o pacote dela começa a carregar; além de `LIBERAR`, é liberado. */
export const CARREGAR = 300, LIBERAR = 500;

interface Carregado {
  modulo: ModuloRegiao;
  /** Os grupos que o pacote pôs em cena (para liberar a memória deles depois). */
  grupos: THREE.Object3D[];
}

/**
 * As regiões sob demanda. Cada pacote (o código, as áreas e a história de uma região) vem por `import()` quando o
 * peregrino chega a `CARREGAR` m dela, e é liberado além de `LIBERAR` m (as geometrias, os materiais e as texturas
 * que só ele usava voltam para o navegador). O estado da região está no save (as flags), então recarregá-la a
 * reconstrói igual. Nunca se libera a região onde se está, nem a do checkpoint (é para lá que se volta ao cair).
 */
export class Carga extends Parte {
  private readonly areas = new Map<IdArea, Area>();
  private readonly carregados = new Map<IdPacote, Carregado>();
  private readonly pendentes = new Map<IdPacote, Promise<void>>();
  /** Uma carga por vez: o que cada uma põe em cena é contado como dela. */
  private fila: Promise<unknown> = Promise.resolve();
  /** Quanto custou cada carga (ms), para o painel do modo dev. */
  readonly medida = new Map<IdPacote, number>();

  /** A área, se o pacote dela está carregado. */
  area(id: IdArea): Area | undefined {
    return this.areas.get(id);
  }

  /** A área, que precisa estar carregada (quem chama sabe que está: a área atual, o checkpoint, a própria região). */
  exigir(id: IdArea): Area {
    const a = this.areas.get(id);
    if (!a) throw new Error(`a área ${id} não está carregada (pacote ${pacoteDe(id)})`);
    return a;
  }

  /** Registra uma área refeita pelo módulo da região (a cripta, remontada a partir do progresso). */
  registrar(a: Area) {
    this.areas.set(a.id, a);
  }

  /** O módulo de história do pacote, se carregado. */
  modulo(p: IdPacote): ModuloRegiao | undefined {
    return this.carregados.get(p)?.modulo;
  }

  carregado(p: IdPacote) {
    return this.carregados.has(p);
  }

  /** Os pacotes carregados agora. */
  get lista(): IdPacote[] {
    return IDS.filter((p) => this.carregados.has(p));
  }

  /** Garante que o pacote (ou o pacote da área) está carregado. */
  garantir(qual: IdPacote | IdArea): Promise<void> {
    const p = qual in PACOTES ? (qual as IdPacote) : pacoteDe(qual as IdArea);
    if (!p || this.carregados.has(p)) return Promise.resolve();
    let pendente = this.pendentes.get(p);
    if (!pendente) {
      pendente = this.fila.catch(() => {}).then(() => this.carregar(p)).finally(() => this.pendentes.delete(p));
      this.fila = pendente;
      this.pendentes.set(p, pendente);
    }
    return pendente;
  }

  private async carregar(p: IdPacote) {
    const ctx = this.ctx;
    if (this.carregados.has(p)) return;
    const codigo = await PACOTES[p].importar();
    const t0 = performance.now();
    const antes = new Set(ctx.cena.children);
    const montado = codigo.montar(ctx);
    for (const a of montado.areas) this.areas.set(a.id, a);
    const modulo = montado.criarModulo();
    ctx.cena.add(...montado.areas.map((a) => a.grupo));
    // os módulos ficam na ordem dos pacotes
    this.carregados.set(p, { modulo, grupos: [] });
    ctx.modulos.length = 0;
    for (const q of IDS) {
      const c = this.carregados.get(q);
      if (c) ctx.modulos.push(c.modulo);
    }
    // o módulo arruma as áreas a partir do estado (o que a largada fazia com todas)
    if (modulo.carregar) await modulo.carregar();
    else modulo.reiniciar?.();
    const areas = PACOTES[p].areas.map((id) => this.areas.get(id)).filter((a): a is Area => !!a);
    await ctx.fauna.povoarAreas(areas);
    // tudo o que entrou em cena desde o começo da carga é deste pacote (as áreas, a fauna, a cripta)
    this.carregados.get(p)!.grupos = ctx.cena.children.filter((o) => !antes.has(o));
    for (const a of areas) ctx.regioes.sono.delete(a.id);
    ctx.navegacao.aoCarregarRegiao();
    ctx.interacoes.criarInteracoes();
    // (na largada ainda não há área atual: quem põe o peregrino no checkpoint aplica o ambiente)
    if (ctx.area) ctx.ambiente.aplicarAmbiente();
    this.medida.set(p, performance.now() - t0);
  }

  /** Pode liberar o pacote agora? Não o que ainda está carregando, o da área atual, o do checkpoint, nem numa passagem. */
  private protegido(p: IdPacote) {
    const ctx = this.ctx;
    return ctx.transitando || this.pendentes.has(p) || pacoteDe(ctx.area.id) === p || pacoteDe(ctx.estado.checkpointArea) === p || !!this.modulo(p)?.lutando?.();
  }

  /** Libera o pacote: tira de cena, esquece as áreas, a fauna, os NPCs e as interações, e devolve a memória. */
  descarregar(p: IdPacote) {
    const c = this.carregados.get(p);
    if (!c || this.protegido(p)) return false;
    const ctx = this.ctx;
    this.carregados.delete(p);
    ctx.modulos.splice(ctx.modulos.indexOf(c.modulo), 1);
    for (const id of PACOTES[p].areas) {
      const a = this.areas.get(id);
      if (a && !c.grupos.includes(a.grupo)) c.grupos.push(a.grupo);
      this.areas.delete(id);
      ctx.fauna.esquecer(id);
      ctx.regioes.sono.delete(id);
      ctx.regioes.santosEscondidos.delete(id);
      ctx.mapas.minimapa.esquecer(id);
    }
    if (ctx.combate.travado && c.grupos.some((g) => contem(g, ctx.combate.travado as unknown as { raiz?: THREE.Object3D }))) ctx.combate.travado = null;
    for (const g of c.grupos) {
      ctx.cena.remove(g);
      Npc.descartarDe(g);
    }
    liberarMemoria(c.grupos, ctx.cena);
    ctx.interacoes.criarInteracoes();
    return true;
  }

  /**
   * A cada meio segundo no mundo aberto: carrega o que ficou perto e libera o que ficou longe. Dentro de um
   * interior (a cripta, o navio) nada muda: as coordenadas de lá não são as do mapa.
   */
  revisar() {
    const ctx = this.ctx;
    if (!ctx.regioes.aberto) return;
    const t = ctx.terrenoMundo, pos = ctx.peregrino.pos;
    for (const p of IDS) {
      const abertas = PACOTES[p].abertas as readonly IdRegiaoAberta[];
      if (!abertas.length) continue;
      const d = Math.min(...abertas.map((id) => {
        const c = t.carimboDe(id);
        return c ? t.distancia(c, pos.x, pos.z) : Infinity;
      }));
      if (d < CARREGAR) void this.garantir(p).catch((e) => console.error(`a região ${p} não carregou`, e));
      else if (d > LIBERAR) this.descarregar(p);
    }
    // o navio só faz sentido com Creta por perto (é lá que se embarca) ou com ele mesmo
    if (this.carregados.has('navio') && !this.carregados.has('creta')) this.descarregar('navio');
  }
}

function contem(grupo: THREE.Object3D, alvo: { raiz?: THREE.Object3D }) {
  let o: THREE.Object3D | null = alvo.raiz ?? null;
  while (o) {
    if (o === grupo) return true;
    o = o.parent;
  }
  return false;
}

type ComRecursos = THREE.Object3D & { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };

/** As texturas de um material (os campos que são texturas: map, normalMap, os uniforms…). */
function texturasDe(m: THREE.Material, em: Set<THREE.Texture>) {
  for (const v of Object.values(m)) if (v instanceof THREE.Texture) em.add(v);
  const u = (m as THREE.ShaderMaterial).uniforms;
  if (u) for (const k of Object.keys(u)) if (u[k]?.value instanceof THREE.Texture) em.add(u[k].value);
}

function recursos(raizes: THREE.Object3D[]) {
  const geos = new Set<THREE.BufferGeometry>(), mats = new Set<THREE.Material>(), texs = new Set<THREE.Texture>();
  for (const r of raizes)
    r.traverse((o) => {
      const x = o as ComRecursos;
      if (x.geometry) geos.add(x.geometry);
      if (x.material) for (const m of Array.isArray(x.material) ? x.material : [x.material]) {
        mats.add(m);
        texturasDe(m, texs);
      }
    });
  return { geos, mats, texs };
}

/**
 * Devolve ao navegador as geometrias, os materiais e as texturas dos grupos que saíram de cena, menos os que o resto
 * da cena ainda usa (os caches compartilhados: o corpo das sombras, os materiais dos bonecos, as do peregrino).
 */
export function liberarMemoria(grupos: THREE.Object3D[], cena: THREE.Object3D) {
  const sai = recursos(grupos), fica = recursos([cena]);
  for (const g of sai.geos) if (!fica.geos.has(g)) g.dispose();
  for (const m of sai.mats) if (!fica.mats.has(m)) m.dispose();
  for (const t of sai.texs) if (!fica.texs.has(t)) t.dispose();
}
