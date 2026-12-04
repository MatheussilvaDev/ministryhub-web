import { type Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import type { Funcao, PaginaDeMinisteriados } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { FuncaoApi } from '../funcao/funcao-api';
import { umaFuncao, umaPagina, umMinisteriado, umMinisterio, umRecurso } from '../testes';
import { type FiltrosDeMinisteriados, MinisteriadoApi } from './ministeriado-api';
import { MinisteriadosPage } from './ministeriados-page';

interface Consulta {
  filtros: FiltrosDeMinisteriados;
  pagina: number;
}

describe('MinisteriadosPage', () => {
  let recurso: ReturnType<typeof umRecurso<PaginaDeMinisteriados>>;
  let consulta: Signal<Consulta>;
  const api = {
    pagina: vi.fn((c: Signal<Consulta>) => {
      consulta = c;
      return recurso;
    }),
  };
  const funcoes = umRecurso<Funcao[]>([umaFuncao({ id: 3, nome: 'Teclado' })]);
  const folha = { open: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    recurso = umRecurso<PaginaDeMinisteriados>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: MinisteriadoApi, useValue: api },
        { provide: FuncaoApi, useValue: { lista: () => funcoes } },
        { provide: MatBottomSheet, useValue: folha },
      ],
    });
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio());
  });

  async function abrirTela() {
    const fixture = TestBed.createComponent(MinisteriadosPage);
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  const botao = (tela: HTMLElement, texto: string) =>
    [...tela.querySelectorAll('button')].find((b) => b.textContent?.includes(texto));

  it('comeca com os ativos e mostra as funcoes de cada um', async () => {
    recurso.value.set(
      umaPagina([
        umMinisteriado({
          funcoes: [
            {
              funcaoId: 1,
              nome: 'Violão',
              tipo: 'INSTRUMENTO',
              funcaoAtiva: true,
              tipoMinisteriado: 'SERVO',
            },
            {
              funcaoId: 2,
              nome: 'Voz',
              tipo: 'VOZ',
              funcaoAtiva: true,
              tipoMinisteriado: 'PREPARACAO',
            },
          ],
        }),
      ]),
    );
    const { tela } = await abrirTela();

    expect(consulta()).toEqual({ filtros: { status: 'ATIVO', nome: undefined }, pagina: 0 });
    expect(tela.textContent).toContain('Ana Souza');
    expect(tela.textContent).toContain('Violão · Voz (em preparação)');
    expect(tela.textContent).toContain('1 ministeriado');
    expect(tela.textContent).toContain('Ativos');
  });

  it('soma a proxima pagina ao carregar mais', async () => {
    recurso.value.set(
      umaPagina([umMinisteriado({ id: 1, nome: 'Ana' })], { totalPaginas: 2, totalElementos: 2 }),
    );
    const { tela, fixture } = await abrirTela();

    botao(tela, 'Carregar mais')!.click();
    expect(consulta().pagina).toBe(1);
    recurso.value.set(
      umaPagina([umMinisteriado({ id: 2, nome: 'Bruno' })], {
        pagina: 1,
        totalPaginas: 2,
        totalElementos: 2,
      }),
    );
    await fixture.whenStable();

    const nomes = [...tela.querySelectorAll('[matListItemTitle]')].map((e) => e.textContent);
    expect(nomes).toEqual(['Ana', 'Bruno']);
    expect(botao(tela, 'Carregar mais')).toBeUndefined();
  });

  it('aplica os filtros da folha e volta para a primeira pagina', async () => {
    recurso.value.set(umaPagina([umMinisteriado()], { totalPaginas: 3 }));
    folha.open.mockReturnValue({
      afterDismissed: () => of({ funcaoId: 3, status: undefined, tipo: 'SERVO' }),
    });
    const { tela, fixture } = await abrirTela();
    botao(tela, 'Carregar mais')!.click();

    botao(tela, 'Filtros')!.click();
    await fixture.whenStable();

    expect(consulta()).toEqual({
      filtros: { funcaoId: 3, status: undefined, tipo: 'SERVO', nome: undefined },
      pagina: 0,
    });
    expect(tela.textContent).toContain('Teclado');
    expect(tela.textContent).toContain('Servos');
  });

  it('tira um filtro pela etiqueta', async () => {
    recurso.value.set(umaPagina([]));
    const { tela, fixture } = await abrirTela();

    tela.querySelector<HTMLButtonElement>('[aria-label="Tirar o filtro Ativos"]')!.click();
    await fixture.whenStable();

    expect(consulta().filtros.status).toBeUndefined();
    expect(tela.textContent).toContain('Ninguém por aqui');
  });

  it('ministerio inativo desabilita o botao de novo ministeriado', async () => {
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ status: 'INATIVO' }));
    recurso.value.set(umaPagina([]));
    const { tela } = await abrirTela();

    expect(botao(tela, 'Novo ministeriado')?.disabled).toBe(true);
  });
});
