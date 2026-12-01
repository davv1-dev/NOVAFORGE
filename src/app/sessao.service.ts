import { HttpErrorResponse } from '@angular/common/http';
import { computed, Injectable, signal } from '@angular/core';
import { Comandos, Marcadores, Perfil, RespostaSessao } from './dados/contratos';
import { criarFonteSessao } from './sessao-fonte';

const VISUALIZACAO_INICIAL: Marcadores = {
  slot: 0, visit: 'scheduled', coverage: 'none', window: '', shared: false, released: [], changes: [],
  support: 'none', topic: '', plan: 'lombar', modular: null, habit: 'Alongar 2 min no DDS', habitDone: false,
  restEntries: {}, restNoticeDay: '', cardReview: null, cardNoticeDay: '', answers: null,
  largeText: false, contrast: false, balance: 0, ledger: [], read: {}, quotas: {}, quotaOccupied: {}, rewards: [], requests: [],
};

@Injectable({ providedIn: 'root' })
export class Sessao {
  private readonly fonte = criarFonteSessao();
  private readonly resposta = signal<RespostaSessao | null>(null);
  private fila = Promise.resolve();
  private temporizador?: ReturnType<typeof setTimeout>;
  readonly perfil = computed(() => this.resposta()?.perfil ?? null);
  readonly dados = computed<Marcadores>(() => ({ ...VISUALIZACAO_INICIAL, ...this.resposta()?.visao }));
  readonly carregando = signal(false);
  readonly erro = signal('');
  readonly aviso = signal('');

  carregar(perfil: Perfil, atualizar = false): Promise<boolean> {
    return this.enfileirar(async () => {
      if (!this.resposta() || atualizar) this.resposta.set(await this.fonte.carregar());
      if (this.perfil() !== perfil) {
        this.resposta.set(await this.fonte.mudarPerfil(perfil));
      }
    });
  }

  operar<N extends keyof Comandos>(nome: N, perfil: Perfil, comando: Comandos[N]): Promise<boolean> {
    if (this.carregando() || this.perfil() !== perfil) return Promise.resolve(false);
    return this.enfileirar(async () => {
      const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
      const resposta = await this.fonte.operar(nome, id, perfil, comando);
      this.resposta.set(resposta);
      if (resposta.mensagem) this.informar(resposta.mensagem);
    });
  }

  informar(mensagem: string): void {
    this.aviso.set(mensagem);
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.aviso.set(''), 3600);
  }

  private enfileirar(acao: () => Promise<void>): Promise<boolean> {
    this.carregando.set(true);
    const trabalho = this.fila.then(async () => {
      this.erro.set('');
      try {
        await acao();
        return true;
      } catch (erro) {
        const detalhe: unknown = erro instanceof HttpErrorResponse ? erro.error : null;
        this.erro.set(detalhe && typeof detalhe === 'object' && 'erro' in detalhe && typeof detalhe.erro === 'string'
          ? detalhe.erro : 'Não foi possível concluir a solicitação. Tente novamente.');
        return false;
      }
    });
    const concluido = trabalho.then(() => {});
    this.fila = concluido;
    void concluido.then(() => { if (this.fila === concluido) this.carregando.set(false); });
    return trabalho;
  }
}
