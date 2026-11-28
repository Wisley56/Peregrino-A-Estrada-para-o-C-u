import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/** O arquivo do mundo leve (o chão assado das regiões e os marcos, ver src/mundo/aberto/MundoLeve.ts). */
const ARQUIVO = 'src/mundo/aberto/mundo-leve.bin';

type Forno = { assarAgora(): string; conferir(arquivo: string): string[] };

/**
 * Com `ASSAR=1` (`npm run assar`) grava o arquivo; sem, confere que ele está em dia com as regiões. A página aberta é
 * o próprio módulo do forno (servido pelo Vite como texto): assim o jogo não começa, só as regiões são construídas.
 */
test('o mundo leve está em dia com as regiões', async ({ page }) => {
  test.setTimeout(5 * 60_000);
  await page.goto('/src/dev/Assar.ts');
  if (process.env.ASSAR) {
    const b64 = await page.evaluate(async () => ((await import('/src/dev/Assar.ts')) as Forno).assarAgora());
    writeFileSync(ARQUIVO, Buffer.from(b64, 'base64'));
    return;
  }
  const arquivo = readFileSync(ARQUIVO).toString('base64');
  const dif = await page.evaluate(async (a) => ((await import('/src/dev/Assar.ts')) as Forno).conferir(a), arquivo);
  expect(dif, `o mundo leve está desatualizado (rode npm run assar):\n${dif.join('\n')}`).toEqual([]);
});
