import { type Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import type { Tema, PaginaDeMusicas } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { TemaApi } from '../tema/tema-api';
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
  const temas = umRecurso<Tema[]>([{ id: 4, nome: 'Conversão', ordem: 9, ativo: true }]);
  const folha = { open: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    recurso = umRecurso<PaginaDeMusicas>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: MusicaApi, useValue: api },
        { provide: TemaApi, useValue: { lista: () => temas } },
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

  it('mostra cada musica num cartao com artista, tom e temas e marca as desativadas', async () => {
    recurso.value.set(
      umaPagina([
        umaMusica({ temas: [{ id: 4, nome: 'Conversão' }] }),
        umaMusica({ id: 4, titulo: 'Santo', artista: null, tomOriginal: null, ativa: false }),
      ]),
    );
    const { tela } = await abrirTela();

    expect(consulta()).toEqual({ filtros: { busca: undefined }, pagina: 0 });
    const cartoes = [...tela.querySelectorAll('.musicas a')];
    expect(cartoes).toHaveLength(2);
    expect(cartoes[0].querySelector('.artista')?.textContent).toBe('Franz Gruber');
    expect(cartoes[0].querySelector('.tom')?.textContent).toBe('Tom G');
    expect(cartoes[0].querySelector('.tema')?.textContent).toBe('Conversão');
    expect(cartoes[1].textContent).toContain('Desativada');
    expect(tela.querySelector('.sobretitulo')?.textContent).toContain('2 músicas');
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

    const titulos = [...tela.querySelectorAll('.musicas .titulo')].map((e) => e.textContent);
    expect(titulos).toEqual(['A', 'B']);
  });

  it('aplica os filtros da folha e volta para a primeira pagina', async () => {
    recurso.value.set(umaPagina([umaMusica()], { totalPaginas: 3 }));
    folha.open.mockReturnValue({ afterDismissed: () => of({ temaId: 4, ativa: false }) });
    const { tela, fixture } = await abrirTela();
    botao(tela, 'Carregar mais')!.click();

    botao(tela, 'Filtros')!.click();
    await fixture.whenStable();

    expect(folha.open.mock.calls[0][1]).toEqual({ data: { filtros: {}, temas: temas.value() } });
    expect(consulta()).toEqual({
      filtros: { temaId: 4, ativa: false, busca: undefined },
      pagina: 0,
    });
    const etiquetas = tela.querySelector('mat-chip-set')!.textContent;
    expect(etiquetas).toContain('Conversão');
    expect(etiquetas).toContain('Desativadas');
  });

  it('fechar a folha sem aplicar mantem os filtros', async () => {
    recurso.value.set(umaPagina([]));
    folha.open.mockReturnValue({ afterDismissed: () => of(undefined) });
    const { tela, fixture } = await abrirTela();

    botao(tela, 'Filtros')!.click();
    await fixture.whenStable();

    expect(consulta().filtros).toEqual({ busca: undefined });
    expect(tela.querySelector('mat-chip-set')).toBeNull();
  });

  it('tira um filtro pela etiqueta e mantem o outro', async () => {
    recurso.value.set(umaPagina([]));
    folha.open.mockReturnValue({ afterDismissed: () => of({ temaId: 4, ativa: false }) });
    const { tela, fixture } = await abrirTela();
    botao(tela, 'Filtros')!.click();
    await fixture.whenStable();

    tela.querySelector<HTMLButtonElement>('[aria-label="Tirar o filtro Conversão"]')!.click();
    await fixture.whenStable();

    expect(consulta().filtros).toEqual({ temaId: undefined, ativa: false, busca: undefined });
  });

  it('ministerio inativo desabilita o botao de nova musica', async () => {
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ status: 'INATIVO' }));
    recurso.value.set(umaPagina([]));
    const { tela } = await abrirTela();

    expect(botao(tela, 'Nova música')?.disabled).toBe(true);
  });
});
