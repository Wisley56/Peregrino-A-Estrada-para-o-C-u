import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cabelo, doJogador, peca } from '../personagem/catalogo';
import { montarNpc } from '../personagem/Npcs';
import { ARISTARCO, LUCAS, PAULO } from './Companheiros';
import { PAULO_MALTA } from './GenteDeMalta';
import { Npc, ehSanto } from './Npc';

describe('Companheiros de Paulo', () => {
  it('Paulo, Lucas e Aristarco montam no rig novo, com a auréola, e são santos', () => {
    for (const d of [PAULO, LUCAS, ARISTARCO, PAULO_MALTA]) {
      expect(ehSanto(d)).toBe(true);
      const id = d.visual as Extract<typeof d.visual, { versao: 2 }>;
      expect(cabelo(id.cabelo.id), d.id).toBeDefined();
      for (const p of Object.values(id.pecas)) expect(peca(p!.id), p!.id).toBeDefined();
      expect(id.pecas.aureola?.id).toBe('aureola');
      expect(montarNpc(id).juntas).toBeDefined();
    }
  });

  it('Paulo leva a espada e o livro (em Malta, a mão direita livre), descalço e com o grilhão', () => {
    const p = PAULO.visual as Extract<typeof PAULO.visual, { versao: 2 }>;
    expect(p.pecas.maoD?.id).toBe('espada');
    expect(p.pecas.maoE?.id).toBe('livro');
    expect(p.pecas.pes?.id).toBe('descalco');
    expect(p.pecas.pulsoE?.id).toBe('grilhao');
    expect(p.cabelo.id).toBe('calvo_frente');
    expect((PAULO_MALTA.visual as typeof p).pecas.maoD).toBeUndefined();
  });

  it('a túnica, o himácio e o grilhão entram na criação; a espada, a pena e o rolo, não', () => {
    for (const id of ['tunica_clavo', 'himacio', 'grilhao']) expect(doJogador(peca(id)!), id).toBe(true);
    for (const id of ['espada', 'pena', 'rolo']) expect(doJogador(peca(id)!), id).toBe(false);
  });

  it('a pose da cena (impor as mãos) vai por cima do passo', () => {
    const npc = new Npc(PAULO_MALTA, new THREE.Vector3(), 0);
    npc.ajustePose = (pose) => void (pose.bD = pose.bE = -1);
    for (let i = 0; i < 30; i++) npc.atualizar(1 / 30, new THREE.Vector3(1, 0, 1));
    expect(npc.humano.bracoD!.rotation.x).toBeCloseTo(-1, 1);
    expect(npc.humano.bracoE!.rotation.x).toBeCloseTo(-1, 1);
  });
});
