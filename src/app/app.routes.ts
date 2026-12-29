import type { Routes } from '@angular/router';

import { ministerioGuard } from './core/ministerio.guard';

/**
 * Toda tela é carregada sob demanda, para o primeiro acesso pela rede do celular ser leve.
 * Nenhuma rota tem `title`: a aba mostra sempre "MinistryHub", o título do index.html.
 */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./ministerio/inicio/inicio-page').then((m) => m.InicioPage),
  },
  {
    path: 'm/:ministerioId',
    loadComponent: () => import('./core/layout/shell').then((m) => m.Shell),
    canActivate: [ministerioGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        loadComponent: () =>
          import('./inicio/inicio-do-ministerio-page').then((m) => m.InicioDoMinisterioPage),
      },
      {
        path: 'escalas',
        loadComponent: () => import('./escala/escalas-page').then((m) => m.EscalasPage),
      },
      {
        path: 'escalas/nova',
        data: { formulario: true },
        loadComponent: () => import('./escala/escala-form-page').then((m) => m.EscalaFormPage),
      },
      {
        path: 'escalas/mes',
        loadComponent: () => import('./escala/escalas-do-mes-page').then((m) => m.EscalasDoMesPage),
      },
      {
        path: 'escalas/:id',
        loadComponent: () => import('./escala/escala-page').then((m) => m.EscalaPage),
      },
      {
        path: 'escalas/:id/editar',
        data: { formulario: true },
        loadComponent: () => import('./escala/escala-form-page').then((m) => m.EscalaFormPage),
      },
      {
        path: 'ministeriados',
        loadComponent: () =>
          import('./ministeriado/ministeriados-page').then((m) => m.MinisteriadosPage),
      },
      {
        path: 'ministeriados/novo',
        data: { formulario: true },
        loadComponent: () =>
          import('./ministeriado/ministeriado-page').then((m) => m.MinisteriadoPage),
      },
      {
        path: 'ministeriados/:id',
        data: { formulario: true },
        loadComponent: () =>
          import('./ministeriado/ministeriado-page').then((m) => m.MinisteriadoPage),
      },
      {
        path: 'repertorio',
        loadComponent: () => import('./repertorio/musicas-page').then((m) => m.MusicasPage),
      },
      {
        path: 'repertorio/nova',
        data: { formulario: true },
        loadComponent: () => import('./repertorio/musica-page').then((m) => m.MusicaPage),
      },
      {
        path: 'repertorio/:id',
        data: { formulario: true },
        loadComponent: () => import('./repertorio/musica-page').then((m) => m.MusicaPage),
      },
      {
        path: 'funcoes',
        loadComponent: () => import('./funcao/funcoes-page').then((m) => m.FuncoesPage),
      },
      {
        path: 'temas',
        loadComponent: () => import('./tema/temas-page').then((m) => m.TemasPage),
      },
      // Endereços antigos: "Mais" virou a tela Ministério e os momentos viraram temas.
      { path: 'momentos', pathMatch: 'full', redirectTo: 'temas' },
      { path: 'mais', pathMatch: 'full', redirectTo: 'ministerio' },
      {
        path: 'ministerio',
        loadComponent: () =>
          import('./ministerio/dados/dados-do-ministerio-page').then(
            (m) => m.DadosDoMinisterioPage,
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
