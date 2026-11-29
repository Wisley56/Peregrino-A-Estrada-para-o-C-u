import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { identidadePadrao, visualDe } from './Identidade';
import { F, alturaQuadril } from './Medidas';
import { montarPeregrino } from './Montagem';
import { ALTURA_CENTRO, aplicarCorpo, aplicarMembros, criarJuntas, poseDePasso, vestirJuntas } from './Rig';

describe('Rig', () => {
  it('o passo leva as pernas e os braços em oposição, e a perna da frente dobra o joelho', () => {
    const p = poseDePasso(Math.PI / 2, 1, 0, false, false);
    expect(p.pE).toBeCloseTo(0.8);
    expect(p.pD).toBeCloseTo(-0.8);
    expect(p.jE).toBeCloseTo(0.7);
    expect(p.jD).toBe(0);
    expect(Math.sign(p.bE)).toBe(-Math.sign(p.pE));
    // a cabeça compensa o giro do quadril
    expect(p.cabecaRy).toBeCloseTo(-p.corpoRy * 0.7);
  });

  it('parado e sem idle, as pernas ficam retas; com idle, o corpo respira e troca o peso', () => {
    const sem = poseDePasso(1.3, 0, 2, false, false);
    expect([sem.pE, sem.pD, sem.jE, sem.jD, sem.corpoY]).toEqual([0, -0, 0, 0, 0]);
    const com = poseDePasso(1.3, 0, 2, false, true);
    expect(com.corpoY).not.toBe(0);
    expect(com.pE + com.pD).toBeGreaterThan(0);
    // o idoso anda curvado e de cabeça erguida
    const idoso = poseDePasso(0, 0, 0, true, false);
    expect(idoso.corpoRx).toBeGreaterThan(0);
    expect(idoso.cabecaRx).toBeLessThan(0);
  });

  it('as juntas seguem as medidas e cada malha vai na sua junta', () => {
    const r = montarPeregrino(visualDe(identidadePadrao('f')));
    const j = criarJuntas();
    const fica = new THREE.Group();
    j.bracoD.add(fica);
    vestirJuntas(j, r, new Set([fica]));
    expect(j.pernaE.position.y).toBeCloseTo(alturaQuadril(r.m) * F);
    // o lado esquerdo do boneco fica em −x
    expect(j.pernaE.position.x).toBeLessThan(0);
    expect(j.bracoE.position.x).toBeLessThan(0);
    expect(j.cabeca.position.y).toBeCloseTo((alturaQuadril(r.m) + r.m.tronco.h) * F);
    expect(j.tronco.children).toContain(r.malhas.tronco);
    expect(j.joelhoE.children).toContain(r.malhas.canelaE);
    expect(j.pernaE.children).toContain(j.joelhoE);
    expect(j.bracoD.children).toContain(fica);
    expect(j.bracoD.children).toContain(r.malhas.bracoD);
  });

  it('aplicar a pose leva as juntas até ela', () => {
    const j = criarJuntas();
    const p = poseDePasso(Math.PI / 2, 1, 0, false, false);
    for (let i = 0; i < 60; i++) {
      aplicarMembros(j, p, 1 / 30);
      aplicarCorpo(j, p, 1 / 30);
    }
    expect(j.pernaE.rotation.x).toBeCloseTo(p.pE);
    expect(j.bracoD.rotation.z).toBeCloseTo(p.bDz);
    expect(j.centro.rotation.x).toBeCloseTo(p.corpoRx);
    expect(j.corpo.position.y).toBeCloseTo(-ALTURA_CENTRO + p.corpoY);
  });
});
