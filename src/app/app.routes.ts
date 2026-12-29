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
        data: { formulario: true },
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
        data: { formulario: true },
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
        data: { formulario: true },
        loadComponent: () =>
          import('./ministeriado/ministeriado-page').then((m) => m.MinisteriadoPage),
      },
      {
        path: 'ministeriados/:id',
        title: 'Ministeriado',
        data: { formulario: true },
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
        data: { formulario: true },
        loadComponent: () => import('./repertorio/musica-page').then((m) => m.MusicaPage),
      },
      {
        path: 'repertorio/:id',
        title: 'Música',
        data: { formulario: true },
        loadComponent: () => import('./repertorio/musica-page').then((m) => m.MusicaPage),
      },
      {
        path: 'funcoes',
        title: 'Funções',
        loadComponent: () => import('./funcao/funcoes-page').then((m) => m.FuncoesPage),
      },
      {
        path: 'temas',
        title: 'Temas',
        loadComponent: () => import('./tema/temas-page').then((m) => m.TemasPage),
      },
      // Endereços antigos: "Mais" virou a tela Ministério e os momentos viraram temas.
      { path: 'momentos', pathMatch: 'full', redirectTo: 'temas' },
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
