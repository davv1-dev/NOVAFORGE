import { Component, computed, DestroyRef, effect, inject, input, untracked } from '@angular/core';
import { Apresentacao, DIA_LOCAL } from './apresentacao.service';
import { Perfil } from './dados/contratos';
import { GUIAS, PERFIS, SECOES } from './dados/telas';
import { Icone } from './icones/icone';
import { Interacoes } from './interacoes.service';
import { Navegacao } from './navegacao.service';
import { DescansoPopup } from './perfis/descanso-popup';
import { TelasAps, TelasFuncionario, TelasLideranca, TelasRh } from './perfis/telas';
import { Sessao } from './sessao.service';

@Component({
  selector: 'app-painel',
  imports: [DescansoPopup, Icone, TelasAps, TelasFuncionario, TelasLideranca, TelasRh],
  host: { style: 'display: contents' },
  templateUrl: './painel.html',
})
export class Painel {
  readonly perfil = input.required<Perfil>();
  readonly tela = input.required<string>();
  readonly item = input<string>();
  protected readonly sessao = inject(Sessao);
  protected readonly nav = inject(Navegacao);
  protected readonly i = inject(Interacoes);
  protected readonly p = inject(Apresentacao);
  protected readonly perfis = PERFIS;
  protected readonly guias = computed(() => GUIAS[this.perfil()]);
  protected readonly areaSaude = computed(() => SECOES['saude'].includes(this.tela()));
  protected readonly areaConquistas = computed(() => SECOES['conquistas'].includes(this.tela()));
  protected readonly pronto = computed(() => this.sessao.perfil() === this.perfil());

  constructor() {
    const destruicao = inject(DestroyRef);
    effect(() => {
      const perfil = this.perfil();
      const tela = this.tela();
      const item = this.item();
      untracked(() => {
        const id = item !== undefined && /^\d+$/.test(item) && Number.isSafeInteger(Number(item)) ? Number(item) : undefined;
        this.nav.registrar(perfil, tela, id);
        this.p.item.set(id);
        this.p.cartaoAberto.set(false);
        this.i.popupAberto.set(false);
        void this.carregarTela(perfil, tela);
      });
    });
    const atualizar = () => {
      const agora = new Date();
      this.p.agora.set(agora);
      if (this.perfil() === 'worker' && !this.sessao.carregando() && this.p.dados().dia !== DIA_LOCAL.format(agora)) {
        this.p.cartaoAberto.set(false);
        void this.sessao.carregar('worker', true);
      }
    };
    const relogio = setInterval(atualizar, 60000);
    document.addEventListener('visibilitychange', atualizar);
    destruicao.onDestroy(() => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', atualizar);
      this.i.popupAberto.set(false);
    });
  }

  protected recarregar(): void {
    void this.carregarTela(this.perfil(), this.tela());
  }

  protected trocarPerfil(evento: Event): void {
    const seletor = evento.target;
    if (!(seletor instanceof HTMLSelectElement)) return;
    const perfil = this.perfis.find(opcao => opcao.id === seletor.value);
    if (perfil) void this.nav.trocarPerfil(perfil.id);
  }

  private async carregarTela(perfil: Perfil, tela: string): Promise<void> {
    const pronto = this.sessao.perfil() === perfil || await this.sessao.carregar(perfil);
    if (pronto && this.nav.perfil() === perfil && this.nav.tela() === tela) this.i.prepararTela(tela);
  }
}
