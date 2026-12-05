import type { Routes } from '@angular/router';

import { ministerioGuard } from './core/ministerio.guard';

/** Toda tela é carregada sob demanda, para o primeiro acesso pela rede do celular ser leve. */
export const routes: Routes = [
  {
    path: '',
    title: 'MinistryHub',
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
        title: 'Início',
        loadComponent: () =>
          import('./inicio/inicio-do-ministerio-page').then((m) => m.InicioDoMinisterioPage),
      },
      {
        path: 'escalas',
        title: 'Escalas',
        loadComponent: () => import('./escala/escalas-page').then((m) => m.EscalasPage),
      },
      {
        path: 'escalas/nova',
        title: 'Nova escala',
        loadComponent: () => import('./escala/escala-form-page').then((m) => m.EscalaFormPage),
      },
      {
        path: 'escalas/:id',
        title: 'Escala',
        loadComponent: () => import('./escala/escala-page').then((m) => m.EscalaPage),
      },
      {
        path: 'escalas/:id/editar',
        title: 'Editar escala',
        loadComponent: () => import('./escala/escala-form-page').then((m) => m.EscalaFormPage),
      },
      {
        path: 'ministeriados',
        title: 'Ministeriados',
        loadComponent: () =>
          import('./ministeriado/ministeriados-page').then((m) => m.MinisteriadosPage),
      },
      {
        path: 'ministeriados/novo',
        title: 'Novo ministeriado',
        loadComponent: () =>
          import('./ministeriado/ministeriado-page').then((m) => m.MinisteriadoPage),
      },
      {
        path: 'ministeriados/:id',
        title: 'Ministeriado',
        loadComponent: () =>
          import('./ministeriado/ministeriado-page').then((m) => m.MinisteriadoPage),
      },
      {
        path: 'repertorio',
        title: 'Repertório',
        loadComponent: () => import('./repertorio/musicas-page').then((m) => m.MusicasPage),
      },
      {
        path: 'repertorio/nova',
        title: 'Nova música',
        loadComponent: () => import('./repertorio/musica-page').then((m) => m.MusicaPage),
      },
      {
        path: 'repertorio/:id',
        title: 'Música',
        loadComponent: () => import('./repertorio/musica-page').then((m) => m.MusicaPage),
      },
      {
        path: 'funcoes',
        title: 'Funções',
        loadComponent: () => import('./funcao/funcoes-page').then((m) => m.FuncoesPage),
      },
      {
        path: 'momentos',
        title: 'Momentos litúrgicos',
        loadComponent: () => import('./momento/momentos-page').then((m) => m.MomentosPage),
      },
      // A antiga tela "Mais" virou a tela Ministério.
      { path: 'mais', pathMatch: 'full', redirectTo: 'ministerio' },
      {
        path: 'ministerio',
        title: 'Ministério',
        loadComponent: () =>
          import('./ministerio/dados/dados-do-ministerio-page').then(
            (m) => m.DadosDoMinisterioPage,
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
