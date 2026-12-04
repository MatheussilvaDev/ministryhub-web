import { type Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import type { MomentoLiturgico, PaginaDeMusicas } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { MomentoApi } from '../momento/momento-api';
import { umaMusica, umaPagina, umMinisterio, umRecurso } from '../testes';
import { type FiltrosDeMusicas, MusicaApi } from './musica-api';
import { MusicasPage } from './musicas-page';

interface Consulta {
  filtros: FiltrosDeMusicas;
  pagina: number;
}

describe('MusicasPage', () => {
  let recurso: ReturnType<typeof umRecurso<PaginaDeMusicas>>;
  let consulta: Signal<Consulta>;
  const api = {
    pagina: vi.fn((c: Signal<Consulta>) => {
      consulta = c;
      return recurso;
    }),
  };
  const momentos = umRecurso<MomentoLiturgico[]>([
    { id: 4, nome: 'Comunhão', ordem: 9, ativo: true },
  ]);
  const folha = { open: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    recurso = umRecurso<PaginaDeMusicas>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: MusicaApi, useValue: api },
        { provide: MomentoApi, useValue: { lista: () => momentos } },
        { provide: MatBottomSheet, useValue: folha },
      ],
    });
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio());
  });

  async function abrirTela() {
    const fixture = TestBed.createComponent(MusicasPage);
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  const botao = (tela: HTMLElement, texto: string) =>
    [...tela.querySelectorAll('button')].find((b) => b.textContent?.includes(texto));

  it('mostra artista e tom de cada musica e marca as desativadas', async () => {
    recurso.value.set(
      umaPagina([
        umaMusica(),
        umaMusica({ id: 4, titulo: 'Santo', artista: null, tomOriginal: null, ativa: false }),
      ]),
    );
    const { tela } = await abrirTela();

    expect(consulta()).toEqual({ filtros: { busca: undefined }, pagina: 0 });
    expect(tela.textContent).toContain('Franz Gruber · Tom G');
    expect(tela.textContent).toContain('Desativada');
    expect(tela.textContent).toContain('2 músicas');
  });

  it('soma a proxima pagina ao carregar mais', async () => {
    recurso.value.set(umaPagina([umaMusica({ id: 1, titulo: 'A' })], { totalPaginas: 2 }));
    const { tela, fixture } = await abrirTela();

    botao(tela, 'Carregar mais')!.click();
    expect(consulta().pagina).toBe(1);
    recurso.value.set(
      umaPagina([umaMusica({ id: 2, titulo: 'B' })], { pagina: 1, totalPaginas: 2 }),
    );
    await fixture.whenStable();

    const titulos = [...tela.querySelectorAll('[matListItemTitle]')].map((e) => e.textContent);
    expect(titulos).toEqual(['A', 'B']);
  });

  it('aplica o momento e as desativadas da folha e mostra as etiquetas', async () => {
    recurso.value.set(umaPagina([]));
    folha.open.mockReturnValue({ afterDismissed: () => of({ momentoId: 4, ativa: false }) });
    const { tela, fixture } = await abrirTela();

    botao(tela, 'Filtros')!.click();
    await fixture.whenStable();

    expect(consulta()).toEqual({
      filtros: { momentoId: 4, ativa: false, busca: undefined },
      pagina: 0,
    });
    expect(tela.querySelector('[aria-label="Tirar o filtro Comunhão"]')).not.toBeNull();
    expect(tela.querySelector('[aria-label="Tirar o filtro Desativadas"]')).not.toBeNull();
  });

  it('ministerio inativo desabilita o botao de nova musica', async () => {
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ status: 'INATIVO' }));
    recurso.value.set(umaPagina([]));
    const { tela } = await abrirTela();

    expect(botao(tela, 'Nova música')?.disabled).toBe(true);
  });
});
