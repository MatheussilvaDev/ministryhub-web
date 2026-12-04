import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  convertToParamMap,
  Router,
  type RouterStateSnapshot,
  UrlTree,
} from '@angular/router';

import { MinisterioApi } from '../ministerio/ministerio-api';
import { Avisos } from '../shared/avisos';
import { ErroApi } from '../shared/erro-api';
import { umMinisterio } from '../testes';
import { MinisterioAtual } from './ministerio-atual';
import { ministerioGuard } from './ministerio.guard';

describe('ministerioGuard', () => {
  const buscar = vi.fn();
  const erro = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    buscar.mockReset();
    erro.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: MinisterioApi, useValue: { buscar } },
        { provide: Avisos, useValue: { erro } },
      ],
    });
  });

  function ativar(ministerioId: string) {
    const rota = { paramMap: convertToParamMap({ ministerioId }) } as ActivatedRouteSnapshot;
    return TestBed.runInInjectionContext(() => ministerioGuard(rota, {} as RouterStateSnapshot));
  }

  function urlDe(resultado: unknown): string {
    return TestBed.inject(Router).serializeUrl(resultado as UrlTree);
  }

  it('carrega o ministerio do endereco e o escolhe', async () => {
    buscar.mockResolvedValue(umMinisterio({ id: 7 }));

    expect(await ativar('7')).toBe(true);
    expect(TestBed.inject(MinisterioAtual).atual()?.id).toBe(7);
  });

  it('nao busca de novo o ministerio ja escolhido', async () => {
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ id: 7 }));

    expect(await ativar('7')).toBe(true);
    expect(buscar).not.toHaveBeenCalled();
  });

  it('volta para o inicio e esquece um ministerio que nao existe', async () => {
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ id: 7 }));
    TestBed.inject(MinisterioAtual).sair();
    buscar.mockRejectedValue(new ErroApi(404, 'Ministério não encontrado.'));

    expect(urlDe(await ativar('7'))).toBe('/');
    expect(TestBed.inject(MinisterioAtual).usados()).toEqual([]);
    expect(erro).toHaveBeenCalledWith(new ErroApi(404, 'Ministério não encontrado.'));
  });

  it.each(['abc', '0', '-1', '1.5'])(
    'volta para o inicio com o codigo invalido %s',
    async (codigo) => {
      expect(urlDe(await ativar(codigo))).toBe('/');
      expect(buscar).not.toHaveBeenCalled();
    },
  );
});
