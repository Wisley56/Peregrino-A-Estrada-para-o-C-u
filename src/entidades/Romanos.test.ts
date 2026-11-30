import { describe, expect, it } from 'vitest';
import { doJogador, peca } from '../personagem/catalogo';
import { montarNpc } from '../personagem/Npcs';
import { ehSanto } from './Npc';
import { JULIO, identidadeRomana, soldado } from './Romanos';

describe('Romanos', () => {
  it('o centurião e o soldado montam no rig novo, com o equipamento de cada posto', () => {
    const c = identidadeRomana('centuriao', 1), s = identidadeRomana('soldado', 2);
    expect(c.pecas.cabeca?.id).toBe('galea_crista');
    expect(c.pecas.maoD?.id).toBe('vara_videira');
    expect(c.pecas.costas?.id).toBe('capa_militar');
    expect(s.pecas.maoD?.id).toBe('pilo');
    expect(s.pecas.maoE?.id).toBe('escudo');
    for (const id of [c, s]) {
      for (const p of Object.values(id.pecas)) expect(p!.cores).toHaveLength(peca(p!.id)!.cores.length);
      const h = montarNpc(id);
      expect(h.juntas).toBeDefined();
      expect(h.maoOcupada).toBe('d');
    }
  });

  it('a roupa e o elmo entram na criação; o pilo, a vara e o escudo, não', () => {
    for (const id of ['tunica_curta', 'lorica_hamata', 'lorica_centuriao', 'capa_militar', 'caligas', 'galea', 'galea_crista']) expect(doJogador(peca(id)!), id).toBe(true);
    for (const id of ['pilo', 'vara_videira', 'escudo']) expect(doJogador(peca(id)!), id).toBe(false);
  });

  it('Júlio e os soldados não são santos (não somem com a região dormindo)', () => {
    expect(ehSanto(JULIO)).toBe(false);
    expect(ehSanto(soldado(1))).toBe(false);
  });
});
