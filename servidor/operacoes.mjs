import * as agenda from './dominio/agenda.mjs';
import * as cuidados from './dominio/cuidados.mjs';
import * as beneficios from './dominio/beneficios.mjs';
import { exigir, diaCivil } from './dominio/contratos.mjs';
import { places, sectorNames } from '../compartilhado/dados-demo.mjs';

export const PERFIS = ['worker', 'aps', 'lead', 'rh'];

const porPerfil = {
  worker: {
    'confirmar-consulta': agenda.confirmarConsulta,
    'remarcar-consulta': agenda.remarcarConsulta,
    'avisar-falta': agenda.avisarFalta,
    'solicitar-cobertura': agenda.solicitarCobertura,
    'cancelar-cobertura': agenda.cancelarCobertura,
    'ajustar-janela': agenda.ajustarJanela,
    'pedir-apoio': agenda.pedirApoio,
    'registrar-descanso': cuidados.registrarDescanso,
    'revisar-flashcard': cuidados.revisarFlashcard,
    'registrar-habito': cuidados.registrarHabito,
    'escolher-habito': cuidados.escolherHabito,
    'responder-questionario': cuidados.responderQuestionario,
    'abrir-aviso-celular': cuidados.abrirAvisoCelular,
    'solicitar-resgate': beneficios.solicitarResgate,
  },
  aps: {
    'assumir-apoio': agenda.assumirApoio,
    'validar-atendimento': agenda.validarAtendimento,
    'aprovar-roteiro': cuidados.aprovarRoteiro,
    'aprovar-roteiro-modular': cuidados.aprovarRoteiroModular,
  },
  lead: { 'confirmar-cobertura': agenda.confirmarCobertura },
  rh: {
    'salvar-premio': beneficios.salvarPremio,
    'configurar-folgas': beneficios.configurarFolgas,
    'decidir-resgate': beneficios.decidirResgate,
  },
};

function marcarLido(estado, perfil, { aviso }) {
  const avisos = perfil === 'worker' ? ['visit', 'plan', 'exam', 'coverage-ok', 'visit-change'] :
    ['monthly', ...estado.changes.map(mudanca => mudanca.id)];
  exigir(avisos.includes(aviso), 'Aviso não encontrado.', 404);
  if (!estado.read[perfil].includes(aviso)) estado.read[perfil].unshift(aviso);
  estado.read[perfil].splice(20);
}

export function executar(estado, perfil, nome, comando, contexto) {
  if (nome === 'marcar-aviso' && ['worker', 'lead'].includes(perfil)) {
    return marcarLido(estado, perfil, comando);
  }
  if (nome === 'preferencia' && perfil === 'worker') {
    const { chave, valor } = comando;
    exigir(['shared', 'largeText', 'contrast'].includes(chave) && typeof valor === 'boolean', 'Preferência inválida.');
    estado[chave] = valor;
    return;
  }
  const comandos = porPerfil[perfil];
  exigir(comandos && Object.hasOwn(comandos, nome), 'Este perfil não pode executar a operação.', 403);
  return comandos[nome](estado, comando, contexto);
}

function campos(estado, nomes) {
  return Object.fromEntries(nomes.map(nome => [nome, estado[nome]]));
}

function agendaLideranca(estado) {
  if (!['scheduled', 'confirmed'].includes(estado.visit)) return null;
  const horario = places[estado.slot];
  if (estado.coverage !== 'none') {
    return { dia: horario.long, janela: agenda.obterJanela(estado), situacao: estado.coverage, solicitacao: true };
  }
  return estado.shared ? { dia: horario.long, janela: horario.hour, situacao: 'compartilhado', solicitacao: false } : null;
}

export function lerVisao(estado, perfil, agora = new Date()) {
  if (perfil === 'worker') {
    return {
      ...campos(estado, ['slot', 'visit', 'shared', 'coverage', 'window', 'support', 'topic', 'plan', 'modular',
        'habit', 'habitDone', 'restEntries', 'restNoticeDay', 'cardReview', 'cardNoticeDay', 'answers', 'largeText', 'contrast']),
      dia: diaCivil(agora),
      balance: beneficios.saldo(estado),
      ledger: estado.ledger.slice(0, 60),
      read: { worker: estado.read.worker },
      requests: estado.requests.slice(0, 60),
      rewards: estado.rewards.map(({ id, name, category, price, quantity }, indice) => ({
        id, name, category, price, quantity, available: beneficios.disponibilidade(estado, estado.rewards[indice]),
      })),
    };
  }
  if (perfil === 'aps') return campos(estado, ['slot', 'visit', 'released', 'support', 'topic', 'plan', 'modular']);
  if (perfil === 'lead') {
    return { coverage: estado.coverage, agendaLideranca: agendaLideranca(estado), changes: estado.changes, read: { lead: estado.read.lead } };
  }
  return { ...campos(estado, ['rewards', 'quotas']), requests: estado.requests.slice(0, 60),
    quotaOccupied: Object.fromEntries(sectorNames.map(setor => [setor, beneficios.ocupacao(estado, setor)])) };
}
