import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { criarManipulador } from '../servidor/http.mjs';
import { abrirSessoes } from '../servidor/sessoes.mjs';

const telas = {
  funcionario: ['trilha','roteiro','agenda','remarcar','falta','cobertura','validados','apoio','whatsapp',
    'saude','habito','descanso','medidas','biblioteca','licao','cartoes','quiz','resultado',
    'conquistas','selos','carteira','catalogo','premio','meus-resgates','primeiro','figurinha','perfil','avisos','celular'],
  aps: ['aps-fila','aps-pedido','aps-agenda','aps-vagas','aps-qr','aps-planos','aps-editor'],
  lideranca: ['l-cal','l-pedido','l-avisos','l-pitaco'],
  'empresa-rh': ['rh-indicadores','rh-janelas','rh-premios','rh-editar','rh-folgas','rh-resgates','rh-pedido'],
};

const aguardar = ms => new Promise(concluir => setTimeout(concluir, ms));
async function repetir(condicao, mensagem) {
  for (let tentativa = 0; tentativa < 100; tentativa++) {
    const resultado = await condicao();
    if (resultado) return resultado;
    await aguardar(65);
  }
  throw new Error(mensagem);
}

async function conectar(perfil) {
  const porta = await repetir(async () => {
    try { return (await readFile(join(perfil, 'DevToolsActivePort'), 'utf8')).trim().split(/\r?\n/)[0]; }
    catch (erro) { if (erro.code !== 'ENOENT') throw erro; return null; }
  }, 'O Chrome não iniciou a sessão de teste.');
  const lista = await (await fetch('http://127.0.0.1:' + porta + '/json/list')).json();
  const aba = lista.find(alvo => alvo.type === 'page');
  const socket = new WebSocket(aba.webSocketDebuggerUrl);
  await new Promise((ok, falhar) => { socket.onopen = ok; socket.onerror = falhar; });
  const pendentes = new Map();
  const excecoes = [];
  let sequencia = 0;
  socket.onmessage = evento => {
    const mensagem = JSON.parse(evento.data);
    if (mensagem.method === 'Runtime.exceptionThrown') {
      const detalhe = mensagem.params.exceptionDetails;
      excecoes.push(detalhe.exception?.description || detalhe.text);
    }
    const pendencia = pendentes.get(mensagem.id);
    if (!pendencia) return;
    pendentes.delete(mensagem.id);
    if (mensagem.error) pendencia.falhar(new Error(mensagem.error.message));
    else pendencia.ok(mensagem.result);
  };
  const enviar = (method, params = {}) => new Promise((ok, falhar) => {
    const id = ++sequencia;
    pendentes.set(id, { ok, falhar });
    socket.send(JSON.stringify({ id, method, params }));
  });
  async function avaliar(expression) {
    const resposta = await enviar('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (resposta.exceptionDetails) throw new Error(resposta.exceptionDetails.exception?.description || resposta.exceptionDetails.text);
    return resposta.result.value;
  }
  return { socket, enviar, avaliar, excecoes };
}

async function validar(navegador, base) {
  const { enviar, avaliar, excecoes } = navegador;
  const clicar = seletor => avaliar('document.querySelector(' + JSON.stringify(seletor) + ').click()');
  const esperar = (expressao, mensagem) => repetir(async () => {
    try { return await avaliar(expressao); }
    catch (erro) {
      if (/context|navigat/i.test(erro.message)) return undefined;
      throw erro;
    }
  }, mensagem);
  const tela = async id => {
    try {
      await esperar('document.querySelector(".g-content")?.dataset.tela === ' + JSON.stringify(id) +
        ' && !document.querySelector(".g-stage").hasAttribute("aria-busy")', 'Tela indisponível: ' + id);
    } catch (erro) {
      throw new Error(erro.message + ' · ' + await avaliar('location.hash + " · " + document.body.innerText.slice(0, 400)'));
    }
  };
  async function ir(area, id) {
    const hash = '#/' + area + '/' + id;
    await avaliar('void(location.hash = ' + JSON.stringify(hash) + ')');
    await tela(id);
  }
  const texto = seletor => avaliar('document.querySelector(' + JSON.stringify(seletor) + ')?.textContent.trim()');
  const campo = nome => texto('[data-bind="' + nome + '"]');
  const trocarPerfil = perfil => avaliar(`(() => {
    const seletor = document.querySelector('.g-profile-field select');
    seletor.value = ${JSON.stringify(perfil)};
    seletor.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await enviar('Page.enable');
  await enviar('Runtime.enable');
  await enviar('Emulation.setDeviceMetricsOverride', { width: 1024, height: 900, deviceScaleFactor: 1, mobile: false });
  await enviar('Page.navigate', { url: base + '/' });
  await tela('trilha');
  assert.match(await avaliar('document.querySelector("app-raiz").getAttribute("ng-version")'), /^20\./);
  await esperar('document.querySelector(".g-brand img").naturalWidth > 0 && document.querySelector("[data-mascot]").naturalWidth > 0', 'Logo ou Pitaco ausente.');
  await clicar('.g-mobile-nav [data-go=saude]');
  await tela('saude');
  await clicar('.g-health-menu [data-go=descanso]');
  await tela('descanso');
  await esperar('!!document.querySelector("[role=dialog]")', 'O check-in não abriu.');
  await clicar('[data-action=chooseRest][data-value=calm]');
  await clicar('[data-action=saveRest]');
  await esperar('!document.querySelector("[role=dialog]")', 'O check-in não foi salvo.');
  assert.equal(await campo('restTodayTitle'), 'Hoje: Mais ou menos');
  await clicar('.g-mobile-nav [data-go=conquistas]');
  await tela('conquistas');
  await clicar('.g-health-menu [data-go=carteira]');
  await tela('carteira');
  assert.equal(await campo('balance'), '120');
  await clicar('.g-bell');
  await tela('avisos');
  await clicar('.g-content [data-go=celular]');
  await tela('celular');
  await clicar('[data-action=cardPush]');
  await tela('cartoes');
  await clicar('[data-action=flip]');
  await esperar('!document.querySelector("#g-daily-answer").hidden', 'A resposta do flashcard não apareceu.');
  await ir('funcionario', 'agenda');
  await clicar('.g-content [data-go=remarcar]');
  await tela('remarcar');
  await clicar('[data-form=reschedule] button');
  await tela('agenda');
  await ir('funcionario', 'cobertura');
  await clicar('[data-action=requestCoverage]');
  await esperar('document.querySelector("[data-bind=coverageStatus]").textContent.includes("Aguardando")', 'Cobertura não solicitada.');
  await trocarPerfil('lead');
  await tela('l-cal');
  assert.match(await texto('.g-content .g-table'), /10h30–11h00/);
  await ir('lideranca', 'l-pedido');
  await clicar('[data-action=approveCoverage]');
  await esperar('document.querySelector("[data-bind=coverageStatus]").textContent.includes("confirmada")', 'Cobertura não aprovada.');
  await trocarPerfil('worker');
  await tela('cobertura');
  assert.equal(await campo('coverageStatus'), 'Liberação confirmada');
  await trocarPerfil('aps');
  await tela('aps-fila');
  await ir('aps', 'aps-editor');
  await clicar('[data-action=addStep]');
  await avaliar(`(() => {
    const ultima = Array.from(document.querySelectorAll('fieldset')).at(-1);
    for (const [campo, valor] of [['name', 'Etapa de teste'], ['deadline', '30 nov']]) {
      const input = ultima.querySelector('[formcontrolname="' + campo + '"]');
      input.value = valor;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  })()`);
  await clicar('[data-form=modular] button[type=submit]');
  await tela('aps-planos');
  await ir('funcionario', 'roteiro');
  assert.match(await texto('.g-steps'), /Etapa de teste/);
  await trocarPerfil('rh');
  await tela('rh-indicadores');
  assert.match(await texto('.g-metrics'), /120/);
  await avaliar('void(location.hash = "#/lideranca/inexistente")');
  await tela('l-cal');
  await ir('funcionario', 'carteira');
  await enviar('Page.reload');
  await tela('carteira');
  assert.equal(await campo('balance'), modoLocal ? '125' : '115');

  const defeitos = [];
  for (const width of [320, 768, 1024]) {
    await enviar('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width === 320 });
    for (const [area, lista] of Object.entries(telas)) {
      for (const id of lista) {
        await enviar('Page.navigate', { url: base + '/' + area + '/' + id + '?validacao=' + width });
        await tela(id);
        const retangular = await avaliar(`(() => {
          const app = document.querySelector('.g-app');
          return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1 &&
            app.scrollWidth <= app.clientWidth + 1 && !!document.querySelector('.g-content h2')?.textContent.trim();
        })()`);
        if (!retangular) defeitos.push({ width, area, id });
      }
    }
  }
  assert.equal((await fetch(base + '/assets/ausente.png')).status, 404);
  assert.equal((await fetch(base + '/api/ausente')).status, 404);
  assert.deepEqual(defeitos, []);
  assert.deepEqual(excecoes, []);
}

const modoLocal = process.argv.includes('--local');
const sessoes = modoLocal ? abrirSessoes(':memory:') : undefined;
const atender = criarManipulador({ sessoes, publico: resolve('dist', 'angular', 'browser') });
const servidor = createServer((req, res) => {
  if (!modoLocal && req.url.startsWith('/api/')) {
    res.writeHead(404).end();
    return;
  }
  void atender(req, res);
});
await new Promise(ok => servidor.listen(0, '127.0.0.1', ok));
const base = 'http://127.0.0.1:' + servidor.address().port;
const perfil = await mkdtemp(join(tmpdir(), 'sesi-chrome-'));
const binario = process.env.CHROME_BIN || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const chrome = spawn(binario, [
  '--headless', '--disable-gpu', '--disable-background-networking', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', '--user-data-dir=' + perfil, 'about:blank',
], { windowsHide: true, stdio: 'ignore' });
let navegador;
let erroChrome;
chrome.on('error', erro => { erroChrome = erro; });
try {
  navegador = await conectar(perfil);
  await validar(navegador, base);
  console.log('Angular no Chrome: 47 telas, quatro perfis, três larguras e fluxos de descanso, flashcard, cobertura e roteiro.');
} catch (erro) {
  throw erroChrome ?? erro;
} finally {
  navegador?.socket.close();
  chrome.kill();
  servidor.closeAllConnections();
  await new Promise(ok => servidor.close(ok));
  sessoes?.fechar();
}
