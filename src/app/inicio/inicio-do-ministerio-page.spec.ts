import { DATE_PIPE_DEFAULT_OPTIONS, registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { MinisterioAtual } from '../core/ministerio-atual';
import { EscalaApi } from '../escala/escala-api';
import { ErroApi } from '../shared/erro-api';
import { umaEscala, umMinisterio } from '../testes';
import { InicioDoMinisterioPage } from './inicio-do-ministerio-page';

registerLocaleData(localePt);

describe('InicioDoMinisterioPage', () => {
  const api = { agenda: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-13T10:00:00-03:00'));
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        { provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { timezone: '-0300' } },
        { provide: EscalaApi, useValue: api },
      ],
    });
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ nome: 'Maranathá' }));
  });

  afterEach(() => vi.useRealTimers());

  async function abrir() {
    const fixture = TestBed.createComponent(InicioDoMinisterioPage);
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const secao = (tela: HTMLElement, titulo: string) =>
    [...tela.querySelectorAll('section')].find(
      (s) => s.querySelector('h2')?.textContent?.trim() === titulo,
    );

  it('cumprimenta com o nome do ministerio e busca hoje e os proximos 7 dias', async () => {
    api.agenda.mockResolvedValue([]);
    const tela = await abrir();

    expect(tela.querySelector('h1')?.textContent).toContain('Olá!');
    expect(tela.textContent).toContain('Maranathá');
    expect(api.agenda).toHaveBeenCalledWith('2026-12-13', '2026-12-20');
    expect(tela.textContent).toContain('Nenhuma escala hoje.');
    expect(tela.textContent).toContain('Nenhuma escala nos próximos dias.');
  });

  it('separa as escalas de hoje das dos proximos dias e mostra os avisos', async () => {
    api.agenda.mockResolvedValue([
      umaEscala({ id: 1, titulo: 'Missa das 19h' }),
      umaEscala({
        id: 2,
        titulo: 'Adoração',
        inicio: '2026-12-15T20:00:00-03:00',
        fim: '2026-12-15T21:00:00-03:00',
        avisos: [{ tipo: 'INTEGRANTE_RECUSOU', mensagem: 'Ana recusou: viagem.' }],
      }),
    ]);
    const tela = await abrir();

    expect(secao(tela, 'Hoje')?.textContent).toContain('Missa das 19h');
    expect(secao(tela, 'Hoje')?.textContent).not.toContain('Adoração');
    expect(secao(tela, 'Próximos dias')?.textContent).toContain('Adoração');
    const avisos = secao(tela, 'Avisos');
    expect(avisos?.textContent).toContain('Ana recusou: viagem.');
    expect(avisos?.querySelector('a')?.getAttribute('href')).toContain('/escalas/2');
  });

  it('sem avisos, nao mostra a secao', async () => {
    api.agenda.mockResolvedValue([umaEscala({ inicio: '2026-12-13T19:00:00-03:00' })]);
    const tela = await abrir();

    expect(secao(tela, 'Avisos')).toBeUndefined();
  });

  it('mostra a mensagem do backend e tenta de novo', async () => {
    api.agenda.mockRejectedValueOnce(new ErroApi(0, 'Não foi possível falar com o servidor.'));
    api.agenda.mockResolvedValueOnce([]);
    const tela = await abrir();

    expect(tela.textContent).toContain('Não foi possível falar com o servidor.');
    [...tela.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Tentar de novo'))!
      .click();
    expect(api.agenda).toHaveBeenCalledTimes(2);
  });
});
