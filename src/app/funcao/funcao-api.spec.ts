import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { umaFuncao } from '../testes';
import { FuncaoApi } from './funcao-api';

describe('FuncaoApi', () => {
  let api: FuncaoApi;
  let servidor: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(FuncaoApi);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  it('lista com o filtro de ativas e busca de novo quando ele muda', async () => {
    const ativa = signal<boolean | undefined>(true);
    const lista = TestBed.runInInjectionContext(() => api.lista(ativa));
    TestBed.inject(ApplicationRef).tick();

    servidor.expectOne('/api/v1/funcoes?ativa=true').flush([umaFuncao()]);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(lista.value()).toEqual([umaFuncao()]);

    ativa.set(undefined);
    TestBed.inject(ApplicationRef).tick();
    servidor.expectOne('/api/v1/funcoes').flush([]);
  });

  it('cria com POST', async () => {
    const resposta = api.criar('Flauta', 'INSTRUMENTO');

    const requisicao = servidor.expectOne({ method: 'POST', url: '/api/v1/funcoes' });
    expect(requisicao.request.body).toEqual({ nome: 'Flauta', tipo: 'INSTRUMENTO' });
    requisicao.flush(umaFuncao({ nome: 'Flauta' }));
    await resposta;
  });

  it('altera com PUT', async () => {
    const resposta = api.alterar(3, 'Voz', 'VOZ');

    const requisicao = servidor.expectOne({ method: 'PUT', url: '/api/v1/funcoes/3' });
    expect(requisicao.request.body).toEqual({ nome: 'Voz', tipo: 'VOZ' });
    requisicao.flush(umaFuncao());
    await resposta;
  });

  it('desativa com PATCH', async () => {
    const resposta = api.alterarStatus(3, false);

    const requisicao = servidor.expectOne({ method: 'PATCH', url: '/api/v1/funcoes/3/status' });
    expect(requisicao.request.body).toEqual({ ativa: false });
    requisicao.flush(umaFuncao({ ativa: false }));
    await resposta;
  });

  it('exclui com DELETE', async () => {
    const resposta = api.excluir(3);

    servidor.expectOne({ method: 'DELETE', url: '/api/v1/funcoes/3' }).flush(null);
    await resposta;
  });
});
