/**
 * Captura a foto da criação do personagem para o README (`docs/imagens/criacao.jpg`).
 *
 *   node tools/capturar-criacao.mjs [visual] [aba]
 *
 * Sobe o servidor de desenvolvimento numa porta própria e abre o Edge com janela visível (GPU de verdade) num perfil
 * temporário, apagado no fim: os saves e as preferências do seu navegador nunca são tocados. Nesse perfil os gráficos
 * ficam em Ultra, sem resolução dinâmica. No servidor de desenvolvimento a criação é uma sessão de teste (nada é salvo);
 * o selo DEV do canto fica escondido na foto.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const PORTA = 5195;
const URL = `http://localhost:${PORTA}/`;
const SAIDA = 'docs/imagens/criacao.jpg';
const VISUAL = process.argv[2] ?? 'Peregrino clássico';
const ABA = process.argv[3] ?? 'roupas';

const servidor = spawn(`npx vite --port ${PORTA} --strictPort`, { shell: true, stdio: 'ignore' });
const perfil = mkdtempSync(join(tmpdir(), 'peregrino-captura-'));

async function esperarServidor() {
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(URL)).ok) return;
    } catch {
      /* ainda subindo */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('o servidor de desenvolvimento não subiu');
}

let contexto;
try {
  await esperarServidor();
  contexto = await chromium.launchPersistentContext(perfil, {
    channel: 'msedge',
    headless: false,
    viewport: null,
    args: ['--window-size=1920,1080', '--window-position=0,0', '--ignore-gpu-blocklist'],
  });
  const page = contexto.pages()[0] ?? (await contexto.newPage());
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addInitScript(() => {
    if (localStorage.getItem('peregrino-preferencias')) return;
    localStorage.setItem('peregrino-preferencias', JSON.stringify({ graficos: { predefinicao: 'ultra', resolucao: 1.5, sombras: 'detalhadas', serrilhado: 'msaa', brilho: true, oclusao: true, cinema: true, distancia: 'longa', densidade: 'alta', dinamica: 'desligada' } }));
  });
  await page.goto(URL);
  await page.getByRole('button', { name: 'Começar a peregrinação' }).first().click({ timeout: 120_000 });
  const criacao = page.locator('#criacao');
  await criacao.waitFor({ timeout: 60_000 });
  await criacao.locator('[data-aba="corpo"]').click();
  await criacao.getByRole('button', { name: VISUAL, exact: true }).click();
  await criacao.locator(`[data-aba="${ABA}"]`).click();
  // a câmera desliza até o enquadre da aba e as miniaturas são desenhadas aos poucos
  await page.addStyleTag({ content: '#dev-selo, #dev-painel, #dev-overlay { display: none !important; }' });
  await page.mouse.move(1900, 1070);
  await page.waitForTimeout(4000);
  await page.screenshot({ path: SAIDA, type: 'jpeg', quality: 88 });
  console.log(`salvo em ${SAIDA}`);
} finally {
  await contexto?.close();
  servidor.kill();
  if (process.platform === 'win32' && servidor.pid) spawn('taskkill', ['/pid', String(servidor.pid), '/t', '/f'], { stdio: 'ignore' });
  rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}
