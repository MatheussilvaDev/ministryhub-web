import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

import type { PaginaDeMinisteriados } from '../api/tipos';
import { MinisteriadoApi } from '../ministeriado/ministeriado-api';
import { ErroApi } from '../shared/erro-api';
import { tocarOpcao, umaMusica, umaPagina, umMinisteriado, umRecurso } from '../testes';
import { MusicaApi } from './musica-api';
import { type DadosDaFolhaDeTom, TomFolha } from './tom-folha';

describe('TomFolha', () => {
  const vozDe = (id: number, nome: string) =>
    umMinisteriado({
      id,
      nome,
      funcoes: [
        { funcaoId: 2, nome: 'Voz', tipo: 'VOZ', funcaoAtiva: true, tipoMinisteriado: 'SERVO' },
      ],
    });
  const ministeriados = umRecurso<PaginaDeMinisteriados>(
    umaPagina([vozDe(8, 'Ana'), vozDe(9, 'Bia'), umMinisteriado({ id: 10, nome: 'Caio' })]),
  );
  const musicaApi = { definirTom: vi.fn() };
  const folha = { dismiss: vi.fn() };

  function abrir(dados: DadosDaFolhaDeTom) {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_BOTTOM_SHEET_DATA, useValue: dados },
        { provide: MatBottomSheetRef, useValue: folha },
        { provide: MusicaApi, useValue: musicaApi },
        { provide: MinisteriadoApi, useValue: { ativos: () => ministeriados } },
      ],
    });
    const fixture = TestBed.createComponent(TomFolha);
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  it('oferece so quem tem voz e ainda nao tem tom nesta musica', async () => {
    const { fixture } = abrir({
      musica: umaMusica(),
      tons: [{ ministeriadoId: 8, nome: 'Ana', tom: 'A' }],
      tom: null,
    });
    await fixture.whenStable();

    const vocalistas = (
      fixture.componentInstance as unknown as { vocalistas: () => { nome: string }[] }
    ).vocalistas();
    expect(vocalistas.map((v) => v.nome)).toEqual(['Bia']);
  });

  it('troca o tom por toque e devolve a musica atualizada', async () => {
    const atualizada = umaMusica({
      tonsVocalistas: [{ ministeriadoId: 8, nome: 'Ana', tom: 'Bb' }],
    });
    musicaApi.definirTom.mockResolvedValue(atualizada);
    const { fixture, tela } = abrir({
      musica: umaMusica(),
      tons: [],
      tom: { ministeriadoId: 8, nome: 'Ana', tom: 'A' },
    });
    await fixture.whenStable();

    tocarOpcao(tela, 'B');
    await fixture.whenStable();
    tocarOpcao(tela, 'bemol');
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(musicaApi.definirTom).toHaveBeenCalledWith(3, 8, 'Bb');
    expect(folha.dismiss).toHaveBeenCalledWith({ acao: 'salvo', musica: atualizada });
  });

  it('mostra a mensagem do backend e nao fecha', async () => {
    musicaApi.definirTom.mockRejectedValue(
      new ErroApi(409, 'Este ministeriado não tem função de voz.'),
    );
    const { fixture, tela } = abrir({
      musica: umaMusica(),
      tons: [],
      tom: { ministeriadoId: 8, nome: 'Ana', tom: 'A' },
    });
    await fixture.whenStable();

    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(tela.textContent).toContain('Este ministeriado não tem função de voz.');
    expect(folha.dismiss).not.toHaveBeenCalled();
  });

  it('numa musica nova, devolve o tom escolhido sem chamar a API', async () => {
    const { fixture, tela } = abrir({ musica: null, tons: [], tom: null });
    await fixture.whenStable();

    tocarOpcao(tela, 'Bia');
    tocarOpcao(tela.querySelector('app-seletor-de-tom')!, 'D');
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(musicaApi.definirTom).not.toHaveBeenCalled();
    expect(folha.dismiss).toHaveBeenCalledWith({
      acao: 'definido',
      tom: { ministeriadoId: 9, nome: 'Bia', tom: 'D' },
    });
  });

  it('sem vocalista e sem tom, mostra o que falta', async () => {
    const { fixture, tela } = abrir({ musica: null, tons: [], tom: null });
    await fixture.whenStable();

    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(tela.textContent).toContain('Escolha o vocalista.');
    expect(tela.textContent).toContain('Escolha o tom.');
    expect(folha.dismiss).not.toHaveBeenCalled();
  });
});
