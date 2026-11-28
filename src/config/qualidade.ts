import type { ConfigGraficos, Densidade, Distancia } from '../core/Preferencias';

/**
 * O que a tela de Gráficos muda no mundo aberto, além do render. Como os `AJUSTES`, é lido na hora de usar
 * (Chunks, Recheio, Fauna, Ambiente), então mudar uma opção vale no quadro seguinte.
 *
 * - `alcance`: multiplica os raios dos níveis do chão do ermo, o alcance das árvores e do miúdo, a distância em que
 *   os bichos aparecem e o limite da névoa (para a borda do chão nunca aparecer).
 * - `densidade`: a fração do miúdo (capim, flores, pedrinhas) que nasce. As árvores e as pedras grandes não mudam:
 *   elas têm colisão, e o mundo tem de ser o mesmo em qualquer máquina.
 */
export const QUALIDADE = { alcance: 1, densidade: 1 };

export const ALCANCE: Record<Distancia, number> = { curta: 0.6, media: 0.8, longa: 1 };
export const DENSIDADE: Record<Densidade, number> = { baixa: 0.35, media: 0.7, alta: 1 };

/** Passa a configuração para `QUALIDADE`; diz se algo mudou (o ermo precisa se refazer). */
export function aplicarQualidade(g: Pick<ConfigGraficos, 'distancia' | 'densidade'>): boolean {
  const alcance = ALCANCE[g.distancia], densidade = DENSIDADE[g.densidade];
  if (alcance === QUALIDADE.alcance && densidade === QUALIDADE.densidade) return false;
  QUALIDADE.alcance = alcance;
  QUALIDADE.densidade = densidade;
  return true;
}
