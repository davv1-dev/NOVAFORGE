export const places = [
  { day:'17', short:'TER · NOV', long:'Ter, 17 nov', hour:'14h20', title:'Consulta de retorno', duration:'20 min', place:'Presencial · Unidade SESI · depois do turno', window:'14h10–14h50' },
  { day:'18', short:'QUA · NOV', long:'Qua, 18 nov', hour:'10h30', title:'Teleconsulta de retorno', duration:'30 min', place:'On-line · durante o turno', window:'10h30–11h00' },
  { day:'19', short:'QUI · NOV', long:'Qui, 19 nov', hour:'15h10', title:'Consulta de retorno', duration:'20 min', place:'Presencial · Unidade SESI · depois do turno', window:'15h00–15h40' }
];
export const presets = {
  lombar: { name:'Cuidado com a dor lombar', steps:[
    { type:'Consulta', name:'Avaliação inicial', deadline:'12 nov' },
    { type:'Exame', name:'Exame combinado com a APS', deadline:'Até 25 nov' },
    { type:'Retorno', name:'Consulta de retorno', deadline:'17 nov' }
  ], cards:[
    ['O que vale anotar antes do retorno?','Quando o desconforto aparece e em quais momentos do turno ele interfere.'],
    ['Onde encontro os cuidados que combinei com a APS?','Em Minha Saúde, na seção Medidas e orientações.']
  ] },
  pressao: { name:'Acompanhamento da pressão arterial', steps:[
    { type:'Consulta', name:'Avaliação com a APS', deadline:'12 nov' },
    { type:'Exame', name:'Medição de acompanhamento', deadline:'Até 24 nov' },
    { type:'Retorno', name:'Revisão das medidas com a APS', deadline:'17 nov' }
  ], cards:[
    ['O que devo conferir antes do retorno?','As medidas e as orientações registradas no seu plano de cuidado.'],
    ['Quem pode orientar mudanças no meu roteiro?','A equipe da APS que acompanha seu plano.']
  ] }
};
export const lessons = [
  ['Sono e trabalho em turnos','Observe como você acorda nos dias de trabalho e nos dias de folga. O histórico de descanso ajuda a levar exemplos para a conversa com a APS.'],
  ['Preparando o retorno à APS','Antes do atendimento, confira o horário na Agenda e anote as dúvidas que deseja conversar com a equipe.'],
  ['Pequenas pausas no turno','Combine com a equipe um momento da rotina para lembrar do hábito escolhido no seu plano.']
];
export const questions = [
  { title:'Como acompanhar seu descanso?', choices:['Registrar como acordou','Registrar apenas as folgas'], correct:0, reason:'O histórico reúne as respostas de cada dia e ajuda a observar como foi a rotina.' },
  { title:'Onde consultar o horário do retorno?', choices:['Na Carteira','Na Agenda'], correct:1, reason:'A Agenda reúne horários e permite confirmar ou pedir outro horário.' },
  { title:'Quando o hábito completa a meta?', choices:['Ao registrar três vezes no mesmo dia','Ao registrar em três dias diferentes'], correct:1, reason:'Cada data conta uma vez para a meta de três dias.' }
];
export const labels = { happy:'Descansado', calm:'Mais ou menos', tired:'Cansado' };
export const sectorNames = ['Produção','Logística','Manutenção','Administrativo'];
export const categories = ['Folgas','Produtos','Viagens','Digitais'];
export const visitLabels = { scheduled:'Agendada', confirmed:'Confirmada', absent:'Falta avisada', validated:'Validada' };
export const covers = { none:'Sem solicitação', pending:'Aguardando liderança', approved:'Liberação confirmada' };
export const requestLabels = { pending:'Pendente', approved:'Aprovado', refused:'Recusado' };
