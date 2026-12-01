import { inject, Injectable, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { Apresentacao } from './apresentacao.service';
import { Aviso, Comandos, Disposicao, Etapa, Setor } from './dados/contratos';
import { Navegacao } from './navegacao.service';
import { Sessao } from './sessao.service';

function etapaEditavel(etapa: Etapa) {
  return new FormGroup({
    type: new FormControl(etapa.type, { nonNullable: true, validators: [Validators.required] }),
    name: new FormControl(etapa.name, { nonNullable: true, validators: [Validators.required, Validators.maxLength(60)] }),
    deadline: new FormControl(etapa.deadline, { nonNullable: true, validators: [Validators.required, Validators.maxLength(30)] }),
  });
}

const ACOES_SIMPLES = {
  confirmVisit: 'confirmar-consulta',
  requestCoverage: 'solicitar-cobertura',
  cancelCoverage: 'cancelar-cobertura',
  approveCoverage: 'confirmar-cobertura',
  logHabit: 'registrar-habito',
  assume: 'assumir-apoio',
  validate: 'validar-atendimento',
} as const;

@Injectable({ providedIn: 'root' })
export class Interacoes {
  private readonly sessao = inject(Sessao);
  readonly nav = inject(Navegacao);
  private readonly p = inject(Apresentacao);
  readonly popupAberto = signal(false);
  readonly escolhaDescanso = signal<Disposicao | null>(null);
  readonly ocupada = this.sessao.carregando;
  private abrirDescansoAoEntrar = false;

  readonly plano = new FormGroup({
    objective: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(75)] }),
    steps: new FormArray<ReturnType<typeof etapaEditavel>>([]),
  });
  readonly premio = new FormGroup({
    nome: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(60)] }),
    categoria: new FormControl('Produtos', { nonNullable: true, validators: Validators.required }),
    pontos: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    unidades: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
  });

  prepararTela(tela: string): void {
    if (this.abrirDescansoAoEntrar) {
      this.abrirDescansoAoEntrar = false;
      if (tela === 'descanso') this.abrirDescanso();
    }
    if (tela === 'aps-editor') {
      this.plano.controls.objective.reset(this.p.objetivo());
      this.plano.setControl('steps', new FormArray(this.p.etapaModelo().map(etapaEditavel)));
    }
    if (tela === 'rh-editar') {
      const selecionado = this.p.item() === 0 ? undefined : this.p.premio();
      this.premio.reset({ nome: selecionado?.name ?? '', categoria: selecionado?.category ?? 'Produtos',
        pontos: selecionado?.price ?? null, unidades: selecionado?.quantity ?? null });
    }
  }

  private operar<N extends keyof Comandos>(operacao: N, comando: Comandos[N]): Promise<boolean> {
    return this.sessao.operar(operacao, this.nav.perfil(), comando);
  }

  async ir(tela: string): Promise<void> {
    const iniciarDescanso = this.nav.tela() === 'saude' && tela === 'descanso' && !this.p.descanso();
    await this.navegar(tela, iniciarDescanso);
  }

  private async navegar(tela: string, abrirDescansoAoEntrar: boolean): Promise<void> {
    this.popupAberto.set(false);
    this.abrirDescansoAoEntrar = abrirDescansoAoEntrar;
    if (!await this.nav.abrir(tela)) this.abrirDescansoAoEntrar = false;
  }

  abrirDescanso(): void {
    this.escolhaDescanso.set(this.p.descanso()?.mood ?? null);
    this.popupAberto.set(true);
  }

  async salvarDescanso(): Promise<void> {
    const disposicao = this.escolhaDescanso();
    if (disposicao && await this.operar('registrar-descanso', { disposicao })) this.popupAberto.set(false);
  }

  async marcarAviso(aviso: Aviso): Promise<void> {
    if (await this.operar('marcar-aviso', { aviso: aviso.id })) await this.ir(aviso.tela);
  }

  async executar(acao: string): Promise<void> {
    if (Object.hasOwn(ACOES_SIMPLES, acao)) {
      await this.operar(ACOES_SIMPLES[acao as keyof typeof ACOES_SIMPLES], {});
      return;
    }
    switch (acao) {
      case 'openRest': this.abrirDescanso(); return;
      case 'restPush':
        if (await this.operar('abrir-aviso-celular', { aviso: 'descanso' })) {
          await this.navegar('descanso', true);
        }
        return;
      case 'cardPush':
        if (await this.operar('abrir-aviso-celular', { aviso: 'flashcard' })) await this.ir('cartoes');
        return;
      case 'flip':
        if (this.p.cartaoAberto() || this.p.revisou() || await this.operar('revisar-flashcard', {})) {
          this.p.cartaoAberto.update(aberto => !aberto);
        }
        return;
      case 'readQuestion': this.ler(this.p.cartao()[0]); return;
      case 'readAnswer': this.ler(this.p.cartao()[1]); return;
      case 'redeem':
        if (await this.operar('solicitar-resgate', { premioId: this.p.premio()?.id ?? 0 })) await this.ir('meus-resgates');
        return;
      case 'addStep':
        if (this.plano.controls.steps.length < 12) this.plano.controls.steps.push(etapaEditavel({ type: 'Consulta', name: '', deadline: '' }));
        return;
      case 'newReward': await this.nav.abrir('rh-editar', 0); return;
      case 'approveReward':
      case 'rejectReward':
        await this.operar('decidir-resgate', { pedidoId: this.p.pedido()?.id ?? 0, decisao: acao === 'approveReward' ? 'approved' : 'refused' });
    }
  }

  private ler(texto: string): void {
    if (!('speechSynthesis' in window)) { this.sessao.informar(texto); return; }
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = 'pt-BR';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(fala);
  }

  alterar(campo: string, evento: Event): void {
    const controle = evento.target;
    if (controle instanceof HTMLInputElement && (campo === 'shared' || campo === 'largeText' || campo === 'contrast')) {
      const anterior = this.p.dados()[campo];
      void this.operar('preferencia', { chave: campo, valor: controle.checked })
        .then(sucesso => { if (!sucesso) controle.checked = anterior; });
      return;
    }
    if (!(controle instanceof HTMLSelectElement)) return;
    const valor = controle.value;
    if (campo === 'habit') {
      void this.operar('escolher-habito', { habito: valor })
        .then(sucesso => { if (!sucesso) controle.value = this.p.dados().habit; });
    } else if (campo === 'window') {
      void this.operar('ajustar-janela', { janela: valor })
        .then(sucesso => { if (!sucesso) controle.value = this.p.janela(); });
    } else if (campo === 'category') this.p.filtroCategoria.set(valor);
    else if (campo === 'sector') this.p.filtroSetor.set(valor);
    else if (campo === 'pitacoSector') this.p.selecionarSetorPitaco(valor);
    else if (campo === 'month') this.p.mes.set(valor);
  }

  async formulario(nome: string, evento: SubmitEvent, setor?: Setor): Promise<void> {
    evento.preventDefault();
    if (!(evento.target instanceof HTMLFormElement) || !evento.target.reportValidity()) return;
    const campos = new FormData(evento.target);
    const texto = (campo: string) => String(campos.get(campo) ?? '');
    switch (nome) {
      case 'reschedule':
        if (await this.operar('remarcar-consulta', { horario: Number(texto('slot')) })) await this.ir('agenda');
        return;
      case 'absence':
        if (await this.operar('avisar-falta', { motivo: texto('reason') })) await this.ir('agenda');
        return;
      case 'support': await this.operar('pedir-apoio', { assunto: texto('topic') }); return;
      case 'quiz':
        if (await this.operar('responder-questionario', { respostas: this.p.perguntas.map((_, indice) => Number(texto('q' + indice))) })) {
          await this.ir('resultado');
        }
        return;
      case 'plan': await this.operar('aprovar-roteiro', { roteiro: texto('plan') }); return;
      case 'quota':
        if (setor) await this.operar('configurar-folgas', { setor, limite: Number(texto('limit')) });
    }
  }

  subirEtapa(indice: number): void {
    if (indice < 1) return;
    const etapas = this.plano.controls.steps;
    const etapa = etapas.at(indice);
    etapas.removeAt(indice);
    etapas.insert(indice - 1, etapa);
  }

  removerEtapa(indice: number): void {
    if (this.plano.controls.steps.length > 1) this.plano.controls.steps.removeAt(indice);
  }

  async salvarPlano(): Promise<void> {
    if (this.plano.invalid) { this.plano.markAllAsTouched(); return; }
    const { objective, steps } = this.plano.getRawValue();
    if (await this.operar('aprovar-roteiro-modular', { objetivo: objective, etapas: steps })) await this.ir('aps-planos');
  }

  async salvarPremio(): Promise<void> {
    if (this.premio.invalid) { this.premio.markAllAsTouched(); return; }
    const { nome, categoria, pontos, unidades } = this.premio.getRawValue();
    if (pontos === null || unidades === null) return;
    if (await this.operar('salvar-premio', { premioId: this.p.item() ?? 1, nome, categoria, pontos, unidades })) await this.ir('rh-premios');
  }
}
