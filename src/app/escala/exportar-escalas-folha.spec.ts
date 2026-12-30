import { Clipboard } from '@angular/cdk/clipboard';
import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

import { Avisos } from '../shared/avisos';
import { ErroApi } from '../shared/erro-api';
import { campoPorRotulo, digitar, umIntegrante, umaEscala } from '../testes';
import { EscalaApi } from './escala-api';
import { ExportarEscalasFolha } from './exportar-escalas-folha';

describe('ExportarEscalasFolha', () => {
  const api = { agenda: vi.fn() };
  const folha = { dismiss: vi.fn() };
  const avisos = { sucesso: vi.fn() };
  const areaDeTransferencia = { copy: vi.fn() };
  const TEXTO = '*Escala 13/12*\n*Momento ES*: Mini IDE\n*Voz*: @Ana Souza';

  beforeEach(() => {
    vi.resetAllMocks();
    api.agenda.mockResolvedValue([umaEscala({ integrantes: [umIntegrante()] })]);
    areaDeTransferencia.copy.mockReturnValue(true);
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_BOTTOM_SHEET_DATA, useValue: { mes: '2026-12' } },
        { provide: MatBottomSheetRef, useValue: folha },
        { provide: EscalaApi, useValue: api },
        { provide: Avisos, useValue: avisos },
        { provide: Clipboard, useValue: areaDeTransferencia },
      ],
    });
  });

  async function abrir() {
    const fixture = TestBed.createComponent(ExportarEscalasFolha);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    const copiar = async () => {
      tela.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    const mudar = async (rotulo: string, valor: string) => {
      digitar(tela, rotulo, valor);
      await fixture.whenStable();
    };
    return { tela, copiar, mudar };
  }

  it('comeca com o mes inteiro, avisa dos rascunhos e copia o texto', async () => {
    const { tela, copiar } = await abrir();

    expect(api.agenda).toHaveBeenCalledExactlyOnceWith('2026-12-01', '2026-12-31');
    expect(campoPorRotulo(tela, 'Texto').value).toBe(TEXTO);
    expect(tela.textContent).toContain('1 escala ainda é rascunho.');

    await copiar();
    expect(areaDeTransferencia.copy).toHaveBeenCalledExactlyOnceWith(TEXTO);
    expect(folha.dismiss).toHaveBeenCalled();
    expect(avisos.sucesso).toHaveBeenCalled();
  });

  it('copia o texto como a pessoa ajustou', async () => {
    const { copiar, mudar } = await abrir();
    await mudar('Texto', '*Escala 13/12*\n*Voz*: @Eu');
    await copiar();
    expect(areaDeTransferencia.copy).toHaveBeenCalledWith('*Escala 13/12*\n*Voz*: @Eu');
  });

  it('busca de novo quando o periodo muda e nao busca com periodo invalido', async () => {
    const { tela, mudar } = await abrir();

    await mudar('Data fim', '2026-12-15');
    expect(api.agenda).toHaveBeenLastCalledWith('2026-12-01', '2026-12-15');

    await mudar('Data fim', '2026-11-30');
    expect(tela.textContent).toContain('A data fim precisa ser igual ou depois');
    await mudar('Data fim', '2027-12-31');
    expect(tela.textContent).toContain('Escolha um período de até 3 meses.');
    await mudar('Data fim', '');
    expect(tela.textContent).toContain('Escolha a data início e a data fim.');
    expect(api.agenda).toHaveBeenCalledTimes(2);
    expect(tela.querySelector<HTMLButtonElement>('.botoes button')!.disabled).toBe(true);
  });

  it('sem escalas no periodo, ou com falha, explica e nao deixa copiar', async () => {
    api.agenda.mockResolvedValueOnce([]);
    const { tela, mudar } = await abrir();
    expect(tela.textContent).toContain('Nenhuma escala neste período.');
    expect(tela.querySelector<HTMLButtonElement>('.botoes button')!.disabled).toBe(true);

    api.agenda.mockRejectedValueOnce(new ErroApi(0, 'Não foi possível falar com o servidor.'));
    await mudar('Data fim', '2026-12-15');
    expect(tela.textContent).toContain('Não foi possível falar com o servidor.');
  });

  it('se o navegador nao copia, a folha continua aberta e avisa', async () => {
    areaDeTransferencia.copy.mockReturnValue(false);
    const { tela, copiar } = await abrir();
    await copiar();
    expect(folha.dismiss).not.toHaveBeenCalled();
    expect(tela.textContent).toContain('Selecione o texto e copie à mão.');
  });
});
