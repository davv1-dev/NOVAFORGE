import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navegacao } from './navegacao.service';
import { Sessao } from './sessao.service';

@Component({
  selector: 'app-raiz',
  imports: [RouterOutlet],
  template: `
    <div id="sesi-app">
      <div class="g-stage" [class.g-stage-worker]="nav.perfil() === 'worker'" [attr.aria-busy]="sessao.carregando() || null">
        <router-outlet />
        @if (sessao.erro(); as erro) {
          <div class="g-feedback"><p class="g-app-error" role="alert">{{ erro }}</p></div>
        } @else if (sessao.aviso(); as aviso) {
          <div class="g-feedback"><p class="g-toast" role="status">{{ aviso }}</p></div>
        }
      </div>
    </div>
  `,
})
export class Aplicacao {
  protected readonly nav = inject(Navegacao);
  protected readonly sessao = inject(Sessao);
}
