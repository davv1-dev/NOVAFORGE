import { computed, inject, Injectable, signal } from '@angular/core';
import {
  categories, covers, labels, lessons, places, presets, questions, requestLabels, sectorNames, visitLabels,
} from '../../compartilhado/dados-demo.mjs';
import { Aviso, Categoria, Disposicao, Premio, Setor } from './dados/contratos';
import { PITACO } from './dados/assets';
import { NomeIcone } from './icones/contornos';
import { Navegacao } from './navegacao.service';
import { Sessao } from './sessao.service';

const FUSO = 'America/Bahia';
export const DIA_LOCAL = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO });
const DIA_CELULAR = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, weekday:'long',day:'numeric',month:'long' });
const HORA_CELULAR = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour:'2-digit', minute:'2-digit', hourCycle:'h23' });
const DIA_CURTO = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', day:'numeric', month:'short' });
const ICONES_PREMIO: Record<Categoria, NomeIcone> = {
  Folgas: 'calendario', Produtos: 'pacote', Viagens: 'aviao', Digitais: 'figurinha',
};
const SETORES_PITACO = {
  Produção: { humor: 'Feliz', atual: 'Sequência atual de 3 dias válidos', destaque: 'Maior sequência do mês: 5 dias · Equipe em destaque', imagem: PITACO.happy, dias: ['Feliz','Feliz','Dados insuficientes','Feliz','Sem expediente'] },
  Logística: { humor: 'Mais ou menos', atual: 'Sequência atual encerrada', destaque: 'Maior sequência do mês: 2 dias', imagem: PITACO.calm, dias: ['Mais ou menos','Mais ou menos','Dados insuficientes','Feliz','Sem expediente'] },
  Manutenção: { humor: 'Acabado', atual: 'Sequência atual encerrada', destaque: 'Maior sequência do mês: 1 dia', imagem: PITACO.tired, dias: ['Acabado','Dados insuficientes','Mais ou menos','Feliz','Sem expediente'] },
} as const;
type SetorPitaco = keyof typeof SETORES_PITACO;

function diaNumerico(data: string): number {
  const [dia, mes, ano] = data.split('/').map(Number);
  return Date.UTC(ano, mes - 1, dia);
}

@Injectable({ providedIn: 'root' })
export class Apresentacao {
  private readonly sessao = inject(Sessao);
  private readonly nav = inject(Navegacao);
  readonly dados = this.sessao.dados;
  readonly horario = computed(() => places[this.dados().slot]);
  readonly dia = computed(() => this.dados().dia || DIA_LOCAL.format(this.agora()));
  readonly agora = signal(new Date());
  readonly dataDoCelular = computed(() => DIA_CELULAR.format(this.agora()));
  readonly horaDoCelular = computed(() => HORA_CELULAR.format(this.agora()));
  readonly descanso = computed(() => this.dados().restEntries[this.dia()]);
  readonly objetivo = computed(() => this.dados().modular?.objective || presets[this.dados().plan].name);
  readonly progresso = computed(() => 4 + Number(this.dados().habitDone) + Number(this.dados().visit === 'validated'));
  readonly segmentos = [1,2,3,4,5,6,7];
  readonly categorias = categories;
  readonly setores = sectorNames;
  readonly licoes = lessons;
  readonly perguntas = questions;
  readonly rotulosDescanso = labels;
  readonly rotulosResgate = requestLabels;
  readonly pitaco = PITACO;
  readonly imagemPitaco = computed(() => PITACO[this.descanso()?.mood ?? 'happy']);
  readonly item = signal<number | undefined>(undefined);
  readonly filtroCategoria = signal('Todas');
  readonly filtroSetor = signal('Todos os setores');
  readonly setorPitaco = signal<SetorPitaco>('Produção');
  readonly mes = signal('nov');
  readonly cartaoAberto = signal(false);
  readonly revisou = computed(() => this.dados().cardReview?.day === this.dia());
  readonly cartao = computed(() => {
    const plano = (this.revisou() ? this.dados().cardReview?.plan : undefined) ?? this.dados().plan;
    const cartoes = presets[plano].cards;
    return cartoes[diaNumerico(this.dia()) / 86400000 % cartoes.length];
  });
  readonly premio = computed(() => this.dados().rewards.find(premio => premio.id === (this.item() ?? 1)));
  readonly iconePremio = computed<NomeIcone>(() => {
    const premio = this.premio();
    return premio ? ICONES_PREMIO[premio.category] : 'presente';
  });
  readonly pedido = computed(() => this.dados().requests.find(pedido => pedido.id === (this.item() ?? 1)));
  readonly podeResgatar = computed(() => {
    const premio = this.premio();
    return Boolean(premio && this.disponibilidade(premio) > 0 && this.dados().balance >= premio.price);
  });
  readonly vitrines = computed(() => this.dados().rewards.filter(premio =>
    this.filtroCategoria() === 'Todas' || this.filtroCategoria() === premio.category));
  readonly digitais = computed(() => this.dados().requests.filter(pedido => pedido.category === 'Digitais' && pedido.status === 'approved'));
  readonly janela = computed(() => this.dados().agendaLideranca?.janela || this.dados().window || this.horario().window);
  readonly etapaModelo = computed(() => this.dados().modular?.steps ?? presets[this.dados().plan].steps);
  readonly janelasEscolha = computed(() => [this.horario().window, this.dados().slot === 2 ? '14h50–16h00' : '14h00–15h00']);
  readonly alternativasHorario = computed(() => places.map((horario, indice) => ({ ...horario, indice }))
    .filter(horario => horario.indice !== this.dados().slot));
  readonly validado = computed(() => this.dados().visit === 'validated');
  readonly podeCobrir = computed(() => ['scheduled','confirmed'].includes(this.dados().visit));
  readonly humorSetor = computed(() => SETORES_PITACO[this.setorPitaco()]);
  readonly diasSetor = computed(() => this.humorSetor().dias.map((humor, indice) => ({ dia: (13 - indice) + ' nov', humor })));
  readonly historicoDescanso = computed(() => {
    const anterior: Record<string, Disposicao> = { '13/11/2026': 'calm', '12/11/2026': 'happy' };
    for (const [dia, registro] of Object.entries(this.dados().restEntries)) {
      if (registro) anterior[dia] = registro.mood;
    }
    return Object.keys(anterior).filter(dia => diaNumerico(dia) < diaNumerico(this.dia()))
      .sort((a,b) => diaNumerico(b) - diaNumerico(a))
      .map(dia => ({ dia: DIA_CURTO.format(diaNumerico(dia)), disposicao: labels[anterior[dia]] }));
  });

  readonly disponibilidade = (premio: Premio) => premio.available ?? premio.quantity;
  readonly ocupadas = (setor: Setor) => this.dados().quotaOccupied[setor] ?? 0;
  readonly limite = (setor: Setor) => this.dados().quotas[setor] ?? 0;
  readonly totalPontos = (pontos: number) => (pontos > 0 ? '+' : '−') + Math.abs(pontos) + ' pts';
  readonly estiloStatus = (status: string) => ['approved','confirmed','validated'].includes(status) ? 'good' : status === 'pending' ? 'warn' : '';

  readonly liberacoes = computed(() => {
    const linhas = [
      { nome:'Ana Torres', setor:'Logística', horario:'Qua, 18 nov · 9h–9h30', situacao:'Liberação confirmada', pedido:false },
      { nome:'Lucas Lima', setor:'Manutenção', horario:'Qui, 19 nov · 13h–13h30', situacao:'Horário compartilhado', pedido:false },
    ];
    const agenda = this.dados().agendaLideranca;
    if (agenda) linhas.unshift({ nome:'Marcos Silva', setor:'Produção', horario:agenda.dia + ' · ' + agenda.janela,
      situacao:agenda.situacao === 'compartilhado' ? 'Horário compartilhado' : covers[agenda.situacao], pedido:agenda.solicitacao });
    return linhas.filter(linha => this.filtroSetor() === 'Todos os setores' || linha.setor === this.filtroSetor());
  });
  readonly capacidade = computed(() => {
    const numeros = this.mes() === 'nov' ? [120,96,24,'80%'] : [100,75,25,'75%'];
    return ['Vagas ofertadas','Atendimentos realizados','Vagas sem uso','Taxa de utilização']
      .map((rotulo, indice) => ({ rotulo, valor: numeros[indice] }));
  });
  readonly participacao = computed(() => {
    const amostras = this.mes() === 'nov' ? [[38,52],[15,22],[12,18],[10,14]] : [[32,52],[14,22],[10,18],[9,14]];
    return amostras.map(([realizados, elegiveis], indice) =>
      ({ setor: sectorNames[indice], realizados, elegiveis, porcentagem: Math.round(100 * realizados / elegiveis) }));
  });
  readonly coberturaMensal = computed(() => this.mes() === 'nov'
    ? [{ dia:'Terças', hora:'9h às 11h', disponivel:true },{ dia:'Quartas', hora:'10h às 12h', disponivel:false },{ dia:'Quintas', hora:'14h às 16h', disponivel:true }]
    : [{ dia:'Segundas', hora:'9h às 10h', disponivel:false },{ dia:'Quartas', hora:'13h às 15h', disponivel:true }]);
  readonly avisos = computed<Aviso[]>(() => {
    const estado = this.dados();
    const horario = this.horario();
    if (this.nav.perfil() === 'worker') {
      const avisos = [
        { id:'visit', titulo:'Consulta de retorno próxima', descricao: horario.long + ' · ' + horario.hour, tela:'agenda' },
        { id:'plan', titulo:'A APS atualizou sua Trilha', descricao:this.objetivo(), tela:'roteiro' },
        { id:'exam', titulo:'Novo exame no roteiro', descricao:'Consulte a etapa e o prazo.', tela:'roteiro' },
      ];
      if (estado.coverage === 'approved') avisos.unshift({ id:'coverage-ok', titulo:'Liberação confirmada', descricao:horario.long + ' · ' + this.janela(), tela:'cobertura' });
      if (estado.slot !== 0) avisos.unshift({ id:'visit-change', titulo:'Horário do retorno alterado', descricao:horario.long + ' · ' + horario.hour, tela:'agenda' });
      return avisos;
    }
    if (this.nav.perfil() !== 'lead') return [];
    const titulos = { request:'Solicitação de cobertura', change:'Cobertura alterada', cancel:'Cobertura cancelada' };
    return [
      ...estado.changes.map(aviso => ({ id:aviso.id,titulo:titulos[aviso.kind],descricao:aviso.window,tela:'l-cal' })),
      { id:'monthly', titulo:'Equipe em destaque', descricao:'Reconhecimento mensal do setor', tela:'l-pitaco' },
    ];
  });
  leu(id: string): boolean { return this.dados().read[this.nav.perfil()]?.includes(id) ?? false; }
  readonly naoLidos = computed(() => this.avisos().filter(aviso => !this.leu(aviso.id)).length);

  readonly texto = computed(() => {
    const estado = this.dados();
    const visita = this.horario();
    const descanso = this.descanso();
    const premio = this.premio();
    const pedido = this.pedido();
    const licao = lessons[this.item() ?? 0] ?? lessons[0];
    const setor = this.humorSetor();
    return {
      progress: this.progresso() + ' de 7', habitProgress: (estado.habitDone ? 3 : 2) + ' de 3 dias', habitName: estado.habit,
      nextVisit: this.validado() ? 'Próxima etapa com a APS' : visita.title,
      visitLine: this.validado() ? 'Veja o roteiro atualizado' : 'Próximo passo · ' + visita.day + ' nov, ' + visita.hour,
      visitDay: visita.day, visitDate: visita.short, visitHour: visita.hour, visitTitle: visita.title, visitDuration: visita.duration,
      visitPlace: visita.place, visitStatus: visitLabels[estado.visit], visitLong: visita.long + ' · ' + visita.hour,
      coverageStatus: covers[estado.coverage], coverageWindow: this.janela(), coverageDay: estado.agendaLideranca?.dia || visita.long,
      coverageMode: estado.slot === 1 ? 'Teleconsulta de 30 minutos no horário do turno.' : 'Consulta presencial · solicite se precisar sair durante o turno (planejado).',
      validationDate: visita.long + ' · Validada pela APS',
      supportStatus: estado.support === 'none' ? 'Sem pedido' : estado.support === 'waiting' ? 'Aguardando acolhimento' : 'Em acompanhamento',
      supportTopic: estado.topic || 'Nenhum pedido registrado',
      supportDetail: estado.support === 'none' ? 'Envie um pedido pela Agenda do funcionário.' :
        estado.support === 'waiting' ? 'A equipe da APS recebeu a solicitação.' : 'Luísa Mendes assumiu seu atendimento.',
      plan: this.objetivo(), restMenuStatus: descanso ? 'Check-in feito' : 'Fazer check-in',
      restTodayTitle: descanso ? 'Hoje: ' + labels[descanso.mood] : 'Seu check-in de hoje',
      restTodayInfo: descanso?.credited ? '+5 pontos na carteira' : 'A primeira resposta do dia vale 5 pontos.',
      restAction: descanso ? 'Editar resposta de hoje' : 'Responder check-in',
      restPushMessage: descanso ? 'Abra o app para ver seu check-in de hoje.' : 'Como você acordou hoje? Toque para responder.',
      restPushStatus: descanso ? 'Respondido' : estado.restNoticeDay === this.dia() ? 'Aberta' : 'Hoje',
      cardPushMessage: this.revisou() ? 'Sua revisão de hoje está concluída.' : 'Seu cartão de hoje está disponível.',
      cardPushStatus: this.revisou() ? 'Revisado' : estado.cardNoticeDay === this.dia() ? 'Aberta' : 'Hoje',
      habitHint: estado.habitDone ? 'O registro de hoje já conta para a meta.' : 'Cada dia conta uma vez.',
      lessonTitle: licao[0], lessonBody: licao[1], dailyCardStatus: this.revisou() ? 'Revisado hoje' : 'Novo hoje',
      dailyCardPlan: (this.revisou() ? estado.cardReview?.title : null) ?? this.objetivo(),
      cardQuestion: this.cartao()[0], cardAnswer: this.cartao()[1], cardAction: this.cartaoAberto() ? 'Ocultar resposta' : 'Ver resposta',
      cardReviewHint: this.revisou() ? '+5 pontos registrados' : 'Ganhe 5 pontos ao revisar',
      balance: estado.balance, rewardName: premio?.name || 'Prêmio indisponível', rewardCategory: premio?.category,
      rewardPrice: premio ? premio.price + ' pts' : '',
      rewardStock: premio && this.disponibilidade(premio) ? this.disponibilidade(premio) + ' disponível(is)' : 'Sem disponibilidade',
      rewardHint: premio && estado.balance < premio.price ? 'Saldo insuficiente para este prêmio.' : '',
      waitingCount: estado.support === 'waiting' ? '1' : '0', activeCount: estado.support === 'active' ? '1' : '0',
      pitacoSector: this.setorPitaco(), sectorMood: setor.humor, sectorRun: setor.atual, sectorBadge: setor.destaque,
      editorTitle: this.item() === 0 ? 'Cadastrar prêmio' : 'Editar prêmio',
      requestPerson: pedido ? 'Marcos Silva · Produção' : 'Nenhum pedido selecionado',
      requestStatus: pedido ? requestLabels[pedido.status] : '', requestName: pedido?.name,
      requestMeta: pedido ? pedido.category + ' · ' + pedido.price + ' pts' : 'Acesse a lista para escolher um pedido.',
    };
  });

  readonly visivel = computed(() => {
    const estado = this.dados();
    return {
      noCoverage: estado.coverage === 'none', hasCoverage: estado.coverage !== 'none', pendingCoverage: estado.coverage === 'pending',
      validated: this.validado(), notValidated: !this.validado() && estado.visit !== 'absent',
      noSupport: estado.support === 'none', hasSupport: estado.support !== 'none', supportWaiting: estado.support === 'waiting',
      habitOpen: !estado.habitDone, habitDone: estado.habitDone, cardOpen: this.cartaoAberto(),
      quizDone: Boolean(estado.answers), canDecide: this.pedido()?.status === 'pending',
    };
  });

  selecionarSetorPitaco(valor: string): void {
    if (valor === 'Produção' || valor === 'Logística' || valor === 'Manutenção') this.setorPitaco.set(valor);
  }
}
