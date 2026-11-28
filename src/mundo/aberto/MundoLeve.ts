import type { Area, IdArea } from '../Area';
import type { CapelaRegional } from '../Capela';
import { assar, type CarimboCru } from './Assado';
import { ORIGENS, PONTOS_DE_VIAGEM } from './Geografia';
import type { Carimbo } from './TerrenoMundo';

/**
 * O mundo leve: o que o jogo precisa saber das regiões ao ar livre sem construí-las. É o chão assado de cada uma (a
 * borda metro a metro e o miolo numa grade de 4 m, ver `Assado.ts`), que a obra usa para a terra de ligação, o
 * minimapa e o mapa-múndi, e os marcos (os lugares dos pontos de viagem e as chegadas), que a viagem e a descoberta
 * dos pontos usam. Fica num arquivo (`mundo-leve.bin`) feito a partir das regiões por `npm run assar`; o teste de
 * fumaça confere que ele está em dia com elas.
 */
export interface MundoLeve {
  carimbos: CarimboCru[];
  /** Posições nomeadas de cada região (`<área>.<marco>`): os marcos dos pontos de viagem, `chegada` e `inicio`. */
  marcos: Record<string, [number, number, number]>;
}

/** As regiões ao ar livre, na ordem dos carimbos (a primeira que tem o ponto manda: a Alta antes da Baixa). */
export const REGIOES_ABERTAS = ['vale', 'deserto', 'cidade', 'bahiaalta', 'bahiabaixa', 'creta', 'naufragio', 'malta'] as const satisfies readonly IdArea[];
export type IdRegiaoAberta = (typeof REGIOES_ABERTAS)[number];

/** A faixa (m) em que o chão de cada região se desfaz no do mundo. */
const FAIXAS: Record<IdRegiaoAberta, number> = { vale: 90, deserto: 90, cidade: 90, bahiaalta: 80, bahiabaixa: 80, creta: 120, naufragio: 100, malta: 120 };

/**
 * Os carimbos das regiões no terreno do mundo. A Cidade Alta fica a leste da beira da escarpa e a Baixa a oeste dela
 * (as duas dividem o mesmo pedaço do mapa).
 */
export function carimbosDasRegioes(area: (id: IdRegiaoAberta) => Area): Carimbo[] {
  const beira = ORIGENS.bahiaalta.x - 44;
  return REGIOES_ABERTAS.map((id) => {
    const a = area(id), f = a.fonteMapa();
    // a Alta vem antes: onde as duas se sobrepõem (da beira para o leste) ela manda; ao norte e ao sul dela, a
    // escarpa continua sendo da Baixa
    const xMin = id === 'bahiaalta' ? beira : -Infinity;
    return {
      id, faixa: FAIXAS[id],
      x0: Math.max(f.x0, xMin), z0: f.z0, x1: f.x0 + f.largura, z1: f.z0 + f.profundidade,
      altura: (x, z) => a.altura(x, z),
      cor: (x, z) => f.cor(x, z),
    };
  });
}

/** A posição que a área expõe com o nome `marco` ("capela": cinco metros diante da porta da capela da região). */
export function marcoDaArea(a: Area, marco: string): [number, number, number] | null {
  if (marco === 'capela') {
    const porta = (a as Area & { capela?: CapelaRegional }).capela?.porta;
    return porta ? [porta.x, porta.y, porta.z + 5] : null;
  }
  const v = (a as unknown as Record<string, { x: number; y: number; z: number } | undefined>)[marco];
  return v ? [v.x, v.y, v.z] : null;
}

/** Assa o mundo leve a partir das regiões construídas. */
export function assarMundo(area: (id: IdRegiaoAberta) => Area): MundoLeve {
  const marcos: MundoLeve['marcos'] = {};
  const guardar = (id: IdRegiaoAberta, marco: string) => {
    const m = marcoDaArea(area(id), marco);
    if (m) marcos[`${id}.${marco}`] = m;
  };
  for (const id of REGIOES_ABERTAS) guardar(id, 'chegada');
  guardar('vale', 'inicio');
  for (const p of PONTOS_DE_VIAGEM) if (p.lugar) guardar(p.area as IdRegiaoAberta, p.lugar.marco);
  return { carimbos: carimbosDasRegioes(area).map(assar), marcos };
}

const MAGICO = 0x564c4d50; // "PMLV"
const VERSAO = 1;

interface Cabecalho {
  versao: number;
  regioes: { id: IdArea; x0: number; z0: number; x1: number; z1: number; faixa: number; borda: number; nx: number; nz: number }[];
  marcos: MundoLeve['marcos'];
}

/**
 * Em bytes: o número mágico, a versão, o tamanho do cabeçalho (JSON), o cabeçalho e, região por região, as alturas e
 * as cores da borda e do miolo (tudo alinhado em 4 bytes).
 */
export function serializar(m: MundoLeve): Uint8Array {
  const cab: Cabecalho = {
    versao: VERSAO,
    regioes: m.carimbos.map((c) => ({ id: c.id, x0: c.x0, z0: c.z0, x1: c.x1, z1: c.z1, faixa: c.faixa, borda: c.borda.alt.length, nx: c.miolo.nx, nz: c.miolo.nz })),
    marcos: m.marcos,
  };
  const json = new TextEncoder().encode(JSON.stringify(cab));
  const tamCab = Math.ceil(json.length / 4) * 4;
  const vetores = m.carimbos.flatMap((c) => [c.borda.alt, c.borda.cor, c.miolo.alt, c.miolo.cor]);
  const total = 12 + tamCab + vetores.reduce((s, v) => s + v.byteLength, 0);
  const bytes = new Uint8Array(total);
  const dv = new DataView(bytes.buffer);
  dv.setUint32(0, MAGICO, true);
  dv.setUint32(4, VERSAO, true);
  dv.setUint32(8, json.length, true);
  bytes.fill(0x20, 12, 12 + tamCab);
  bytes.set(json, 12);
  let k = 12 + tamCab;
  for (const v of vetores) {
    bytes.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), k);
    k += v.byteLength;
  }
  return bytes;
}

export function desserializar(buf: ArrayBuffer): MundoLeve {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== MAGICO) throw new Error('mundo leve: arquivo inválido');
  if (dv.getUint32(4, true) !== VERSAO) throw new Error('mundo leve: versão diferente (rode npm run assar)');
  const tam = dv.getUint32(8, true);
  const cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 12, tam))) as Cabecalho;
  let k = 12 + Math.ceil(tam / 4) * 4;
  // cópias (e não vistas do arquivo inteiro), para cada vetor poder ser transferido à obra sozinho
  const f32 = (n: number) => {
    const v = new Float32Array(buf.slice(k, k + n * 4));
    k += n * 4;
    return v;
  };
  const u32 = (n: number) => {
    const v = new Uint32Array(buf.slice(k, k + n * 4));
    k += n * 4;
    return v;
  };
  const carimbos = cab.regioes.map((r): CarimboCru => {
    const borda = { alt: f32(r.borda), cor: u32(r.borda) };
    const miolo = { alt: f32(r.nx * r.nz), cor: u32(r.nx * r.nz), nx: r.nx, nz: r.nz };
    return { id: r.id, x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1, faixa: r.faixa, borda, miolo };
  });
  return { carimbos, marcos: cab.marcos };
}

/** Baixa e lê o arquivo do mundo leve. */
export async function carregarMundoLeve(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`mundo leve: ${r.status} ao baixar ${url}`);
  return desserializar(await r.arrayBuffer());
}

/**
 * O que difere entre dois mundos leves (vazio: iguais). As alturas aceitam uma folga pequena e as cores umas poucas
 * células trocadas: navegadores diferentes podem arredondar o ruído um tiquinho diferente.
 */
export function diferencas(a: MundoLeve, b: MundoLeve): string[] {
  const d: string[] = [];
  const ids = (m: MundoLeve) => m.carimbos.map((c) => c.id).join(',');
  if (ids(a) !== ids(b)) return [`regiões: ${ids(a)} ≠ ${ids(b)}`];
  a.carimbos.forEach((ca, i) => {
    const cb = b.carimbos[i];
    for (const k of ['x0', 'z0', 'x1', 'z1', 'faixa'] as const) if (ca[k] !== cb[k]) d.push(`${ca.id}.${k}: ${ca[k]} ≠ ${cb[k]}`);
    for (const parte of ['borda', 'miolo'] as const) {
      const pa = ca[parte], pb = cb[parte];
      if (pa.alt.length !== pb.alt.length) {
        d.push(`${ca.id}.${parte}: tamanho ${pa.alt.length} ≠ ${pb.alt.length}`);
        continue;
      }
      let alt = 0, cor = 0;
      for (let j = 0; j < pa.alt.length; j++) {
        if (Math.abs(pa.alt[j] - pb.alt[j]) > 0.01) alt++;
        if (pa.cor[j] !== pb.cor[j]) cor++;
      }
      const folga = Math.max(2, pa.alt.length * 0.002);
      if (alt > folga) d.push(`${ca.id}.${parte}: ${alt} alturas diferentes`);
      if (cor > folga) d.push(`${ca.id}.${parte}: ${cor} cores diferentes`);
    }
  });
  const chaves = new Set([...Object.keys(a.marcos), ...Object.keys(b.marcos)]);
  for (const k of chaves) {
    const ma = a.marcos[k], mb = b.marcos[k];
    if (!ma || !mb) d.push(`marco ${k}: só num dos dois`);
    else if (ma.some((v, j) => Math.abs(v - mb[j]) > 0.01)) d.push(`marco ${k}: ${ma.join(' ')} ≠ ${mb.join(' ')}`);
  }
  return d;
}
