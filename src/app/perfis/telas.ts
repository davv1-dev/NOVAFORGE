import { Component, inject, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { Apresentacao } from '../apresentacao.service';
import { Interacoes } from '../interacoes.service';
import { Icone } from '../icones/icone';

@Component({ selector: 'app-telas-funcionario', templateUrl: './funcionario.html', imports: [Icone], host: { style: 'display: contents' } })
export class TelasFuncionario {
  readonly tela = input.required<string>();
  protected readonly p = inject(Apresentacao);
  protected readonly i = inject(Interacoes);
}

@Component({ selector: 'app-telas-aps', templateUrl: './aps.html', imports: [Icone, ReactiveFormsModule], host: { style: 'display: contents' } })
export class TelasAps {
  readonly tela = input.required<string>();
  protected readonly p = inject(Apresentacao);
  protected readonly i = inject(Interacoes);
}

@Component({ selector: 'app-telas-lideranca', templateUrl: './lideranca.html', imports: [Icone], host: { style: 'display: contents' } })
export class TelasLideranca {
  readonly tela = input.required<string>();
  protected readonly p = inject(Apresentacao);
  protected readonly i = inject(Interacoes);
}

@Component({ selector: 'app-telas-rh', templateUrl: './rh.html', imports: [ReactiveFormsModule], host: { style: 'display: contents' } })
export class TelasRh {
  readonly tela = input.required<string>();
  protected readonly p = inject(Apresentacao);
  protected readonly i = inject(Interacoes);
}
