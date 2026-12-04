import type { Routes } from '@angular/router';

import { ministerioGuard } from './core/ministerio.guard';

/** Tela de um bloco futuro da etapa 9 (ver `docs/specs/etapa-9-frontend.md` no backend). */
function emBreve(titulo: string, bloco: string) {
  return {
    loadComponent: () => import('./em-breve/em-breve-page').then((m) => m.EmBrevePage),
    data: { titulo, texto: `Esta tela chega no bloco ${bloco}.` },
  };
}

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
      { path: '', pathMatch: 'full', redirectTo: 'escalas' },
      { path: 'escalas', title: 'Escalas', ...emBreve('Escalas', '9e') },
      // O histórico de uma música já aponta para a escala; a tela chega no 9e.
      { path: 'escalas/:id', title: 'Escala', ...emBreve('Escala', '9e') },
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
      {
        path: 'mais',
        title: 'Mais',
        loadComponent: () => import('./mais/mais-page').then((m) => m.MaisPage),
      },
      {
        path: 'ministerio',
        title: 'Dados do ministério',
        loadComponent: () =>
          import('./ministerio/dados/dados-do-ministerio-page').then(
            (m) => m.DadosDoMinisterioPage,
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
