import { defineConfig } from 'vite';
import { ink } from './tools/vite-plugin-ink';

export default defineConfig({
  base: './',
  plugins: [ink()],
  server: { port: 5180 },
  build: {
    target: 'es2022',
    // o three.js sozinho passa dos 600 KB: o aviso fica para o pedaço do jogo
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        // pedaços à parte para o que muda pouco (o three.js e o motor do Ink com o roteiro): uma versão nova do jogo
        // não obriga a baixar de novo o que não mudou. Cada região já vem no seu pedaço (import() em regioes/Carga.ts).
        manualChunks(id) {
          if (/node_modules[\\/]three[\\/]/.test(id)) return 'three';
          if (/node_modules[\\/]inkjs[\\/]/.test(id) || id.endsWith('.ink')) return 'ink';
        },
      },
    },
  },
  // a obra do mundo aberto (src/mundo/aberto/obra.worker.ts) é um worker de módulo
  worker: { format: 'es' },
});
