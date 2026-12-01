import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { resolve } from 'node:path';
import { mkdtempSync, rmSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { abrirSessoes } from '../servidor/sessoes.mjs';
import { criarManipulador } from '../servidor/http.mjs';

function demonstracao(t) {
  const sessoes = abrirSessoes(':memory:');
  t.after(() => sessoes.fechar());
  let agora = new Date('2026-11-16T02:59:59Z');
  const atender = criarManipulador({ sessoes, publico: resolve('dist', 'angular', 'browser'), relogio: () => agora });
  let cookie = '';
  let perfil = 'worker';
  let sequencia = 0;

  async function requisitar(url, { corpo, headers = {}, method = corpo === undefined ? 'GET' : 'POST' } = {}) {
    const req = Object.assign(Readable.from(corpo === undefined ? [] : [JSON.stringify(corpo)]), {
      url, method, socket: {}, headers: { cookie, host: '127.0.0.1:3000',
        'content-type': 'application/json', ...headers },
    });
    const resposta = { headers: {} };
    await atender(req, {
      setHeader: (nome, valor) => { resposta.headers[nome] = valor; },
      writeHead: (status, adicionais) => { resposta.status = status; Object.assign(resposta.headers, adicionais); },
      end: conteudo => {
        resposta.corpo = resposta.headers['Content-Type']?.startsWith('application/json')
          ? JSON.parse(conteudo) : conteudo;
      },
    });
    if (resposta.headers['Set-Cookie']) cookie = resposta.headers['Set-Cookie'].split(';')[0];
    return resposta;
  }

  async function trocar(novoPerfil) {
    const resposta = await requisitar('/api/perfil', { corpo: { perfil: novoPerfil } });
    assert.equal(resposta.status, 200);
    perfil = novoPerfil;
    return resposta.corpo.visao;
  }

  function operar(nome, comando = {}, id = (++sequencia).toString(16).padStart(32, '0')) {
    return requisitar('/api/operacoes/' + nome, { corpo: { id, perfil, comando } });
  }
  return { requisitar, trocar, operar, avancarDia: () => { agora = new Date('2026-11-16T03:00:00Z'); } };
}

test('descanso e flashcard creditam cinco pontos uma vez por dia, no fuso da Bahia', async t => {
  const acao = demonstracao(t);
  const inicio = await acao.requisitar('/api/sessao');
  assert.match(inicio.headers['Set-Cookie'], /HttpOnly; SameSite=Strict/);
  assert.equal(inicio.corpo.visao.balance, 115);
  const descanso = await acao.operar('registrar-descanso', { disposicao: 'happy' });
  assert.equal(descanso.corpo.visao.balance, 120);
  const edicao = await acao.operar('registrar-descanso', { disposicao: 'tired' });
  assert.equal(edicao.corpo.visao.restEntries['15/11/2026'].mood, 'tired');
  assert.equal(edicao.corpo.visao.balance, 120);
  assert.equal((await acao.operar('revisar-flashcard')).corpo.visao.balance, 125);
  assert.equal((await acao.operar('revisar-flashcard')).corpo.visao.balance, 125);
  acao.avancarDia();
  assert.equal((await acao.operar('registrar-descanso', { disposicao: 'calm' })).corpo.visao.balance, 130);
  assert.equal((await acao.operar('revisar-flashcard')).corpo.visao.balance, 135);
});

test('a cobertura acompanha a sessão entre perfis e expõe à Liderança só a janela operacional', async t => {
  const acao = demonstracao(t);
  await acao.requisitar('/api/sessao');
  assert.equal((await acao.operar('confirmar-cobertura')).status, 403);
  await acao.operar('remarcar-consulta', { horario: 1 });
  await acao.operar('solicitar-cobertura');
  const visaoLeader = await acao.trocar('lead');
  assert.equal(visaoLeader.agendaLideranca.janela, '10h30–11h00');
  assert.equal(visaoLeader.coverage, 'pending');
  for (const campo of ['slot', 'restEntries', 'ledger', 'plan', 'topic']) assert.equal(campo in visaoLeader, false);
  await acao.operar('confirmar-cobertura');
  assert.equal((await acao.trocar('worker')).coverage, 'approved');
  await acao.trocar('aps');
  assert.equal((await acao.operar('validar-atendimento')).status, 200);
  await acao.operar('validar-atendimento');
  assert.equal((await acao.trocar('worker')).balance, 135);
});

test('resgate repetido com a mesma operação é idempotente; recusa devolve pontos e vaga', async t => {
  const acao = demonstracao(t);
  await acao.requisitar('/api/sessao');
  const id = 'a'.repeat(32);
  const compra = await acao.operar('solicitar-resgate', { premioId: 1 }, id);
  assert.equal(compra.corpo.visao.balance, 25);
  const repeticao = await acao.operar('solicitar-resgate', { premioId: 1 }, id);
  assert.equal(repeticao.corpo.visao.balance, 25);
  assert.equal(repeticao.corpo.visao.requests.length, 2);
  assert.equal((await acao.operar('solicitar-resgate', { premioId: 2 }, id)).status, 409);
  assert.equal((await acao.trocar('rh')).quotaOccupied.Produção, 1);
  const recusa = await acao.operar('decidir-resgate', { pedidoId: 2, decisao: 'refused' });
  assert.equal(recusa.corpo.visao.quotaOccupied.Produção, 0);
  assert.equal((await acao.operar('decidir-resgate', { pedidoId: 2, decisao: 'refused' })).status, 409);
  assert.equal((await acao.trocar('worker')).balance, 115);
});

test('servidor valida origem, sessão, formato e faixa dos comandos', async t => {
  const acao = demonstracao(t);
  assert.equal((await acao.operar('registrar-descanso', { disposicao: 'happy' })).status, 401);
  await acao.requisitar('/api/sessao');
  const externo = await acao.requisitar('/api/perfil', { corpo: { perfil: 'aps' },
    headers: { origin: 'https://externo.example' } });
  assert.equal(externo.status, 403);
  assert.ok(externo.headers['X-Request-Id']);
  assert.equal((await acao.operar('registrar-descanso', { disposicao: 'inventada' })).status, 400);
  assert.equal((await acao.operar('remarcar-consulta', { horario: -1 })).status, 400);
  assert.equal((await acao.requisitar('/api/saude')).corpo.disponibilidade, 'ok');
});

test('estado por sessão permanece após reabrir o arquivo SQLite', () => {
  const diretorio = mkdtempSync(resolve(tmpdir(), 'sesi-'));
  const caminho = resolve(diretorio, 'demo.sqlite');
  try {
    const primeiroBanco = abrirSessoes(caminho);
    const { id } = primeiroBanco.criar();
    primeiroBanco.mudarPerfil(id, 'lead');
    primeiroBanco.fechar();
    const segundoBanco = abrirSessoes(caminho);
    assert.equal(segundoBanco.ler(id).perfil, 'lead');
    assert.equal(segundoBanco.ler(id).estado.rewards.length, 5);
    segundoBanco.fechar();
  } finally {
    rmSync(caminho, { force: true });
    rmSync(caminho + '-wal', { force: true });
    rmSync(caminho + '-shm', { force: true });
    rmdirSync(diretorio);
  }
});
