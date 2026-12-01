import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const raiz = fileURLToPath(new URL('../', import.meta.url));
for (const pasta of ['compartilhado', 'servidor', 'scripts', 'src', 'testes']) {
  for (const arquivo of await readdir(resolve(raiz, pasta), { recursive: true })) {
    if (!/\.(mjs|js)$/.test(arquivo)) continue;
    const resultado = spawnSync(process.execPath, ['--check', resolve(raiz, pasta, arquivo)], { stdio: 'inherit' });
    if (resultado.status !== 0) process.exit(resultado.status ?? 1);
  }
}
console.log('Sintaxe dos módulos JavaScript verificada.');
