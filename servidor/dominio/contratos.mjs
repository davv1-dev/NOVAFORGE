export class ErroAplicacao extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

export function exigir(condicao, mensagem, status = 400) {
  if (!condicao) throw new ErroAplicacao(status, mensagem);
}

export function texto(valor, limite, campo) {
  exigir(typeof valor === 'string' && valor.trim().length > 0 && valor.trim().length <= limite, campo + ' inválido.');
  return valor.trim();
}

export function inteiro(valor, minimo, maximo, campo) {
  exigir(Number.isSafeInteger(valor) && valor >= minimo && valor <= maximo, campo + ' inválido.');
  return valor;
}

export function escolha(valor, opcoes, campo) {
  exigir(opcoes.includes(valor), campo + ' inválido.');
  return valor;
}

export const fusoDoPrograma = 'America/Bahia';
const formatoDia = new Intl.DateTimeFormat('pt-BR', { timeZone: fusoDoPrograma });
export const diaCivil = (agora = new Date()) => formatoDia.format(agora);
