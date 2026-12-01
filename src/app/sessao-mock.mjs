import { HttpErrorResponse } from '@angular/common/http';
import { criarDemonstracao } from '../../servidor/dados-iniciais.mjs';
import { diaCivil, ErroAplicacao } from '../../servidor/dominio/contratos.mjs';
import { executar, lerVisao } from '../../servidor/operacoes.mjs';

export function criarFonteSessao() {
  let estado = criarDemonstracao();
  let perfil = 'worker';
  const resposta = (mensagem = '', agora = new Date()) => ({
    perfil, visao: structuredClone(lerVisao(estado, perfil, agora)), mensagem,
  });

  return {
    async carregar() {
      return resposta();
    },
    async mudarPerfil(novoPerfil) {
      perfil = novoPerfil;
      return resposta();
    },
    async operar(nome, id, perfilDaOperacao, comando) {
      const agora = new Date();
      const atualizado = structuredClone(estado);
      let mensagem;
      try {
        if (perfilDaOperacao !== perfil) throw new ErroAplicacao(409, 'O perfil ativo mudou. Selecione o perfil novamente.');
        mensagem = executar(atualizado, perfil, nome, comando, { dia: diaCivil(agora), operacao: id });
      } catch (erro) {
        if (!(erro instanceof ErroAplicacao)) throw erro;
        throw new HttpErrorResponse({ status: erro.status, error: { erro: erro.message } });
      }
      estado = atualizado;
      return resposta(mensagem, agora);
    },
  };
}
