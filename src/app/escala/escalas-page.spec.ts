import { DATE_PIPE_DEFAULT_OPTIONS } from '@angular/common';
import { type Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import type { PaginaDeEscalas, PaginaDeMinisteriados } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { MinisteriadoApi } from '../ministeriado/ministeriado-api';
import { umaEscala, umaPagina, umMinisteriado, umMinisterio, umRecurso } from '../testes';
import { EscalaApi, type FiltrosDeEscalas } from './escala-api';
import { EscalasPage } from './escalas-page';

interface Consulta {
  filtros: FiltrosDeEscalas;
  pagina: number;
}

describe('EscalasPage', () => {
  let recurso: ReturnType<typeof umRecurso<PaginaDeEscalas>>;
  let consulta: Signal<Consulta>;
  const api = {
    pagina: vi.fn((c: Signal<Consulta>) => {
      consulta = c;
      return recurso;
    }),
  };
  const folha = { open: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    recurso = umRecurso<PaginaDeEscalas>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { timezone: '-0300' } },
        { provide: EscalaApi, useValue: api },
        {
          provide: MinisteriadoApi,
          useValue: {
            ativos: () =>
              umRecurso<PaginaDeMinisteriados>(umaPagina([umMinisteriado({ id: 5, nome: 'Ana' })])),
          },
        },
        { provide: MatBottomSheet, useValue: folha },
      ],
    });
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio());
  });

  async function abrirTela() {
    const fixture = TestBed.createComponent(EscalasPage);
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  it('comeca sem filtros (de hoje em diante) e mostra data, horario, local e status', async () => {
    recurso.value.set(umaPagina([umaEscala({ status: 'PUBLICADA' })]));
    const { tela } = await abrirTela();

    expect(consulta()).toEqual({ filtros: {}, pagina: 0 });
    expect(tela.textContent).toContain('13/12 às 19:00–21:00');
    expect(tela.textContent).toContain('Igreja Matriz');
    expect(tela.textContent).toContain('Publicada');
  });

  it('aplica os filtros da folha como etiquetas e volta para a primeira pagina', async () => {
    recurso.value.set(umaPagina([], { totalPaginas: 0 }));
    folha.open.mockReturnValue({
      afterDismissed: () =>
        of({ de: '2026-11-01', ate: '2026-11-30', status: 'CANCELADA', ministeriadoId: 5 }),
    });
    const { tela, fixture } = await abrirTela();

    [...tela.querySelectorAll('button')].find((b) => b.textContent?.includes('Filtros'))!.click();
    await fixture.whenStable();

    expect(consulta().pagina).toBe(0);
    const etiquetas = [...tela.querySelectorAll('mat-chip')].map((c) => c.textContent?.trim());
    expect(etiquetas).toEqual([
      expect.stringContaining('De 01/11'),
      expect.stringContaining('Até 30/11'),
      expect.stringContaining('Cancelada'),
      expect.stringContaining('Ana'),
    ]);
    expect(tela.textContent).toContain('Nenhuma escala com estes filtros.');
  });
});
