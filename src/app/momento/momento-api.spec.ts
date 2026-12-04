import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { MomentoApi } from './momento-api';

describe('MomentoApi', () => {
  let api: MomentoApi;
  let servidor: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(MomentoApi);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('lista com o filtro de ativos', () => {
    TestBed.runInInjectionContext(() => api.lista(signal(true)));
    TestBed.inject(ApplicationRef).tick();

    servidor.expectOne('/api/v1/momentos?ativo=true').flush([]);
  });

  it('cria e altera com nome e ordem', async () => {
    const criacao = api.criar('Hino Mariano', 14);
    const post = servidor.expectOne({ method: 'POST', url: '/api/v1/momentos' });
    expect(post.request.body).toEqual({ nome: 'Hino Mariano', ordem: 14 });
    post.flush({ id: 1, nome: 'Hino Mariano', ordem: 14, ativo: true });
    await criacao;

    const alteracao = api.alterar(1, 'Hino', 15);
    const put = servidor.expectOne({ method: 'PUT', url: '/api/v1/momentos/1' });
    expect(put.request.body).toEqual({ nome: 'Hino', ordem: 15 });
    put.flush({ id: 1, nome: 'Hino', ordem: 15, ativo: true });
    await alteracao;
  });

  it('ativa com PATCH e exclui com DELETE', async () => {
    const ativacao = api.alterarStatus(1, true);
    const patch = servidor.expectOne({ method: 'PATCH', url: '/api/v1/momentos/1/status' });
    expect(patch.request.body).toEqual({ ativo: true });
    patch.flush({ id: 1, nome: 'Hino', ordem: 15, ativo: true });
    await ativacao;

    const exclusao = api.excluir(1);
    servidor.expectOne({ method: 'DELETE', url: '/api/v1/momentos/1' }).flush(null);
    await exclusao;
  });
});
