import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Gesticulador } from '../entidades/Gestos';
import { PECAS, doJogador, pecasDoJogador, type DefPeca } from './catalogo';
import { copiar, identidadePadrao, normalizar } from './Identidade';
import { F, alturaQuadril, medidas } from './Medidas';
import { montarNpc, pontaDaMao, tamanhoDoCache } from './Npcs';
import { poseDePasso } from './Rig';
import type { Encaixe } from './tipos';

const alturaTotal = (id = identidadePadrao()) => {
  const m = medidas(id);
  return (alturaQuadril(m) + m.tronco.h + m.cabeca.h) * F;
};

describe('NPCs', () => {
  it('monta um NPC com o rig novo, os olhos na altura da cabeça e o lado direito em +x', () => {
    const h = montarNpc(identidadePadrao('f'));
    expect(h.juntas).toBeDefined();
    expect(h.corpo).toBe(h.juntas!.tronco);
    expect(h.bracoD!.position.x).toBeGreaterThan(0);
    expect(h.alturaOlhos).toBeGreaterThan(1.3);
    expect(h.alturaOlhos).toBeLessThan(alturaTotal(identidadePadrao('f')));
    expect(h.maoOcupada).toBeUndefined();
  });

  it('a criança é bem mais baixa, com a cabeça do mesmo tamanho', () => {
    const c = copiar(identidadePadrao());
    c.idade = 'crianca';
    const adulto = alturaTotal(), crianca = alturaTotal(c);
    expect(crianca / adulto).toBeGreaterThan(0.6);
    expect(crianca / adulto).toBeLessThan(0.8);
    expect(medidas(c).cabeca).toEqual(medidas(identidadePadrao()).cabeca);
    expect(montarNpc(c).alturaOlhos).toBeLessThan(montarNpc(identidadePadrao()).alturaOlhos);
    // a mão fica no fim do braço
    expect(-pontaDaMao(medidas(c)).y).toBeLessThan(medidas(c).braco.comp * F);
  });

  it('identidades iguais dividem a geometria (e o retrato não pode apagá-la)', () => {
    const antes = tamanhoDoCache();
    const a = montarNpc(identidadePadrao('m')), b = montarNpc(identidadePadrao('m'));
    expect(tamanhoDoCache() - antes).toBeLessThanOrEqual(1);
    const ga = (a.juntas!.tronco.children[0] as THREE.Mesh).geometry;
    const gb = (b.juntas!.tronco.children[0] as THREE.Mesh).geometry;
    expect(ga).toBe(gb);
    expect(a.juntas!.tronco.children[0].userData.compartilhada).toBe(true);
    // malhas diferentes: cada NPC pode girar, esconder e tirar a sombra das suas
    expect(a.juntas!.tronco.children[0]).not.toBe(b.juntas!.tronco.children[0]);
  });

  it('o gesto se soma à pose do passo, abrindo o braço para o lado dele', () => {
    const h = montarNpc(identidadePadrao());
    const g = new Gesticulador(h);
    g.tocar('acolher');
    const base = poseDePasso(0, 0, 0, false, false);
    const pose = poseDePasso(0, 0, 0, false, false);
    for (let i = 0; i < 20; i++) {
      Object.assign(pose, poseDePasso(0, 0, 0, false, false));
      g.atualizar(1 / 30, pose);
    }
    // o braço direito (+x) abre com z positivo; o esquerdo (−x), com z negativo
    expect(pose.bDz).toBeGreaterThan(base.bDz);
    expect(pose.bEz).toBeLessThan(base.bEz);
  });

  it('o peregrino não veste item só de NPC nem segura nada na mão direita', () => {
    const fake = (encaixe: Encaixe, soNpc?: boolean): DefPeca => ({
      id: 'x', nome: 'x', categoria: 'x', epoca: 'atemporal', encaixe, cores: [], soNpc, pintar: () => undefined,
    });
    expect(doJogador(fake('cabeca', true))).toBe(false);
    expect(doJogador(fake('maoD'))).toBe(false);
    expect(doJogador(fake('maoE'))).toBe(false);
    for (const e of ['cabeca', 'maoD', 'maoE'] as Encaixe[]) for (const p of pecasDoJogador(e)) expect(doJogador(p)).toBe(true);
    // um save mexido à mão com um item só de NPC: o normalizar tira
    const proibido = PECAS.find((p) => !doJogador(p));
    if (proibido) {
      const id = copiar(identidadePadrao());
      id.pecas[proibido.encaixe] = { id: proibido.id, cores: proibido.cores.map((c) => c.padrao) };
      expect(normalizar(id).pecas[proibido.encaixe]).toBeUndefined();
    }
  });
});
