import { DATE_PIPE_DEFAULT_OPTIONS, registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { Funcao, PaginaDeMinisteriados, PaginaDeMusicas, Tema } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { EscalaApi } from '../escala/escala-api';
import { FuncaoApi } from '../funcao/funcao-api';
import { MinisteriadoApi } from '../ministeriado/ministeriado-api';
import { MusicaApi } from '../repertorio/musica-api';
import { ErroApi } from '../shared/erro-api';
import { TemaApi } from '../tema/tema-api';
import {
  umaEscala,
  umaFuncao,
  umaMusica,
  umaPagina,
  umIntegrante,
  umMinisteriado,
  umMinisterio,
  umRecurso,
} from '../testes';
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
        {
          provide: MinisteriadoApi,
          useValue: {
            ativos: () =>
              umRecurso<PaginaDeMinisteriados>(
                umaPagina([umMinisteriado()], { totalElementos: 18 }),
              ),
          },
        },
        {
          provide: MusicaApi,
          useValue: {
            pagina: () =>
              umRecurso<PaginaDeMusicas>(umaPagina([umaMusica()], { totalElementos: 124 })),
          },
        },
        { provide: FuncaoApi, useValue: { lista: () => umRecurso<Funcao[]>([umaFuncao()]) } },
        {
          provide: TemaApi,
          useValue: {
            lista: () =>
              umRecurso<Tema[]>([
                { id: 1, nome: 'Entrada', ordem: 1, ativo: true },
                { id: 2, nome: 'Final', ordem: 2, ativo: true },
              ]),
          },
        },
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
  const destaque = (tela: HTMLElement) => tela.querySelector<HTMLElement>('.destaque');

  it('mostra a data, busca os proximos 30 dias e, sem escalas, convida a criar uma', async () => {
    api.agenda.mockResolvedValue([]);
    const tela = await abrir();

    expect(tela.querySelector('h1')?.textContent).toContain('Início');
    expect(tela.querySelector('.sobretitulo')?.textContent).toContain('domingo, 13 de dezembro');
    expect(api.agenda).toHaveBeenCalledWith('2026-12-13', '2027-01-12');
    expect(destaque(tela)).toBeNull();
    expect(tela.textContent).toContain('Nenhuma escala nos próximos dias');
    expect(secao(tela, 'Próximas escalas')?.textContent).toContain('Nenhuma outra escala');
    expect(secao(tela, 'Aguardando confirmação')?.textContent).toContain(
      'Todo mundo já respondeu.',
    );
  });

  it('poe a proxima escala em destaque, com as confirmacoes, e as outras na lista', async () => {
    api.agenda.mockResolvedValue([
      umaEscala({
        id: 2,
        titulo: 'Adoração',
        inicio: '2026-12-15T20:00:00-03:00',
        fim: '2026-12-15T21:30:00-03:00',
        avisos: [{ tipo: 'INTEGRANTE_RECUSOU', mensagem: 'Ana recusou: viagem.' }],
      }),
      umaEscala({
        id: 1,
        titulo: 'Missa das 19h',
        musicas: [],
        integrantes: [
          umIntegrante({ id: 1, nome: 'Ana Souza', confirmacao: 'CONFIRMADO' }),
          umIntegrante({ id: 2, nome: 'Bruno Lima', confirmacao: 'CONFIRMADO' }),
          umIntegrante({ id: 3, nome: 'Carla Ribeiro' }),
        ],
      }),
    ]);
    const tela = await abrir();

    const proxima = destaque(tela)!;
    expect(proxima.querySelector('h2')?.textContent).toBe('Missa das 19h');
    expect(proxima.textContent).toContain('Hoje');
    expect(proxima.textContent).toContain('19h às 21h');
    expect(proxima.textContent).toContain('Igreja Matriz');
    expect(proxima.textContent).toContain('2 de 3');
    expect([...proxima.querySelectorAll('.avatar')].map((a) => a.textContent)).toEqual([
      'AS',
      'BL',
      'CR',
    ]);
    expect(proxima.querySelector('a')?.getAttribute('href')).toContain('/escalas/1');

    expect(secao(tela, 'Próximas escalas')?.textContent).toContain('Adoração');
    expect(secao(tela, 'Próximas escalas')?.textContent).not.toContain('Missa das 19h');
    const pendentes = secao(tela, 'Aguardando confirmação')!;
    expect(pendentes.textContent).toContain('Carla Ribeiro');
    expect(pendentes.textContent).toContain('Voz · Missa das 19h');
    expect(pendentes.textContent).not.toContain('Ana Souza');

    const avisos = tela.querySelector('[aria-label="Avisos"]')!;
    expect(avisos.textContent).toContain('Ana recusou: viagem.');
    expect(avisos.querySelector('a')?.getAttribute('href')).toContain('/escalas/2');
  });

  it('a escala que ja aconteceu hoje nao fica em destaque', async () => {
    api.agenda.mockResolvedValue([
      umaEscala({ id: 1, titulo: 'Missa da manhã', realizada: true }),
      umaEscala({ id: 2, titulo: 'Adoração', inicio: '2026-12-15T20:00:00-03:00' }),
    ]);
    const tela = await abrir();

    expect(destaque(tela)?.querySelector('h2')?.textContent).toBe('Adoração');
    expect(destaque(tela)?.textContent).toContain('Daqui a 2 dias');
    expect(tela.textContent).not.toContain('Missa da manhã');
  });

  it('sem avisos, nao mostra a lista de avisos', async () => {
    api.agenda.mockResolvedValue([umaEscala()]);
    const tela = await abrir();

    expect(tela.querySelector('[aria-label="Avisos"]')).toBeNull();
  });

  it('mostra os totais dos cadastros nos atalhos', async () => {
    api.agenda.mockResolvedValue([]);
    const tela = await abrir();

    const atalhos = [...tela.querySelectorAll('.atalhos .numeros')].map((a) => a.textContent);
    expect(atalhos).toEqual([
      '18 ministeriados ativos',
      '124 músicas no repertório',
      '1 função',
      '2 temas',
    ]);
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
