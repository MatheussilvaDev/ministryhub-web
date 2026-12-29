import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

import { ErroApi } from '../shared/erro-api';
import { tocarOpcao, umIntegrante, umMinisteriado, umaEscala } from '../testes';
import { EscalaApi } from './escala-api';
import { type DadosDaFuncaoNoDia, FuncaoNoDiaFolha } from './funcao-no-dia-folha';
import { escalaNova } from './mes';

describe('FuncaoNoDiaFolha', () => {
  const api = {
    criar: vi.fn(),
    buscar: vi.fn(),
    adicionarIntegrante: vi.fn(),
    alterarIntegrante: vi.fn(),
    removerIntegrante: vi.fn(),
  };
  const folha = { dismiss: vi.fn(), disableClose: false };
  const ana = umMinisteriado({ id: 5, nome: 'Ana' });
  const bruno = umMinisteriado({ id: 6, nome: 'Bruno' });
  const nova = escalaNova('2027-01-03', {
    titulo: 'Grupo de jovens',
    horaInicio: '19:00',
    horaFim: '21:00',
    local: '',
  });
  const VIOLAO = { id: 1, nome: 'Violão', tipo: 'INSTRUMENTO', tipoMinisteriado: 'SERVO' } as const;
  const VOZ = { id: 2, nome: 'Voz', tipo: 'VOZ', tipoMinisteriado: 'SERVO' } as const;

  async function abrir(dados: Partial<DadosDaFuncaoNoDia>) {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_BOTTOM_SHEET_DATA,
          useValue: {
            funcao: { id: 1, nome: 'Violão' },
            dia: { escala: null, nova },
            quando: 'domingo, 3 de janeiro',
            ministeriados: [ana, bruno],
            noMes: new Map([[6, 2]]),
            ...dados,
          } satisfies DadosDaFuncaoNoDia,
        },
        { provide: MatBottomSheetRef, useValue: folha },
        { provide: EscalaApi, useValue: api },
      ],
    });
    const fixture = TestBed.createComponent(FuncaoNoDiaFolha);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    const salvar = async () => {
      tela.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    return { tela, salvar };
  }

  it('num domingo vazio cria o rascunho e escala cada pessoa marcada', async () => {
    const { tela, salvar } = await abrir({});
    const vazia = umaEscala({ id: 30 });
    const comAna = umaEscala({
      id: 30,
      integrantes: [umIntegrante({ id: 1, ministeriadoId: 5, funcoes: [VIOLAO] })],
    });
    api.criar.mockResolvedValue(vazia);
    api.adicionarIntegrante.mockResolvedValue(comAna);

    expect(tela.textContent).toContain('2 escalas no mês');
    tocarOpcao(tela, 'Ana');
    tocarOpcao(tela, 'Bruno');
    await salvar();

    expect(api.criar).toHaveBeenCalledExactlyOnceWith(nova);
    expect(api.adicionarIntegrante.mock.calls).toEqual([
      [30, 5, [1]],
      [30, 6, [1]],
    ]);
    expect(folha.dismiss).toHaveBeenCalledWith(comAna);
  });

  it('salvar sem marcar ninguem nao cria a escala', async () => {
    const { salvar } = await abrir({});
    await salvar();
    expect(api.criar).not.toHaveBeenCalled();
    expect(folha.dismiss).toHaveBeenCalledWith(undefined);
  });

  it('quem ja esta na escala ganha ou perde so esta funcao', async () => {
    const escala = umaEscala({
      integrantes: [
        umIntegrante({ id: 11, ministeriadoId: 5, funcoes: [VIOLAO, VOZ] }),
        umIntegrante({ id: 12, ministeriadoId: 6, funcoes: [VOZ] }),
      ],
    });
    const { tela, salvar } = await abrir({ dia: { escala } });
    api.alterarIntegrante.mockResolvedValue(escala);
    expect(tela.textContent).toContain('Também em Voz');

    tocarOpcao(tela, 'Ana');
    tocarOpcao(tela, 'Bruno');
    await salvar();

    expect(api.alterarIntegrante.mock.calls).toEqual([
      [20, 11, [2]],
      [20, 12, [2, 1]],
    ]);
    expect(api.removerIntegrante).not.toHaveBeenCalled();
  });

  it('quem so tinha esta funcao sai da escala', async () => {
    const escala = umaEscala({
      integrantes: [umIntegrante({ id: 11, ministeriadoId: 5, funcoes: [VIOLAO] })],
    });
    const depois = umaEscala();
    const { tela, salvar } = await abrir({ dia: { escala } });
    api.buscar.mockResolvedValue(depois);

    tocarOpcao(tela, 'Ana');
    await salvar();

    expect(api.removerIntegrante).toHaveBeenCalledWith(20, 11);
    expect(folha.dismiss).toHaveBeenCalledWith(depois);
  });

  it('se uma chamada falha, tentar de novo faz so o que falta', async () => {
    const { tela, salvar } = await abrir({});
    const comAna = umaEscala({
      integrantes: [umIntegrante({ id: 1, ministeriadoId: 5, funcoes: [VIOLAO] })],
    });
    api.criar.mockResolvedValue(umaEscala());
    api.adicionarIntegrante
      .mockResolvedValueOnce(comAna)
      .mockRejectedValueOnce(new ErroApi(409, 'Não deu.'))
      .mockResolvedValueOnce(comAna);

    tocarOpcao(tela, 'Ana');
    tocarOpcao(tela, 'Bruno');
    await salvar();
    expect(tela.querySelector('[role=alert]')?.textContent).toContain('Não deu.');
    expect(folha.dismiss).not.toHaveBeenCalled();

    await salvar();
    expect(api.criar).toHaveBeenCalledOnce();
    expect(api.adicionarIntegrante.mock.calls.map((chamada) => chamada[1])).toEqual([5, 6, 6]);
    expect(folha.dismiss).toHaveBeenCalledWith(comAna);
  });
});
