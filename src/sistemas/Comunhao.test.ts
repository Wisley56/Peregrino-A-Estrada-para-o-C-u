import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Peregrino } from '../entidades/Peregrino';
import type { DefNpc } from '../entidades/Npc';
import { CapelaRegional, ESTILO_VALE, construirCapela, type EstiloCapela } from '../mundo/Capela';
import { identidadePadrao, visualDe } from '../personagem/Identidade';
import type { Contexto } from '../jogo/Contexto';
import { BATIDAS, FASES, SistemaComunhao, luzDaComunhao, proximaFase, type FaseComunhao } from './Comunhao';

/** As variações de planta que mudam a colisão: a capela comum, a do deserto (cúpulas) e o Bonfim (embutida). */
const PLANTAS: [string, EstiloCapela][] = [
  ['vale', ESTILO_VALE],
  ['cúpulas', { ...ESTILO_VALE, cobertura: 'cupulas' }],
  ['Bonfim', { ...ESTILO_VALE, embutida: true, interiorBonfim: true }],
];

const PADRE: DefNpc = {
  id: 'padre_teste', falante: 'padre', no: 'x',
  visual: { genero: 'm', idade: 'adulto', pele: 0xd8a888, penteado: 'curto', corCabelo: 0x2a2018, traje: 'habito', cor: 0x3a2a1a },
};

/** Distância de `p` ao segmento a–b, no plano do chão. */
function distSeg(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) {
  const abx = b.x - a.x, abz = b.z - a.z;
  const l2 = abx * abx + abz * abz;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.z - a.z) * abz) / l2)) : 0;
  return Math.hypot(p.x - (a.x + abx * t), p.z - (a.z + abz * t));
}

describe('Comunhão: a sequência', () => {
  it('vai da grade ao levantar, e a encurtada pula a vinda do padre', () => {
    const seq = (curta: boolean) => {
      const l: FaseComunhao[] = ['aGrade'];
      while (l[l.length - 1] !== 'fim') l.push(proximaFase(l[l.length - 1], curta));
      return l;
    };
    expect(seq(false)).toEqual([...FASES]);
    expect(seq(true)).toEqual(['aGrade', 'ajoelhar', 'mostrar', 'dar', 'gracas', 'levantar', 'fim']);
  });

  it('a luz nasce, pulsa duas vezes, chega ao auge e se apaga', () => {
    expect(luzDaComunhao(0).k).toBe(0);
    expect(luzDaComunhao(1).k).toBe(0);
    // os batimentos são mais fortes que o repouso entre eles
    const entre = luzDaComunhao((BATIDAS[0] + BATIDAS[1]) / 2).k;
    for (const b of BATIDAS) expect(luzDaComunhao(b).k).toBeGreaterThan(entre + 0.2);
    // o auge é a expansão: halo grande e força cheia
    const auge = luzDaComunhao(0.7);
    expect(auge.k).toBeCloseTo(1, 2);
    expect(auge.raio).toBeGreaterThan(1);
    // e se recolhe pequeno antes de apagar
    expect(luzDaComunhao(0.97).raio).toBeLessThan(0.2);
    for (let u = 0; u <= 1; u += 0.01) {
      const l = luzDaComunhao(u);
      expect(l.k).toBeGreaterThanOrEqual(0);
      expect(l.k).toBeLessThanOrEqual(1.0001);
    }
  });
});

describe('Comunhão: o caminho do padre', () => {
  it.each(PLANTAS)('na capela %s, o padre nunca passa perto do peregrino ajoelhado nem atravessa a mobília', (_n, estilo) => {
    // o teto pintado do Bonfim desenha num canvas: aqui basta um que aceite tudo (a planta é o que importa)
    const pincel = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => pincel }) });
    const c = construirCapela(estilo), p = c.pontos;
    vi.unstubAllGlobals();
    const joelho = p.joelhoComunhao;
    // ida: do confessionário ao sacrário; a vinda com o cibório; a volta é o mesmo caminho ao contrário
    const ida = [p.padre, ...p.caminhoPadre, p.genuflexao];
    const k = p.caminhoPadre.length;
    const traz = [p.genuflexao, p.caminhoPadre[k - 1], p.caminhoPadre[k - 2], p.padreComunhao];
    for (const caminho of [ida, traz])
      for (let i = 1; i < caminho.length; i++) {
        const [a, b] = [caminho[i - 1], caminho[i]];
        expect(distSeg(joelho, a, b), `${a.toArray()} → ${b.toArray()}`).toBeGreaterThanOrEqual(0.9);
        // a mobília: nenhuma caixa de colisão no meio do caminho (só a do confessionário, de onde ele sai)
        for (let s = 0; s <= 40; s++) {
          const q = a.clone().lerp(b, s / 40);
          for (const cx of c.caixas) {
            if (p.padre.x > cx.x0 && p.padre.x < cx.x1 && p.padre.z > cx.z0 && p.padre.z < cx.z1) continue;
            const dentro = q.x > cx.x0 - 0.12 && q.x < cx.x1 + 0.12 && q.z > cx.z0 - 0.12 && q.z < cx.z1 + 0.12;
            expect(dentro, `(${q.x.toFixed(2)}, ${q.z.toFixed(2)}) na caixa ${JSON.stringify(cx)}`).toBe(false);
          }
        }
      }
    // o peregrino na frente da grade, fora da abertura; o padre atrás dela, de frente para ele
    expect(Math.abs(joelho.x)).toBeGreaterThan(0.9);
    expect(joelho.z).toBeGreaterThan(-2.95);
    expect(p.padreComunhao.z).toBeLessThan(-3.25);
    expect(p.padreComunhao.x).toBeCloseTo(joelho.x, 5);
  });
});

/** Um contexto mínimo: a capela, o peregrino, o estado e o que a cena chama (o "Amém" responde na hora). */
function contexto() {
  const cap = new CapelaRegional(ESTILO_VALE, 10, -20, 2, PADRE);
  const per = new Peregrino(visualDe(identidadePadrao()));
  per.brilhoPeito = () => undefined; // o halo usa um canvas (sem DOM nos testes)
  const salvos: number[] = [];
  const estado = {
    confessado: true, comungou: false, flags: new Set<string>(),
    restaurar() {}, salvar() { salvos.push(1); },
  };
  const ctx = {
    peregrino: per, estado, area: { capela: cap, altura: (x: number, z: number) => cap.chaoEm(x, z) },
    dialogos: { apelidos: {}, tocar: (_no: string, fim?: () => void) => fim?.() },
    som: { campainha() {}, comunhao() {}, batida() {}, graca() {} },
    efeitos: { ouro: 0 }, hud: { anunciar() {} },
    primeiraVez(f: string) {
      if (estado.flags.has(f)) return false;
      estado.flags.add(f);
      return true;
    },
  };
  const sis = new SistemaComunhao(ctx as unknown as Contexto);
  return { cap, per, estado, salvos, sis };
}

/** Roda a cena como o jogo: a cena, o peregrino andando para onde ela quer, e o padre. */
function rodar(c: ReturnType<typeof contexto>, segundos: number, aCada?: () => void) {
  const fis = { altura: (x: number, z: number) => c.cap.chaoEm(x, z), colidir() {} };
  const dt = 1 / 30;
  for (let t = 0; t < segundos; t += dt) {
    c.sis.atualizar(dt);
    c.per.atualizar(dt, fis, c.sis.desejo(), 2.4, false, null);
    c.cap.atualizar(dt, c.per.pos);
    aCada?.();
  }
}

describe('Comunhão: a cena', () => {
  it('o peregrino comunga uma vez só, o padre não passa por ele e volta ao confessionário', () => {
    const c = contexto();
    const a = c.cap.altar;
    c.per.teleportar(a.x, c.cap.chaoEm(a.x, a.z + 0.6), a.z + 0.6);
    c.sis.iniciar(c.cap);
    let menor = Infinity;
    const fases = new Set<string>();
    rodar(c, 45, () => {
      fases.add(c.sis.fase);
      // o padre só se move depois que o peregrino se ajoelhou: daí em diante, a folga
      if (c.per.acao === 'comungando') menor = Math.min(menor, Math.hypot(c.cap.padre.pos.x - c.per.pos.x, c.cap.padre.pos.z - c.per.pos.z));
    });
    for (const f of FASES) expect(fases, f).toContain(f);
    expect(c.estado.comungou).toBe(true);
    expect(c.salvos).toHaveLength(1);
    expect(c.estado.flags.has('capela_comunhao')).toBe(true);
    expect(menor).toBeGreaterThanOrEqual(0.88);
    expect(c.sis.ativa).toBe(false);
    expect(c.per.acao).toBe('livre');
    expect(c.cap.padre.pos.distanceTo(c.cap.lugarPadre)).toBeLessThan(0.01);
    expect(c.cap.padre.fixo).toBe(false);
  });

  it('a graça vale só depois de receber a hóstia; cancelar antes não dá nada e devolve o padre', () => {
    const c = contexto();
    c.sis.iniciar(c.cap);
    rodar(c, 8);
    expect(c.estado.comungou).toBe(false);
    c.sis.cancelar();
    expect(c.sis.ativa).toBe(false);
    expect(c.per.acao).toBe('livre');
    expect(c.cap.padre.pos.distanceTo(c.cap.lugarPadre)).toBeLessThan(0.01);
    expect(c.salvos).toHaveLength(0);
  });

  it('da segunda vez, segurar F leva direto ao rito', () => {
    const c = contexto();
    c.estado.flags.add('capela_comunhao');
    c.sis.iniciar(c.cap);
    rodar(c, 0.5);
    c.sis.segurarF(true, 0.7);
    expect(c.sis.fase).toBe('mostrar');
    expect(c.per.acao).toBe('comungando');
    expect(c.cap.padre.pos.distanceTo(c.cap.padreComunhao)).toBeLessThan(0.01);
    rodar(c, 12);
    expect(c.estado.comungou).toBe(true);
    expect(c.sis.ativa).toBe(false);
  });

  it('a primeira vez não se encurta', () => {
    const c = contexto();
    c.sis.iniciar(c.cap);
    c.sis.segurarF(true, 2);
    expect(c.sis.fase).toBe('aGrade');
  });
});
