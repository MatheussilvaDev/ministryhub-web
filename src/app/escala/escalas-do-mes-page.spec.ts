import { DATE_PIPE_DEFAULT_OPTIONS, registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { MinisterioAtual } from '../core/ministerio-atual';
import { FuncaoApi } from '../funcao/funcao-api';
import { MinisteriadoApi } from '../ministeriado/ministeriado-api';
import { Avisos } from '../shared/avisos';
import { Confirmacao } from '../shared/confirmacao';
import {
  umIntegrante,
  umMinisteriado,
  umMinisterio,
  umRecurso,
  umaEscala,
  umaFuncao,
  umaPagina,
} from '../testes';
import { EscalaApi } from './escala-api';
import { EscalasDoMesPage } from './escalas-do-mes-page';
import { FuncaoNoDiaFolha } from './funcao-no-dia-folha';
import { PadraoDosDomingosFolha } from './padrao-dos-domingos-folha';

registerLocaleData(localePt);

describe('EscalasDoMesPage', () => {
  const api = { completas: vi.fn(), resumos: vi.fn(), publicar: vi.fn() };
  const folha = { open: vi.fn() };
  const confirmacao = { perguntar: vi.fn() };
  const violao = { id: 1, nome: 'Violão', tipo: 'INSTRUMENTO', tipoMinisteriado: 'SERVO' } as const;
  const doDia3 = umaEscala({
    id: 30,
    titulo: 'Grupo de jovens',
    inicio: '2027-01-03T19:00:00-03:00',
    fim: '2027-01-03T21:00:00-03:00',
    integrantes: [umIntegrante({ funcoes: [violao] })],
  });

  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-29T15:00:00Z') });
    localStorage.clear();
    api.completas.mockResolvedValue([]);
    api.resumos.mockResolvedValue([]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        { provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { timezone: '-0300' } },
        { provide: EscalaApi, useValue: api },
        { provide: FuncaoApi, useValue: { lista: () => umRecurso([umaFuncao()]) } },
        {
          provide: MinisteriadoApi,
          useValue: { ativos: () => umRecurso(umaPagina([umMinisteriado()])) },
        },
        { provide: Avisos, useValue: { sucesso: vi.fn(), erro: vi.fn() } },
        { provide: Confirmacao, useValue: confirmacao },
        { provide: MatBottomSheet, useValue: folha },
      ],
    });
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio());
  });

  afterEach(() => vi.useRealTimers());

  async function abrirTela() {
    const fixture = TestBed.createComponent(EscalasDoMesPage);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      tela,
      dias: () => [...tela.querySelectorAll<HTMLElement>('.dias > li')],
    };
  }

  it('no fim de dezembro abre janeiro com os domingos ja preenchidos', async () => {
    const { tela, dias } = await abrirTela();

    expect(api.completas).toHaveBeenCalledWith('2027-01-01', '2027-01-31');
    expect(tela.querySelector('.mes h2')?.textContent).toBe('janeiro de 2027');
    expect(dias().map((dia) => dia.querySelector('.data')?.textContent)).toEqual([
      'dom., 3/01',
      'dom., 10/01',
      'dom., 17/01',
      'dom., 24/01',
      'dom., 31/01',
    ]);
    expect(dias()[0].textContent).toContain('Sem escala');
  });

  it('escala num domingo vazio com o padrao e mostra o rascunho', async () => {
    api.resumos.mockResolvedValue([umaEscala({ titulo: 'Missa' })]);
    folha.open.mockReturnValue({ afterDismissed: () => of(doDia3) });
    const { fixture, dias } = await abrirTela();

    dias()[0].querySelector<HTMLElement>('.funcoes button')!.click();
    await fixture.whenStable();

    const [componente, { data }] = folha.open.mock.calls[0];
    expect(componente).toBe(FuncaoNoDiaFolha);
    expect(data.quando).toBe('domingo, 3 de janeiro');
    expect(data.dia.nova).toMatchObject({
      titulo: 'Grupo de Jovens',
      local: 'COC',
      inicio: '2027-01-03T19:00:00-03:00',
    });
    expect(dias()).toHaveLength(5);
    expect(dias()[0].textContent).toContain('Ana Souza');
    expect(dias()[0].textContent).toContain('Rascunho');
  });

  it('o cartao abre a escala do dia ou uma nova com a data preenchida', async () => {
    api.completas.mockResolvedValue([doDia3]);
    const { dias } = await abrirTela();
    const endereco = (dia: number) =>
      new URL(dias()[dia].querySelector<HTMLAnchorElement>('h3 a')!.href);

    expect(endereco(0).pathname).toMatch(/\/30$/);
    expect(endereco(0).search).toBe('?mes=2027-01');
    expect(endereco(1).pathname).toMatch(/\/nova$/);
    expect(Object.fromEntries(endereco(1).searchParams)).toEqual({
      mes: '2027-01',
      data: '2027-01-10',
      titulo: 'Grupo de Jovens',
      horaInicio: '19:00',
      horaFim: '21:00',
      local: 'COC',
    });
  });

  it('o padrao alterado vale para o proximo domingo criado', async () => {
    const outro = { titulo: 'Vigília', horaInicio: '22:00', horaFim: '23:00', local: '' };
    folha.open.mockReturnValue({ afterDismissed: () => of(outro) });
    const { fixture, tela, dias } = await abrirTela();

    tela.querySelector<HTMLElement>('.padrao button')!.click();
    await fixture.whenStable();

    expect(folha.open.mock.calls[0][0]).toBe(PadraoDosDomingosFolha);
    expect(tela.querySelector('.padrao')?.textContent).toContain('Vigília');
    expect(dias()[0].querySelector<HTMLAnchorElement>('h3 a')!.search).toContain('22:00');
  });

  it('publica so a escala escolhida', async () => {
    const doDia10 = { ...doDia3, id: 31, inicio: '2027-01-10T19:00:00-03:00' };
    api.completas.mockResolvedValue([doDia3, doDia10]);
    api.publicar.mockResolvedValue({ ...doDia3, status: 'PUBLICADA' });
    confirmacao.perguntar.mockResolvedValue(true);
    const { fixture, tela, dias } = await abrirTela();

    tela.querySelector<HTMLElement>('button[aria-label="Publicar domingo, 3 de janeiro"]')!.click();
    await fixture.whenStable();

    expect(api.publicar).toHaveBeenCalledExactlyOnceWith(30);
    expect(dias()[0].textContent).toContain('Publicada');
    expect(dias()[1].textContent).toContain('Rascunho');
  });

  it('escala cancelada aparece, mas nao muda', async () => {
    api.completas.mockResolvedValue([{ ...doDia3, status: 'CANCELADA' }]);
    const { dias } = await abrirTela();

    expect(dias()[0].textContent).toContain('Cancelada');
    expect(dias()[0].querySelector<HTMLButtonElement>('.funcoes button')!.disabled).toBe(true);
    expect(dias()[0].textContent).not.toContain('Publicar');
  });
});
