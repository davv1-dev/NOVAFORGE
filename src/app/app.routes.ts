import { Routes } from '@angular/router';
import { AREAS, PERFIS, TELAS } from './dados/telas';

const painel = () => import('./painel').then(modulo => modulo.Painel);

export const rotas: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'funcionario/trilha' },
  ...PERFIS.map(({ id, inicial }) => ({
    path: AREAS[id],
    children: [
      { path: '', pathMatch: 'full' as const, redirectTo: inicial },
      ...TELAS.filter(tela => tela.perfil === id).map(({ perfil, tela, nome }) => ({
        path: tela,
        title: nome + ' | SESI+ Presente',
        loadComponent: painel,
        data: { perfil, tela },
      })),
      { path: '**', redirectTo: inicial },
    ],
  })),
  { path: '**', redirectTo: 'funcionario/trilha' },
];
