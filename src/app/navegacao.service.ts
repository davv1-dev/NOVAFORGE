import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Perfil } from './dados/contratos';
import { AREAS, PERFIS, SECOES, TELAS } from './dados/telas';

@Injectable({ providedIn: 'root' })
export class Navegacao {
  private readonly roteador = inject(Router);
  private readonly ultimo: Record<Perfil, { tela: string; item?: number }> = {
    worker: { tela: 'trilha' }, aps: { tela: 'aps-fila' }, lead: { tela: 'l-cal' }, rh: { tela: 'rh-indicadores' },
  };
  readonly perfil = signal<Perfil>('worker');
  readonly tela = signal('trilha');

  registrar(perfil: Perfil, tela: string, item?: number): void {
    this.perfil.set(perfil);
    this.tela.set(tela);
    this.ultimo[perfil] = { tela, item };
  }

  trocarPerfil(perfil: Perfil): Promise<boolean> {
    const destino = this.ultimo[perfil];
    return this.abrir(destino.tela, destino.item, perfil);
  }

  inicio(): Promise<boolean> {
    return this.abrir(PERFIS.find(perfil => perfil.id === this.perfil())!.inicial);
  }

  abrir(tela: string, item?: number, perfil = this.perfil()): Promise<boolean> {
    if (!TELAS.some(registro => registro.perfil === perfil && registro.tela === tela)) return Promise.resolve(false);
    return this.roteador.navigate(['/', AREAS[perfil], tela], { queryParams: item === undefined ? {} : { item } });
  }

  pertenceA(guia: string): boolean {
    return this.tela() === guia || Boolean(SECOES[guia]?.includes(this.tela()));
  }
}
