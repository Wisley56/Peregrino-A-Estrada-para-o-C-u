import { expect, test } from '@playwright/test';

/** Erros do console que não são do jogo (o navegador sem GPU reclamando de desempenho, por exemplo). */
const IGNORAR = [/GPU stall due to ReadPixels/i, /swiftshader/i, /Automatic fallback to software WebGL/i];

type Janela = { jogo: { estado: { tempo: number; identidade: { versao: number; nome: string; pecas: Record<string, unknown> } | null } } };

/**
 * A criação do personagem, de ponta a ponta: abre pela tela inicial (no servidor de desenvolvimento é uma sessão de
 * teste, nada é salvo), passa por todas as abas, aplica um visual pronto, sorteia, desfaz, confirma e confere que o
 * jogo começou com a identidade nova.
 */
test('a criação percorre as abas e começa o jogo com a identidade escolhida', async ({ page }) => {
  test.setTimeout(5 * 60_000);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(`exceção: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !IGNORAR.some((r) => r.test(m.text()))) erros.push(`console: ${m.text()}`);
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Começar a peregrinação' }).first().click({ timeout: 90_000 });
  const criacao = page.locator('#criacao');
  await expect(criacao).toBeVisible({ timeout: 60_000 });

  for (const aba of ['corpo', 'rosto', 'marcas', 'cabelo', 'roupas', 'acessorios']) {
    await criacao.locator(`[data-aba="${aba}"]`).click();
    await expect(criacao.locator(`[data-aba="${aba}"]`)).toHaveClass(/ativa/);
    await expect(criacao.locator('.conteudo')).not.toBeEmpty();
  }

  await criacao.locator('[data-aba="corpo"]').click();
  await criacao.getByRole('button', { name: 'Padre', exact: true }).click();
  await criacao.locator('[data-acao="sortear-tudo"]').click();
  await criacao.locator('[data-acao="desfazer"]').click();

  await criacao.locator('#criacao-nome').fill('Fumaça');
  await criacao.locator('.confirmar').click();
  await expect(criacao).toHaveCount(0);

  await page.waitForFunction(() => ((window as unknown as Janela).jogo.estado.tempo ?? 0) > 0.5, undefined, { timeout: 90_000 });
  const id = await page.evaluate(() => (window as unknown as Janela).jogo.estado.identidade);
  expect(id?.versao).toBe(2);
  expect(id?.nome).toBe('Fumaça');
  // o desfazer voltou do sorteio para o visual do padre
  expect((id?.pecas.tronco as { id: string } | undefined)?.id).toBe('batina');
  expect(erros).toEqual([]);
});
