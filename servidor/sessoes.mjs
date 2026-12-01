import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { criarDemonstracao } from './dados-iniciais.mjs';
import { exigir } from './dominio/contratos.mjs';

export function abrirSessoes(arquivo) {
  const banco = new DatabaseSync(arquivo);
  banco.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;');
  if (arquivo !== ':memory:') banco.exec('PRAGMA journal_mode = WAL;');
  const versao = banco.prepare('PRAGMA user_version').get().user_version;
  if (versao === 0) {
    banco.exec(`
      BEGIN;
      CREATE TABLE IF NOT EXISTS sessoes (
        id TEXT PRIMARY KEY NOT NULL,
        perfil TEXT NOT NULL CHECK (perfil IN ('worker','aps','lead','rh')),
        estado TEXT NOT NULL CHECK (json_valid(estado))
      ) STRICT;
      CREATE TABLE IF NOT EXISTS operacoes (
        sessao TEXT NOT NULL REFERENCES sessoes(id),
        id TEXT NOT NULL,
        perfil TEXT NOT NULL,
        nome TEXT NOT NULL,
        comando TEXT NOT NULL,
        mensagem TEXT NOT NULL,
        PRIMARY KEY (sessao,id)
      ) STRICT;
      PRAGMA user_version = 1;
      COMMIT;
    `);
  } else exigir(versao === 1, 'Versão de dados incompatível.', 500);

  const consultar = banco.prepare('SELECT perfil,estado FROM sessoes WHERE id=?');
  const inserir = banco.prepare('INSERT INTO sessoes VALUES (?, ?, ?)');
  const trocar = banco.prepare('UPDATE sessoes SET perfil=? WHERE id=?');
  const salvar = banco.prepare('UPDATE sessoes SET estado=? WHERE id=?');
  const consultaOperacao = banco.prepare('SELECT perfil,nome,comando,mensagem FROM operacoes WHERE sessao=? AND id=?');
  const logOperacao = banco.prepare('INSERT INTO operacoes VALUES (?, ?, ?, ?, ?, ?)');

  function ler(id) {
    if (!id) return null;
    const linha = consultar.get(id);
    return linha ? { id, perfil: linha.perfil, estado: JSON.parse(linha.estado) } : null;
  }

  function transacao(agir) {
    banco.exec('BEGIN IMMEDIATE');
    try {
      const resultado = agir();
      banco.exec('COMMIT');
      return resultado;
    } catch (erro) {
      banco.exec('ROLLBACK');
      throw erro;
    }
  }

  return {
    ler,
    criar() {
      const sessao = { id: randomBytes(32).toString('hex'), perfil: 'worker', estado: criarDemonstracao() };
      inserir.run(sessao.id, sessao.perfil, JSON.stringify(sessao.estado));
      return sessao;
    },
    mudarPerfil(id, perfil) {
      trocar.run(perfil, id);
      return ler(id);
    },
    executar(id, operacao, agir) {
      return transacao(() => {
        const sessao = ler(id);
        exigir(sessao, 'Sua sessão expirou. Atualize a página.', 401);
        exigir(sessao.perfil === operacao.perfil, 'O perfil ativo mudou. Selecione o perfil novamente.', 409);
        const comando = JSON.stringify(operacao.comando);
        const anterior = consultaOperacao.get(id, operacao.id);
        if (anterior) {
          exigir(anterior.perfil === operacao.perfil && anterior.nome === operacao.nome && anterior.comando === comando,
            'Esta operação já foi usada para outro comando.', 409);
          return { ...sessao, mensagem: anterior.mensagem };
        }
        const mensagem = agir(sessao.estado) || '';
        salvar.run(JSON.stringify(sessao.estado), id);
        logOperacao.run(id, operacao.id, operacao.perfil, operacao.nome, comando, mensagem);
        return { ...sessao, mensagem };
      });
    },
    fechar: () => banco.close(),
  };
}
