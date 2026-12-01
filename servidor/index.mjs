import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarManipulador } from './http.mjs';
import { abrirSessoes } from './sessoes.mjs';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const diretorio = resolve(process.env.SESI_DADOS || resolve(raiz, 'dados'));
const publico = resolve(raiz, 'dist', 'angular', 'browser');
const porta = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
mkdirSync(diretorio, { recursive: true });
const sessoes = abrirSessoes(resolve(diretorio, 'demonstracao.sqlite'));
const servidor = createServer(criarManipulador({ sessoes, publico }));
servidor.requestTimeout = 15000;
servidor.on('error', erro => {
  console.error(JSON.stringify({ evento: 'falha_servidor', codigo: erro.code }));
  sessoes.fechar();
  process.exitCode = 1;
});
servidor.listen(porta, host, () => {
  console.log(JSON.stringify({ evento: 'servidor_pronto', url: 'http://' + host + ':' + servidor.address().port }));
});
