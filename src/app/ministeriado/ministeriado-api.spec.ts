import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import type { SalvarMinisteriado } from '../api/tipos';
import { umaPagina, umMinisteriado } from '../testes';
import { type FiltrosDeMinisteriados, MinisteriadoApi } from './ministeriado-api';

describe('MinisteriadoApi', () => {
  let api: MinisteriadoApi;
  let servidor: HttpTestingController;
  const tick = () => TestBed.inject(ApplicationRef).tick();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(MinisteriadoApi);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('busca a pagina com tamanho e so os filtros preenchidos', async () => {
    const consulta = signal<{ filtros: FiltrosDeMinisteriados; pagina: number }>({
      filtros: { status: 'ATIVO', nome: '', funcaoId: undefined },
      pagina: 0,
    });
    const pagina = TestBed.runInInjectionContext(() => api.pagina(consulta));
    tick();

    servidor
      .expectOne('/api/v1/ministeriados?page=0&size=20&status=ATIVO')
      .flush(umaPagina([umMinisteriado()]));
    await TestBed.inject(ApplicationRef).whenStable();
    expect(pagina.value()?.conteudo).toEqual([umMinisteriado()]);

    consulta.set({ filtros: { nome: 'ana', funcaoId: 3, tipo: 'PREPARACAO' }, pagina: 1 });
    tick();
    servidor
      .expectOne('/api/v1/ministeriados?page=1&size=20&nome=ana&funcaoId=3&tipo=PREPARACAO')
      .flush(umaPagina([]));
  });

  it('busca o detalhe so quando ha id', () => {
    const id = signal<number | undefined>(undefined);
    TestBed.runInInjectionContext(() => api.detalhe(id));
    tick();
    servidor.expectNone(() => true);

    id.set(5);
    tick();
    servidor.expectOne('/api/v1/ministeriados/5').flush(umMinisteriado());
  });

  const dados: SalvarMinisteriado = {
    nome: 'Ana Souza',
    email: 'ana@exemplo.com',
    dataEntrada: null,
    observacoes: null,
    funcoes: [{ funcaoId: 1, tipoMinisteriado: 'SERVO' }],
  };

  it('cria com POST', async () => {
    const resposta = api.criar(dados);

    const requisicao = servidor.expectOne({ method: 'POST', url: '/api/v1/ministeriados' });
    expect(requisicao.request.body).toEqual(dados);
    requisicao.flush(umMinisteriado());
    expect(await resposta).toEqual(umMinisteriado());
  });

  it('altera com PUT', async () => {
    const resposta = api.alterar(5, dados);

    const requisicao = servidor.expectOne({ method: 'PUT', url: '/api/v1/ministeriados/5' });
    expect(requisicao.request.body).toEqual(dados);
    requisicao.flush(umMinisteriado());
    await resposta;
  });

  it('inativa com PATCH', async () => {
    const resposta = api.alterarStatus(5, 'INATIVO');

    const requisicao = servidor.expectOne({
      method: 'PATCH',
      url: '/api/v1/ministeriados/5/status',
    });
    expect(requisicao.request.body).toEqual({ status: 'INATIVO' });
    requisicao.flush(umMinisteriado({ status: 'INATIVO' }));
    await resposta;
  });

  it('exclui com DELETE', async () => {
    const resposta = api.excluir(5);

    servidor
      .expectOne({ method: 'DELETE', url: '/api/v1/ministeriados/5' })
      .flush(null, { status: 204, statusText: 'No Content' });
    await resposta;
  });
});
