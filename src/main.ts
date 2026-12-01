import { provideHttpClient } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withHashLocation, withInMemoryScrolling } from '@angular/router';
import { Aplicacao } from './app/app';
import { rotas } from './app/app.routes';
import { caminhoDaInterface } from '../compartilhado/areas.mjs';

if (!location.hash && caminhoDaInterface(location.pathname)) {
  history.replaceState(history.state, '', '/#' + location.pathname.replace(/\/$/, '') + location.search);
}

bootstrapApplication(Aplicacao, {
  providers: [provideHttpClient(), provideRouter(rotas, withHashLocation(), withComponentInputBinding(),
    withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }))],
}).catch(erro => console.error('Falha ao iniciar a aplicação.', erro));
