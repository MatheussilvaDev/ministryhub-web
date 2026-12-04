import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { umMinisterio } from '../testes';
import { MinisterioApi } from './ministerio-api';

describe('MinisterioApi', () => {
  let api: MinisterioApi;
  let servidor: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(MinisterioApi);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('cria com POST', async () => {
    const resposta = api.criar('Maranathá');

    const requisicao = servidor.expectOne({ method: 'POST', url: '/api/v1/ministerios' });
    expect(requisicao.request.body).toEqual({ nome: 'Maranathá' });
    requisicao.flush(umMinisterio());
    await expect(resposta).resolves.toEqual(umMinisterio());
  });

  it('busca com GET pelo id', async () => {
    const resposta = api.buscar(7);

    servidor.expectOne({ method: 'GET', url: '/api/v1/ministerios/7' }).flush(umMinisterio());
    await expect(resposta).resolves.toEqual(umMinisterio());
  });

  it('renomeia com PUT', async () => {
    const resposta = api.renomear(7, 'Novo');

    const requisicao = servidor.expectOne({ method: 'PUT', url: '/api/v1/ministerios/7' });
    expect(requisicao.request.body).toEqual({ nome: 'Novo' });
    requisicao.flush(umMinisterio({ nome: 'Novo' }));
    await resposta;
  });

  it('altera o status com PATCH', async () => {
    const resposta = api.alterarStatus(7, 'INATIVO');

    const requisicao = servidor.expectOne({ method: 'PATCH', url: '/api/v1/ministerios/7/status' });
    expect(requisicao.request.body).toEqual({ status: 'INATIVO' });
    requisicao.flush(umMinisterio({ status: 'INATIVO' }));
    await resposta;
  });
});
