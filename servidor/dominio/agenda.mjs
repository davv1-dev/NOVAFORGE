import { places } from '../../compartilhado/dados-demo.mjs';
import { exigir, escolha, inteiro } from './contratos.mjs';
import { credito } from './beneficios.mjs';

const ATIVOS = ['scheduled', 'confirmed'];
const MOTIVOS = ['Mudança de turno', 'Conflito de horário', 'Imprevisto pessoal', 'Prefiro não informar'];
const ASSUNTOS = ['Preciso de ajuda com meu retorno', 'Dúvida sobre meu plano de cuidado'];

export function obterJanela(estado) {
  return estado.window || places[estado.slot].window;
}

function registrarMudanca(estado, tipo, operacao) {
  estado.changes.unshift({ id: operacao, kind: tipo, window: places[estado.slot].long + ' · ' + obterJanela(estado) });
  estado.changes.splice(12);
}

function liberarHorario(estado, motivo) {
  if (!ATIVOS.includes(estado.visit)) return;
  const horario = places[estado.slot];
  estado.released.unshift({ when: horario.long + ' · ' + horario.hour, reason: motivo });
  estado.released.splice(20);
}

function retirarCobertura(estado, motivo, operacao) {
  if (estado.coverage !== 'none') registrarMudanca(estado, motivo, operacao);
  estado.coverage = 'none';
  estado.window = '';
}

export function confirmarConsulta(estado) {
  exigir(ATIVOS.includes(estado.visit), 'Este atendimento não pode ser confirmado.', 409);
  estado.visit = 'confirmed';
  return 'Consulta confirmada.';
}

export function remarcarConsulta(estado, { horario }, { operacao }) {
  inteiro(horario, 0, places.length - 1, 'Horário');
  exigir(estado.visit !== 'validated', 'Um atendimento validado não pode ser remarcado.', 409);
  exigir(horario !== estado.slot || estado.visit === 'absent', 'Escolha outro horário.', 409);
  liberarHorario(estado, 'Remarcação solicitada pelo funcionário');
  retirarCobertura(estado, 'change', operacao);
  estado.slot = horario;
  estado.visit = 'confirmed';
  const novoHorario = places[horario].long + ' · ' + places[horario].hour;
  estado.released = estado.released.filter(vaga => vaga.when !== novoHorario);
  return 'Novo horário confirmado.';
}

export function avisarFalta(estado, { motivo }, { operacao }) {
  escolha(motivo, MOTIVOS, 'Motivo');
  exigir(ATIVOS.includes(estado.visit), 'Este atendimento não pode ser cancelado.', 409);
  liberarHorario(estado, motivo);
  retirarCobertura(estado, 'cancel', operacao);
  estado.visit = 'absent';
  return 'Falta avisada à equipe da APS.';
}

export function ajustarJanela(estado, { janela }) {
  exigir(ATIVOS.includes(estado.visit) && estado.coverage === 'none', 'A janela não pode ser alterada.', 409);
  const opcoes = [places[estado.slot].window];
  if (estado.slot === 0) opcoes.push('14h00–15h00');
  if (estado.slot === 2) opcoes.push('14h50–16h00');
  estado.window = escolha(janela, opcoes, 'Janela');
}

export function solicitarCobertura(estado, _comando, { operacao }) {
  exigir(ATIVOS.includes(estado.visit) && estado.coverage === 'none', 'Este horário já tem uma solicitação ou não está ativo.', 409);
  estado.coverage = 'pending';
  registrarMudanca(estado, 'request', operacao);
  return 'Solicitação enviada à liderança.';
}

export function cancelarCobertura(estado, _comando, { operacao }) {
  retirarCobertura(estado, 'cancel', operacao);
  return 'Solicitação de cobertura cancelada.';
}

export function confirmarCobertura(estado) {
  exigir(estado.coverage === 'pending' && ATIVOS.includes(estado.visit), 'Não existe solicitação pendente.', 409);
  estado.coverage = 'approved';
  return 'Cobertura confirmada.';
}

export function pedirApoio(estado, { assunto }) {
  escolha(assunto, ASSUNTOS, 'Assunto');
  exigir(estado.support === 'none', 'Já existe um pedido de apoio.', 409);
  estado.topic = assunto;
  estado.support = 'waiting';
  return 'Pedido enviado à enfermagem.';
}

export function assumirApoio(estado) {
  exigir(estado.support === 'waiting', 'Não existe pedido aguardando acolhimento.', 409);
  estado.support = 'active';
  return 'Acolhimento assumido.';
}

export function validarAtendimento(estado) {
  if (estado.visit === 'validated') return 'Este atendimento já foi validado.';
  exigir(ATIVOS.includes(estado.visit), 'Este atendimento não está ativo.', 409);
  estado.visit = 'validated';
  credito(estado, 'Atendimento validado pela APS', 20);
  return 'Atendimento validado. Mais 20 pontos para Marcos.';
}
