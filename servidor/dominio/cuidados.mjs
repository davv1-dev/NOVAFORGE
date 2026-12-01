import { labels, presets, questions } from '../../compartilhado/dados-demo.mjs';
import { escolha, exigir, texto } from './contratos.mjs';
import { credito } from './beneficios.mjs';

export const HABITOS = ['Alongar 2 min no DDS', 'Fazer uma pausa ativa', 'Lembrar da água na pausa'];

export function registrarDescanso(estado, { disposicao }, { dia }) {
  escolha(disposicao, Object.keys(labels), 'Resposta');
  const jaCreditado = estado.restEntries[dia]?.credited;
  estado.restEntries[dia] = { mood: disposicao, credited: true };
  estado.restNoticeDay = dia;
  if (jaCreditado) return 'Resposta de hoje atualizada.';
  credito(estado, 'Check-in de descanso', 5);
  return 'Descanso registrado. Mais 5 pontos na carteira.';
}

export function revisarFlashcard(estado, _comando, { dia }) {
  if (estado.cardReview?.day === dia) return 'Cartão de hoje já revisado.';
  estado.cardReview = {
    day: dia, plan: estado.plan, title: estado.modular?.objective || presets[estado.plan].name,
  };
  estado.cardNoticeDay = dia;
  credito(estado, 'Cartão do dia revisado', 5);
  return 'Cartão do dia revisado. Mais 5 pontos.';
}

export function registrarHabito(estado) {
  if (estado.habitDone) return 'A meta do hábito já foi concluída.';
  estado.habitDone = true;
  credito(estado, 'Hábito em três dias', 10);
  return 'Meta de três dias concluída. Mais 10 pontos.';
}

export function escolherHabito(estado, { habito }) {
  estado.habit = escolha(habito, HABITOS, 'Hábito');
}

export function responderQuestionario(estado, { respostas }) {
  exigir(Array.isArray(respostas) && respostas.length === questions.length &&
    respostas.every((valor, indice) => Number.isInteger(valor) && valor >= 0 && valor < questions[indice].choices.length),
  'Responda todas as perguntas.');
  if (!estado.answers) credito(estado, 'Miniquestionário completo', 40);
  estado.answers = respostas;
  return 'Miniquestionário concluído.';
}

export function aprovarRoteiro(estado, { roteiro }) {
  estado.plan = escolha(roteiro, Object.keys(presets), 'Roteiro');
  estado.modular = null;
  return 'Roteiro aprovado. Trilha e cartões atualizados.';
}

export function aprovarRoteiroModular(estado, { objetivo, etapas }) {
  const objective = texto(objetivo, 75, 'Objetivo');
  exigir(Array.isArray(etapas) && etapas.length >= 1 && etapas.length <= 12, 'Inclua entre 1 e 12 etapas.');
  const steps = etapas.map(etapa => {
    exigir(etapa && typeof etapa === 'object' && !Array.isArray(etapa), 'Etapa inválida.');
    return {
      type: escolha(etapa.type, ['Consulta', 'Exame', 'Retorno'], 'Tipo da etapa'),
      name: texto(etapa.name, 60, 'Nome da etapa'),
      deadline: texto(etapa.deadline, 30, 'Prazo'),
    };
  });
  estado.modular = { objective, steps };
  return 'Roteiro modular aprovado.';
}

export function abrirAvisoCelular(estado, { aviso }, { dia }) {
  escolha(aviso, ['descanso', 'flashcard'], 'Aviso');
  if (aviso === 'descanso') estado.restNoticeDay = dia;
  else estado.cardNoticeDay = dia;
}
