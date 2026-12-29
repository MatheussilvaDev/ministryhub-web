import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { umaEscala, umaPagina } from '../testes';
import { EscalaApi, type FiltrosDeEscalas } from './escala-api';

/** Deixa a primeira resposta chegar a quem espera por ela antes de conferir a próxima chamada. */
const umaVolta = () => new Promise((resolve) => setTimeout(resolve));

describe('EscalaApi', () => {
  let api: EscalaApi;
  let servidor: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(EscalaApi);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('busca a pagina so com os filtros preenchidos', () => {
    const consulta = signal<{ filtros: FiltrosDeEscalas; pagina: number }>({
      filtros: {},
      pagina: 0,
    });
    TestBed.runInInjectionContext(() => api.pagina(consulta));
    TestBed.inject(ApplicationRef).tick();
    servidor.expectOne('/api/v1/escalas?page=0&size=20').flush(umaPagina([]));

    consulta.set({
      filtros: { de: '2026-12-01', ate: '2026-12-31', status: 'PUBLICADA', ministeriadoId: 5 },
      pagina: 1,
    });
    TestBed.inject(ApplicationRef).tick();
    servidor
      .expectOne(
        '/api/v1/escalas?page=1&size=20&de=2026-12-01&ate=2026-12-31&status=PUBLICADA&ministeriadoId=5',
      )
      .flush(umaPagina([]));
  });

  async function confere(
    chamada: Promise<unknown>,
    metodo: string,
    url: string,
    corpo: unknown,
  ): Promise<void> {
    const requisicao = servidor.expectOne({ method: metodo, url });
    expect(requisicao.request.body).toEqual(corpo);
    requisicao.flush(metodo === 'DELETE' ? null : umaEscala());
    await chamada;
  }

  it('completas busca o detalhe de todas, inclusive as canceladas', async () => {
    const resposta = api.completas('2026-12-01', '2026-12-31');
    servidor
      .expectOne('/api/v1/escalas?de=2026-12-01&ate=2026-12-31&page=0&size=100')
      .flush(umaPagina([umaEscala({ id: 20 }), umaEscala({ id: 21, status: 'CANCELADA' })]));
    await umaVolta();
    servidor.expectOne('/api/v1/escalas/20').flush(umaEscala({ id: 20 }));
    servidor.expectOne('/api/v1/escalas/21').flush(umaEscala({ id: 21 }));

    expect((await resposta).map((escala) => escala.id)).toEqual([20, 21]);
  });

  it('agenda busca a lista do periodo e o detalhe de cada escala nao cancelada', async () => {
    const resposta = api.agenda('2026-12-13', '2026-12-20');
    servidor.expectOne('/api/v1/escalas?de=2026-12-13&ate=2026-12-20&page=0&size=100').flush(
      umaPagina([
        { id: 1, titulo: 'A', inicio: '', fim: '', status: 'PUBLICADA' },
        { id: 2, titulo: 'B', inicio: '', fim: '', status: 'CANCELADA' },
      ]),
    );
    await umaVolta();
    servidor.expectOne('/api/v1/escalas/1').flush(umaEscala({ id: 1 }));

    expect((await resposta).map((escala) => escala.id)).toEqual([1]);
  });

  it('manda cada escrita para a rota certa', async () => {
    const dados = {
      titulo: 'Missa',
      inicio: '2026-12-13T19:00:00-03:00',
      fim: '2026-12-13T21:00:00-03:00',
      local: null,
      observacoes: null,
    };
    await confere(api.criar(dados), 'POST', '/api/v1/escalas', dados);
    await confere(api.alterar(20, dados), 'PUT', '/api/v1/escalas/20', dados);
    await confere(api.excluir(20), 'DELETE', '/api/v1/escalas/20', null);
    await confere(api.publicar(20), 'POST', '/api/v1/escalas/20/publicar', null);
    await confere(api.cancelar(20), 'POST', '/api/v1/escalas/20/cancelar', null);
    await confere(api.adicionarIntegrante(20, 5, [2]), 'POST', '/api/v1/escalas/20/integrantes', {
      ministeriadoId: 5,
      funcaoIds: [2],
    });
    await confere(
      api.alterarIntegrante(20, 11, [2, 3]),
      'PUT',
      '/api/v1/escalas/20/integrantes/11',
      {
        funcaoIds: [2, 3],
      },
    );
    await confere(
      api.removerIntegrante(20, 11),
      'DELETE',
      '/api/v1/escalas/20/integrantes/11',
      null,
    );
    await confere(
      api.registrarConfirmacao(20, 11, 'RECUSADO', 'Viagem'),
      'PATCH',
      '/api/v1/escalas/20/integrantes/11/confirmacao',
      { status: 'RECUSADO', motivo: 'Viagem' },
    );
    const musicas = [{ musicaId: 3, temaId: null, tom: null, vocalistaId: null }];
    await confere(api.definirMusicas(20, musicas), 'PUT', '/api/v1/escalas/20/musicas', musicas);
  });
});
