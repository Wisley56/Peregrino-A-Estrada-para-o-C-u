// npm run assar: refaz src/mundo/aberto/mundo-leve.bin (o chão assado das regiões e os marcos) a partir das regiões.
// Roda o teste do mundo leve com ASSAR=1, que constrói as regiões no navegador e grava o arquivo.
import { spawnSync } from 'node:child_process';

const r = spawnSync('npx', ['playwright', 'test', 'testes/fumaca/mundo-leve.spec.ts'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, ASSAR: '1' },
});
process.exit(r.status ?? 1);
