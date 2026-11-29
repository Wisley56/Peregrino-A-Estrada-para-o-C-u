import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { doJogador, peca } from '../personagem/catalogo';
import { visualDe } from '../personagem/Identidade';
import { medidas } from '../personagem/Medidas';
import { pintarParte } from '../personagem/Montagem';
import type { Identidade } from '../personagem/tipos';
import { AGOSTINHO } from './Agostinho';
import { ANTAO } from './Antao';
import { DULCE, DULCE_COM_MENINO, SUPERIORA } from './Dulce';
import { FRANCISCO } from './Francisco';
import { Npc, ehSanto, fabricaDe } from './Npc';

const id = (v: unknown) => v as Identidade;

describe('Santos de modelo próprio no rig novo', () => {
  it('Antão, Francisco, Agostinho, Dulce e a superiora montam com pernas e tronco, e são santos', () => {
    for (const d of [ANTAO, FRANCISCO, AGOSTINHO, DULCE, DULCE_COM_MENINO, SUPERIORA]) {
      expect(ehSanto(d), d.id).toBe(true);
      const h = fabricaDe(d.visual, d.pose)();
      expect(h.juntas, d.id).toBeDefined();
    }
  });

  it('os atributos de cada um, como na iconografia', () => {
    expect(id(ANTAO.visual).pecas.maoD?.id).toBe('cajado_tau');
    expect(id(ANTAO.visual).pecas.porCima?.id).toBe('manto_eremita');
    expect(id(FRANCISCO.visual).cabelo.id).toBe('tonsura');
    expect(id(FRANCISCO.visual).pecas.pes?.id).toBe('descalco');
    expect(id(AGOSTINHO.visual).pecas.cabeca?.id).toBe('mitra');
    expect(id(AGOSTINHO.visual).pecas.maoE?.id).toBe('baculo');
    // Dulce não tem auréola dentro da região; a superiora usa óculos
    expect(id(DULCE.visual).pecas.aureola).toBeUndefined();
    expect(id(SUPERIORA.visual).pecas.olhos?.id).toBe('oculos_redondos');
  });

  it('as peças sagradas e os atributos ficam fora da criação; os hábitos e os mantos entram', () => {
    for (const p of ['mitra', 'baculo', 'cajado_tau', 'coracao_chamas', 'pomba_d', 'pomba_e', 'crucifixo_mao']) expect(doJogador(peca(p)!), p).toBe(false);
    for (const p of ['habito_cinto', 'habito_dulce', 'pluvial', 'manto_eremita', 'veu_freira', 'cruz_peitoral', 'medalha', 'terco_cinto']) expect(doJogador(peca(p)!), p).toBe(true);
  });

  it('o objeto firme fica na mão parada: Agostinho gesticula com a do coração, Antão com a do livro', () => {
    expect(fabricaDe(AGOSTINHO.visual)().maoOcupada).toBe('e');
    expect(fabricaDe(ANTAO.visual)().maoOcupada).toBe('d');
  });

  it('Francisco tem os estigmas nas mãos e nos pés', () => {
    const v = visualDe(id(FRANCISCO.visual));
    const m = medidas(id(FRANCISCO.visual));
    const vermelho = (c: number) => (c >> 16) - (c & 0xff) > 60 && ((c >> 8) & 0xff) < 60;
    for (const parte of ['bracoE', 'bracoD', 'canelaE', 'canelaD'] as const) {
      let n = 0;
      pintarParte(parte, v, m).cada((_x, _y, _z, c) => void (vermelho(c) && n++));
      expect(n, parte).toBeGreaterThan(0);
    }
  });

  it('os braços erguidos de Francisco não descem com os gestos da conversa', () => {
    const npc = new Npc(FRANCISCO, new THREE.Vector3(), 0);
    npc.falando = true;
    npc.fala(3, 'explicar');
    for (let i = 0; i < 30; i++) npc.atualizar(1 / 30, new THREE.Vector3(1, 0, 1));
    expect(npc.humano.bracoD!.rotation.x).toBeLessThan(-2.5);
    expect(npc.humano.bracoE!.rotation.x).toBeLessThan(-2.5);
  });

  it('a postura já vem no corpo montado (o retrato não mostra os braços caídos)', () => {
    const h = fabricaDe(DULCE_COM_MENINO.visual, DULCE_COM_MENINO.pose)();
    expect(h.bracoD!.rotation.x).toBeLessThan(-0.9);
    // o menino vai junto, no colo
    let malhas = 0;
    h.raiz.traverse((o) => void ((o as THREE.Mesh).isMesh && malhas++));
    expect(malhas).toBeGreaterThan(fabricaDe(DULCE.visual)().raiz.children.length + 8);
  });
});
