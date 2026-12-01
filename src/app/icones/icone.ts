import { Component, computed, input } from '@angular/core';
import { CONTORNOS, NomeIcone } from './contornos';

@Component({
  selector: 'app-icone',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" focusable="false">
      @for (traco of tracos(); track $index) {
        <path [attr.d]="traco" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      inline-size: var(--icone-tamanho, 20px);
      block-size: var(--icone-tamanho, 20px);
      flex: none;
      vertical-align: middle;
    }
    svg {
      display: block;
      inline-size: 100%;
      block-size: 100%;
    }
  `,
})
export class Icone {
  readonly nome = input.required<NomeIcone>();
  protected readonly tracos = computed(() => CONTORNOS[this.nome()]);
}
