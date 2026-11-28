import { expect, test } from '@playwright/test';

/** Um passeio pelas regiões, de volta ao começo: o que foi carregado no caminho tem de ser liberado. */
const PASSEIO = ['deserto', 'bahiabaixa', 'malta', 'vale'];

type Memoria = { geometrias: number; texturas: number; regioes: string[] };
type Janela = {
  jogo: {
    estado: { tempo: number };
    area: { id: string };
    ctx: {
      transitando: boolean;
      renderer: { info: { memory: { geometries: number; textures: number }; render: { frame: number } } };
      carga: { lista: string[] };
      ermoDoMundo?: { chunks?: { pendentes?: number } };
    };
  };
  dev: { g: { preparar(a: string): Promise<void>; areas(): { id: string; pontos: { pos: unknown; rumo: number }[] }[]; irPara(a: string, p: unknown, r: number): Promise<void> } };
};

const IGNORAR = [/GPU stall due to ReadPixels/i, /swiftshader/i, /Automatic fallback to software WebGL/i];

/**
 * A memória da placa de vídeo (geometrias e texturas que o three.js mantém) fica estável num passeio repetido pelas
 * regiões: cada uma carrega ao chegar e é liberada ao se afastar (src/regioes/Carga.ts).
 *
 * A primeira volta serve de aquecimento: a contagem do three.js sobe à medida que o que é desenhado pela primeira vez
 * vai para a placa (os ladrilhos do ermo, os modelos compartilhados), e isso depende do caminho da câmera. A segunda
 * volta, igual, não pode deixar a contagem subir além de uma folga pequena: se uma região vazasse, cada volta somaria
 * as geometrias dela.
 */
test('a memória fica estável num passeio repetido pelas regiões', async ({ page }) => {
  test.setTimeout(15 * 60_000);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(`exceção: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !IGNORAR.some((r) => r.test(m.text()))) erros.push(`console: ${m.text()}`);
  });

  await page.goto('/?teste=vale');
  await page.waitForFunction(() => ((window as unknown as Partial<Janela>).jogo?.estado?.tempo ?? 0) > 0.5, undefined, { timeout: 90_000 });

  /** Espera o chão do ermo terminar de montar e alguns quadros (o que foi liberado some da contagem só depois de desenhar), e mede. */
  const medir = async (): Promise<Memoria> => {
    await page
      .waitForFunction(() => ((window as unknown as Janela).jogo.ctx.ermoDoMundo?.chunks?.pendentes ?? 0) === 0, undefined, { timeout: 60_000 })
      .catch(() => undefined);
    const quadro = await page.evaluate(() => (window as unknown as Janela).jogo.ctx.renderer.info.render.frame);
    await page.waitForFunction((q) => (window as unknown as Janela).jogo.ctx.renderer.info.render.frame > q + 20, quadro, { timeout: 120_000 });
    await page.waitForTimeout(3000);
    return page.evaluate(() => {
      const c = (window as unknown as Janela).jogo.ctx;
      return { geometrias: c.renderer.info.memory.geometries, texturas: c.renderer.info.memory.textures, regioes: [...c.carga.lista] };
    });
  };

  const caminho: string[] = [];
  const passear = async (volta: number) => {
    for (const area of PASSEIO) {
      await page.evaluate(async (id) => {
        const g = (window as unknown as Janela).dev.g;
        await g.preparar(id);
        const p = g.areas().find((a) => a.id === id)!.pontos[0];
        await g.irPara(id, p.pos, p.rumo);
      }, area);
      await page.waitForFunction((id) => {
        const j = (window as unknown as Janela).jogo;
        return j.area.id === id && !j.ctx.transitando;
      }, area, { timeout: 120_000 });
      const m = await medir();
      caminho.push(`${volta}ª volta, ${area}: ${m.geometrias} geometrias, ${m.texturas} texturas, carregadas ${m.regioes.join(' ')}`);
    }
  };

  await passear(1);
  const antes = await medir();
  await passear(2);
  const depois = await medir();
  const relato = [
    ...caminho,
    `fim da 1ª volta: ${antes.geometrias} geometrias, ${antes.texturas} texturas (${antes.regioes.join(' ')})`,
    `fim da 2ª volta: ${depois.geometrias} geometrias, ${depois.texturas} texturas (${depois.regioes.join(' ')})`,
  ].join('\n');
  console.log(relato);

  expect(erros, erros.join('\n')).toEqual([]);
  // de volta ao Vale, só ele fica carregado (as outras regiões estão a mais de 500 m)
  expect(depois.regioes, relato).toEqual(['vale']);
  // e a segunda volta não acumula (uma folga para o chão do ermo, que muda um pouco com o caminho da câmera)
  expect(depois.geometrias, relato).toBeLessThanOrEqual(Math.ceil(antes.geometrias * 1.1) + 10);
  expect(depois.texturas, relato).toBeLessThanOrEqual(antes.texturas + 3);
});
