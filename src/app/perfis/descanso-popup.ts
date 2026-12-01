import { afterNextRender, Component, ElementRef, inject, OnDestroy } from '@angular/core';
import { Apresentacao } from '../apresentacao.service';
import { Interacoes } from '../interacoes.service';
import { Disposicao } from '../dados/contratos';
import { Icone } from '../icones/icone';

@Component({
  selector: 'app-descanso-popup',
  imports: [Icone],
  host: { style: 'display: contents' },
  template: `
    <div class="g-rest-overlay">
      <div class="g-rest-scrim" aria-hidden="true" (click)="fechar()"></div>
      <section class="g-rest-popup" role="dialog" aria-modal="true" aria-labelledby="g-rest-title" (keydown)="tecla($event)">
        <button class="g-icon g-rest-close" type="button" aria-label="Fechar check-in" (click)="fechar()">
          <app-icone nome="fechar" />
        </button>
        <div class="g-row g-left g-rest-heading">
          <img class="g-mascot" [src]="p.pitaco[i.escolhaDescanso() ?? 'happy']" alt="Pitaco" width="65" height="65">
          <div><p class="g-label">PITACO DO DIA</p><h2 id="g-rest-title">Como você acordou hoje?</h2></div>
        </div>
        <div class="g-mood-options" role="group" aria-label="Como você acordou">
          @for (disposicao of opcoes; track disposicao) {
            <button class="g-btn" type="button" data-action="chooseRest" [attr.data-value]="disposicao"
              [attr.aria-pressed]="i.escolhaDescanso() === disposicao"
              (click)="i.escolhaDescanso.set(disposicao)">{{ p.rotulosDescanso[disposicao] }}</button>
          }
        </div>
        <p class="g-muted">{{ p.descanso()?.credited ? 'Os 5 pontos de hoje já estão na carteira.' : 'A primeira resposta do dia vale 5 pontos.' }}</p>
        <button class="g-btn g-primary g-full" type="button" data-action="saveRest" [disabled]="!i.escolhaDescanso() || i.ocupada()"
          (click)="i.salvarDescanso()">Salvar resposta</button>
      </section>
    </div>
  `,
})
export class DescansoPopup implements OnDestroy {
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly anterior = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  protected readonly p = inject(Apresentacao);
  protected readonly i = inject(Interacoes);
  protected readonly opcoes: Disposicao[] = ['happy', 'calm', 'tired'];

  constructor() {
    afterNextRender(() => this.raiz.nativeElement.querySelector<HTMLButtonElement>('.g-rest-close')?.focus());
  }
  ngOnDestroy(): void {
    const anterior = this.anterior;
    queueMicrotask(() => { if (anterior?.isConnected && anterior !== document.body) anterior.focus({ preventScroll: true }); });
  }
  protected fechar(): void { this.i.popupAberto.set(false); }
  protected tecla(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') { evento.preventDefault(); this.fechar(); }
    if (evento.key !== 'Tab') return;
    const botoes = [...this.raiz.nativeElement.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];
    const primeiro = botoes[0];
    const ultimo = botoes.at(-1);
    if (evento.shiftKey && document.activeElement === primeiro) { evento.preventDefault(); ultimo?.focus(); }
    if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primeiro?.focus(); }
  }
}
