import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { ErroApi } from '../shared/erro-api';
import { umMinisterio } from '../testes';
import { erroInterceptor } from './erro.interceptor';
import { MinisterioAtual } from './ministerio-atual';
import {
  CABECALHO_MINISTERIO,
  ehRotaPorMinisterio,
  ministerioInterceptor,
} from './ministerio.interceptor';

describe('interceptors', () => {
  let http: HttpClient;
  let servidor: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([ministerioInterceptor, erroInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    servidor = TestBed.inject(HttpTestingController);
  });

  afterEach(() => servidor.verify());

  describe('ministerioInterceptor', () => {
    it('poe o cabecalho nas rotas por ministerio', () => {
      TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ id: 7 }));

      http.get('/api/v1/funcoes').subscribe();

      expect(servidor.expectOne('/api/v1/funcoes').request.headers.get(CABECALHO_MINISTERIO)).toBe(
        '7',
      );
    });

    it('nao poe o cabecalho nas rotas de ministerio', () => {
      TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ id: 7 }));

      http.get('/api/v1/ministerios/7').subscribe();

      expect(
        servidor.expectOne('/api/v1/ministerios/7').request.headers.has(CABECALHO_MINISTERIO),
      ).toBe(false);
    });

    it('nao poe o cabecalho sem ministerio escolhido', () => {
      http.get('/api/v1/funcoes').subscribe();

      expect(servidor.expectOne('/api/v1/funcoes').request.headers.has(CABECALHO_MINISTERIO)).toBe(
        false,
      );
    });

    it.each([
      ['/api/v1/funcoes', true],
      ['/api/v1/escalas/3/publicar', true],
      ['/api/v1/ministerios', false],
      ['/api/v1/ministerios/3/status', false],
      ['/api/v1/ministeriados', true],
      ['/outra-coisa', false],
    ])('%s e rota por ministerio: %s', (url, esperado) => {
      expect(ehRotaPorMinisterio(url)).toBe(esperado);
    });
  });

  describe('erroInterceptor', () => {
    it('transforma a falha HTTP em ErroApi com a mensagem do backend', async () => {
      const resposta = firstValueFrom(http.get('/api/v1/funcoes/9'));

      servidor
        .expectOne('/api/v1/funcoes/9')
        .flush({ detail: 'Função não encontrada.' }, { status: 404, statusText: 'Not Found' });

      await expect(resposta).rejects.toEqual(new ErroApi(404, 'Função não encontrada.'));
    });
  });
});
