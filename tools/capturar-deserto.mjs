/* global window -- as funções passadas ao `page.evaluate` rodam no navegador */
/**
 * Captura a foto do Deserto das Vozes para o README (`docs/imagens/deserto.jpg`): o peregrino diante da caverna de
 * Santo Antão.
 *
 *   node tools/capturar-deserto.mjs [giro]
 *
 * `giro` (radianos, padrão 0: atrás do peregrino, olhando para o santo) vira a câmera em volta dele. Como em `capturar-criacao.mjs`: sobe o servidor de
 * desenvolvimento numa porta própria e abre o Edge com janela visível (GPU de verdade) num perfil temporário, apagado
 * no fim; os saves e as preferências do seu navegador nunca são tocados. A sessão é de teste (`?teste=deserto`, nada
 * é salvo) e o selo DEV fica escondido na foto.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const PORTA = 5196;
const URL = `http://localhost:${PORTA}/`;
const SAIDA = 'docs/imagens/deserto.jpg';
const GIRO = Number(process.argv[2] ?? 0);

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
  await page.goto(`${URL}?teste=deserto`);
  await page.waitForFunction(() => (window.jogo?.estado?.tempo ?? 0) > 0.5, undefined, { timeout: 120_000 });
  // o deserto restaurado (a cor de volta e o dom da Ciência)
  const chegou = () => page.waitForFunction(() => window.jogo.area.id === 'deserto' && !window.jogo.ctx.transitando, undefined, { timeout: 120_000 });
  await page.evaluate(() => window.dev.etapa('deserto'));
  await chegou();
  // de frente para Santo Antão, a uns passos dele e um pouco de lado (os dois aparecem)
  await page.evaluate(async () => {
    const antao = window.jogo.ctx.deserto.antao;
    const rumo = antao.raiz.rotation.y + 0.35;
    const pos = antao.pos.clone();
    pos.x += Math.sin(rumo) * 3.4;
    pos.z += Math.cos(rumo) * 3.4;
    await window.dev.g.irPara('deserto', pos, rumo + Math.PI);
  });
  await page.waitForTimeout(500);
  await chegou();
  await page.evaluate((giro) => (window.jogo.ctx.camera.guinada += giro), GIRO);
  await page.addStyleTag({ content: '#dev-selo, #dev-painel, #dev-overlay { display: none !important; }' });
  await page.mouse.move(1900, 1070);
  // o chão do ermo termina de montar e a câmera assenta
  await page.waitForFunction(() => (window.jogo.ctx.ermoDoMundo?.chunks?.pendentes ?? 0) === 0, undefined, { timeout: 60_000 }).catch(() => undefined);
  await page.waitForTimeout(5000);
  await page.screenshot({ path: SAIDA, type: 'jpeg', quality: 88 });
  console.log(`salvo em ${SAIDA}`);
} finally {
  await contexto?.close();
  servidor.kill();
  if (process.platform === 'win32' && servidor.pid) spawn('taskkill', ['/pid', String(servidor.pid), '/t', '/f'], { stdio: 'ignore' });
  rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}
