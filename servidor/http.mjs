import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { diaCivil, ErroAplicacao, escolha, exigir } from './dominio/contratos.mjs';
import { executar, lerVisao, PERFIS } from './operacoes.mjs';
import { caminhoDaInterface } from '../compartilhado/areas.mjs';

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png',
};
const LIMITE_JSON = 16000;
const COOKIE = 'sesi_demo';

function obterSessao(req) {
  return req.headers.cookie?.match(/(?:^|;\s*)sesi_demo=([a-f0-9]{64})(?:;|$)/)?.[1];
}

function json(res, status, conteudo) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(conteudo));
}

function mesmaOrigem(req) {
  exigir(req.headers['sec-fetch-site'] !== 'cross-site', 'Origem não permitida.', 403);
  if (!req.headers.origin) return;
  const protocolo = req.socket?.encrypted ? 'https' : 'http';
  exigir(req.headers.origin === protocolo + '://' + req.headers.host, 'Origem não permitida.', 403);
}

async function lerJson(req) {
  exigir(req.headers['content-type']?.split(';')[0].trim() === 'application/json', 'Envie JSON.', 415);
  const pedacos = [];
  let bytes = 0;
  for await (const parte of req) {
    const buffer = Buffer.from(parte);
    bytes += buffer.length;
    if (bytes <= LIMITE_JSON) pedacos.push(buffer);
  }
  exigir(bytes <= LIMITE_JSON, 'Requisição acima do limite.', 413);
  let corpo;
  try {
    corpo = JSON.parse(Buffer.concat(pedacos).toString('utf8'));
  } catch {
    throw new ErroAplicacao(400, 'JSON inválido.');
  }
  exigir(corpo && typeof corpo === 'object' && !Array.isArray(corpo), 'Objeto JSON inválido.');
  return corpo;
}

function respostaDaSessao(sessao, agora) {
  return { perfil: sessao.perfil, visao: lerVisao(sessao.estado, sessao.perfil, agora), mensagem: sessao.mensagem || '' };
}

async function servirArquivo(req, res, caminho, publico) {
  exigir(req.method === 'GET' || req.method === 'HEAD', 'Método não permitido.', 405);
  exigir(publico, 'Arquivo não encontrado.', 404);
  const nome = caminho === '/' || caminhoDaInterface(caminho) ? 'index.html' : decodeURIComponent(caminho.slice(1));
  const arquivo = resolve(publico, nome);
  const tipo = TIPOS[extname(arquivo)];
  exigir(arquivo.startsWith(publico + sep) && tipo, 'Arquivo não encontrado.', 404);
  let conteudo;
  try { conteudo = await readFile(arquivo); }
  catch (erro) {
    if (['ENOENT', 'EISDIR'].includes(erro.code)) throw new ErroAplicacao(404, 'Arquivo não encontrado.');
    throw erro;
  }
  res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': conteudo.length,
    'Cache-Control': tipo.startsWith('image/') ? 'public, max-age=3600' : 'no-cache' });
  res.end(req.method === 'HEAD' ? undefined : conteudo);
}

export function criarManipulador({ sessoes, publico, relogio = () => new Date() }) {
  return async (req, res) => {
    const protocolo = randomUUID();
    res.setHeader('X-Request-Id', protocolo);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
    try {
      const caminho = new URL(req.url, 'http://sesi.local').pathname;
      const agora = relogio();
      if (caminho === '/api/saude' && req.method === 'GET') {
        return json(res, 200, { disponibilidade: 'ok', versao: '1.0.0' });
      }
      if (!caminho.startsWith('/api/')) return await servirArquivo(req, res, caminho, publico);
      const id = obterSessao(req);
      if (caminho === '/api/sessao' && req.method === 'GET') {
        let sessao = sessoes.ler(id);
        if (!sessao) {
          sessao = sessoes.criar();
          const seguro = req.socket?.encrypted ? '; Secure' : '';
          res.setHeader('Set-Cookie', COOKIE + '=' + sessao.id + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800' + seguro);
        }
        return json(res, 200, respostaDaSessao(sessao, agora));
      }
      const match = caminho.match(/^\/api\/operacoes\/([a-z-]+)$/);
      exigir(caminho === '/api/perfil' || match, 'Recurso não encontrado.', 404);
      exigir(req.method === 'POST', 'Método não permitido.', 405);
      mesmaOrigem(req);
      exigir(id, 'Abra a demonstração novamente para iniciar uma sessão.', 401);
      const corpo = await lerJson(req);
      escolha(corpo.perfil, PERFIS, 'Perfil');
      if (caminho === '/api/perfil') {
        const sessao = sessoes.mudarPerfil(id, corpo.perfil);
        exigir(sessao, 'Sua sessão expirou. Atualize a página.', 401);
        return json(res, 200, respostaDaSessao(sessao, agora));
      }
      exigir(typeof corpo.id === 'string' && /^[a-f0-9]{32}$/.test(corpo.id), 'Identificador da operação inválido.');
      const comando = corpo.comando;
      exigir(comando && typeof comando === 'object' && !Array.isArray(comando), 'Comando inválido.');
      const nome = match[1];
      const sessao = sessoes.executar(id, { ...corpo, nome },
        estado => executar(estado, corpo.perfil, nome, comando, { dia: diaCivil(agora), operacao: corpo.id }));
      return json(res, 200, respostaDaSessao(sessao, agora));
    } catch (erro) {
      if (erro instanceof ErroAplicacao) return json(res, erro.status, { erro: erro.message, protocolo });
      if (erro instanceof URIError) return json(res, 400, { erro: 'Endereço inválido.', protocolo });
      console.error(JSON.stringify({ evento: 'erro_http', protocolo, tipo: erro.name, codigo: erro.code || null }));
      return json(res, 500, { erro: 'Ocorreu um erro ao carregar a demonstração.', protocolo });
    }
  };
}
