import { describe, expect, it } from 'vitest';
import { ESCALA_MIN, ResolucaoDinamica } from './ResolucaoDinamica';

/** Roda `seg` segundos de quadros; `custo(escala)` diz quanto cada quadro leva com a escala atual. */
function rodar(r: ResolucaoDinamica, seg: number, custo: (escala: number) => number, alvo = 60) {
  const escalas: number[] = [];
  for (let t = 0; t < seg; ) {
    const dt = custo(r.escala);
    t += dt;
    const nova = r.medir(dt, alvo);
    if (nova !== null) escalas.push(nova);
  }
  return escalas;
}

/** Uma placa que leva `ms` milissegundos na resolução cheia, proporcional aos pixels, numa tela de 60 Hz. */
const placa = (ms: number) => (escala: number) => Math.max(1 / 60, (ms / 1000) * escala * escala);

describe('ResolucaoDinamica', () => {
  it('não mexe quando o jogo está no alvo', () => {
    const r = new ResolucaoDinamica();
    expect(rodar(r, 30, placa(12))).toEqual([]);
    expect(r.escala).toBe(1);
  });

  it('baixa até caber no alvo e não passa do mínimo', () => {
    const r = new ResolucaoDinamica();
    rodar(r, 20, placa(25));
    // 25 ms × escala² ≤ 16,7 × 1,15 → escala ≲ 0,88
    expect(r.escala).toBeLessThan(0.9);
    expect(r.escala).toBeGreaterThan(0.7);
    const fraca = new ResolucaoDinamica();
    rodar(fraca, 30, placa(80));
    expect(fraca.escala).toBe(ESCALA_MIN);
  });

  it('volta à resolução cheia quando a carga passa', () => {
    const r = new ResolucaoDinamica();
    rodar(r, 20, placa(25));
    expect(r.escala).toBeLessThan(1);
    rodar(r, 60, placa(10));
    expect(r.escala).toBe(1);
  });

  it('não oscila: uma tentativa que não cabe faz esperar mais pela próxima', () => {
    const r = new ResolucaoDinamica();
    rodar(r, 20, placa(25));
    const mudancas = rodar(r, 120, placa(25));
    // sem a espera crescente seriam ~30 mudanças em dois minutos (uma subida e uma descida a cada 4 s)
    expect(mudancas.length).toBeLessThan(12);
  });

  it('ignora quadros longos (carregamento, aba escondida)', () => {
    const r = new ResolucaoDinamica();
    for (let i = 0; i < 50; i++) expect(r.medir(0.5, 60)).toBeNull();
    expect(r.escala).toBe(1);
  });
});
