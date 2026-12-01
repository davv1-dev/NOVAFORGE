import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { FonteSessao, RespostaSessao } from './dados/contratos';

export function criarFonteSessao(): FonteSessao {
  const http = inject(HttpClient);
  return {
    carregar: () => firstValueFrom(http.get<RespostaSessao>('/api/sessao')),
    mudarPerfil: perfil => firstValueFrom(http.post<RespostaSessao>('/api/perfil', { perfil })),
    operar: (nome, id, perfil, comando) =>
      firstValueFrom(http.post<RespostaSessao>('/api/operacoes/' + nome, { id, perfil, comando })),
  };
}
