import { DATE_PIPE_DEFAULT_OPTIONS, registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import {
  type ApplicationConfig,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { erroInterceptor } from './core/erro.interceptor';
import { ministerioInterceptor } from './core/ministerio.interceptor';

registerLocaleData(localePt);

/**
 * Datas sempre no fuso de referência dos ministérios (`America/Sao_Paulo`, hoje sem horário de
 * verão, logo -03:00), o mesmo em que o backend devolve as escalas.
 */
const FUSO_DO_MINISTERIO = '-0300';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([ministerioInterceptor, erroInterceptor])),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { timezone: FUSO_DO_MINISTERIO } },
  ],
};
