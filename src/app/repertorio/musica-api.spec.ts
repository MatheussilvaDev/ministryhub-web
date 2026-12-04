import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { SalvarMusica } from '../api/tipos';
import { umaMusica, umaPagina } from '../testes';
import { type FiltrosDeMusicas, MusicaApi } from './musica-api';

describe('MusicaApi', () => {
  let api: MusicaApi;
  let servidor: HttpTestingController;
  const tick = () => TestBed.inject(ApplicationRef).tick();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(MusicaApi);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('busca a pagina com tamanho e so os filtros preenchidos', () => {
    const consulta = signal<{ filtros: FiltrosDeMusicas; pagina: number }>({
      filtros: { busca: '', momentoId: undefined },
      pagina: 0,
    });
    TestBed.runInInjectionContext(() => api.pagina(consulta));
    tick();
    servidor.expectOne('/api/v1/musicas?page=0&size=20').flush(umaPagina([umaMusica()]));

    consulta.set({ filtros: { busca: 'paz', momentoId: 4, ativa: false }, pagina: 2 });
    tick();
    servidor
      .expectOne('/api/v1/musicas?page=2&size=20&busca=paz&momentoId=4&ativa=false')
      .flush(umaPagina([]));
  });

  it('busca o historico paginado so quando ha musica', () => {
    const consulta = signal<{ id: number; pagina: number } | undefined>(undefined);
    TestBed.runInInjectionContext(() => api.execucoes(consulta));
    tick();
    servidor.expectNone(() => true);

    consulta.set({ id: 3, pagina: 1 });
    tick();
    servidor.expectOne('/api/v1/musicas/3/execucoes?page=1&size=20').flush(umaPagina([]));
  });

  const dados: SalvarMusica = {
    titulo: 'Noite de Paz',
    artista: null,
    tomOriginal: 'G',
    linkCifra: null,
    linkReferencia: null,
    momentoIds: [4],
    observacoes: null,
  };

  it('cria com POST e altera com PUT', async () => {
    const criada = api.criar(dados);
    const post = servidor.expectOne({ method: 'POST', url: '/api/v1/musicas' });
    expect(post.request.body).toEqual(dados);
    post.flush(umaMusica());
    await criada;

    const alterada = api.alterar(3, dados);
    const put = servidor.expectOne({ method: 'PUT', url: '/api/v1/musicas/3' });
    expect(put.request.body).toEqual(dados);
    put.flush(umaMusica());
    await alterada;
  });

  it('desativa com PATCH e exclui com DELETE', async () => {
    const desativada = api.alterarStatus(3, false);
    const patch = servidor.expectOne({ method: 'PATCH', url: '/api/v1/musicas/3/status' });
    expect(patch.request.body).toEqual({ ativa: false });
    patch.flush(umaMusica({ ativa: false }));
    await desativada;

    const excluida = api.excluir(3);
    servidor
      .expectOne({ method: 'DELETE', url: '/api/v1/musicas/3' })
      .flush(null, { status: 204, statusText: 'No Content' });
    await excluida;
  });

  it('define o tom com PUT e remove com DELETE', async () => {
    const definido = api.definirTom(3, 8, 'A');
    const put = servidor.expectOne({ method: 'PUT', url: '/api/v1/musicas/3/tons/8' });
    expect(put.request.body).toEqual({ tom: 'A' });
    put.flush(umaMusica());
    await definido;

    const removido = api.removerTom(3, 8);
    servidor
      .expectOne({ method: 'DELETE', url: '/api/v1/musicas/3/tons/8' })
      .flush(null, { status: 204, statusText: 'No Content' });
    await removido;
  });
});
