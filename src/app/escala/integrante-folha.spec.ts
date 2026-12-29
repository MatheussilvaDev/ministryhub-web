import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

import { ErroApi } from '../shared/erro-api';
import { digitar, tocarOpcao, umaEscala, umIntegrante, umMinisteriado } from '../testes';
import { EscalaApi } from './escala-api';
import { type DadosDaFolhaDeIntegrante, IntegranteFolha } from './integrante-folha';

describe('IntegranteFolha', () => {
  const api = {
    adicionarIntegrante: vi.fn(),
    alterarIntegrante: vi.fn(),
    registrarConfirmacao: vi.fn(),
  };
  const folha = { dismiss: vi.fn(), disableClose: false };
  const bruno = umMinisteriado({
    id: 6,
    nome: 'Bruno',
    funcoes: [
      {
        funcaoId: 3,
        nome: 'Violão',
        tipo: 'INSTRUMENTO',
        funcaoAtiva: true,
        tipoMinisteriado: 'PREPARACAO',
      },
      {
        funcaoId: 5,
        nome: 'Baixo',
        tipo: 'INSTRUMENTO',
        funcaoAtiva: true,
        tipoMinisteriado: 'SERVO',
      },
      {
        funcaoId: 4,
        nome: 'Flauta',
        tipo: 'INSTRUMENTO',
        funcaoAtiva: false,
        tipoMinisteriado: 'SERVO',
      },
    ],
  });

  async function abrir(dados: Partial<DadosDaFolhaDeIntegrante>) {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MAT_BOTTOM_SHEET_DATA,
          useValue: { escala: umaEscala(), integrante: null, ministeriados: [], ...dados },
        },
        { provide: MatBottomSheetRef, useValue: folha },
        { provide: EscalaApi, useValue: api },
      ],
    });
    const fixture = TestBed.createComponent(IntegranteFolha);
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  async function salvar(tela: HTMLElement, fixture: { whenStable(): Promise<unknown> }) {
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  const pilulas = (tela: HTMLElement) =>
    [...tela.querySelectorAll('.pilulas .opcao')].map((p) =>
      p.textContent?.replace('check', '').trim(),
    );

  it('oferece quem nao esta na escala e so as funcoes ativas dele', async () => {
    const ana = umMinisteriado({ id: 5, nome: 'Ana' });
    const escala = umaEscala({ integrantes: [umIntegrante({ ministeriadoId: 5 })] });
    const { fixture, tela } = await abrir({ escala, ministeriados: [ana, bruno] });

    const pessoas = [...tela.querySelectorAll('.opcao.linha')];
    expect(pessoas).toHaveLength(1);
    expect(pessoas[0].textContent).toContain('Bruno');
    tocarOpcao(tela, 'Bruno');
    await fixture.whenStable();
    expect(pilulas(tela)).toEqual(['Violão (em preparação)', 'Baixo']);
  });

  it('busca sem acento e mantem a vista quem ja foi escolhido', async () => {
    const jose = umMinisteriado({ id: 8, nome: 'José' });
    const { fixture, tela } = await abrir({ ministeriados: [bruno, jose] });
    tocarOpcao(tela, 'Bruno');

    digitar(tela, 'Quem vai servir', 'jose');
    await fixture.whenStable();

    const nomes = [...tela.querySelectorAll('.opcao.linha')].map((l) => l.textContent);
    expect(nomes).toEqual([expect.stringContaining('Bruno'), expect.stringContaining('José')]);
  });

  it('quem so tem uma funcao ja fica com ela marcada', async () => {
    const { fixture, tela } = await abrir({ ministeriados: [umMinisteriado({ id: 5 })] });
    api.adicionarIntegrante.mockResolvedValue(umaEscala());
    tocarOpcao(tela, 'Ana Souza');
    await salvar(tela, fixture);

    expect(api.adicionarIntegrante).toHaveBeenCalledWith(20, 5, [1]);
  });

  it('escala com as funcoes marcadas e devolve a escala', async () => {
    const depois = umaEscala({ integrantes: [umIntegrante()] });
    api.adicionarIntegrante.mockResolvedValue(depois);
    const { fixture, tela } = await abrir({ ministeriados: [bruno] });
    tocarOpcao(tela, 'Bruno');
    await fixture.whenStable();
    tocarOpcao(tela.querySelector('.pilulas')!, 'Violão');
    await salvar(tela, fixture);

    expect(api.adicionarIntegrante).toHaveBeenCalledWith(20, 6, [3]);
    expect(folha.dismiss).toHaveBeenCalledWith({ acao: 'salvo', escala: depois });
  });

  it('sem funcao marcada nao chama o backend', async () => {
    const { fixture, tela } = await abrir({ ministeriados: [bruno] });
    tocarOpcao(tela, 'Bruno');
    await salvar(tela, fixture);

    expect(api.adicionarIntegrante).not.toHaveBeenCalled();
    expect(tela.textContent).toContain('Escolha pelo menos uma função.');
  });

  it('salvar grava so o que mudou: a recusa vai com o motivo, sem mexer nas funcoes', async () => {
    const depois = umaEscala({ integrantes: [umIntegrante({ confirmacao: 'RECUSADO' })] });
    api.registrarConfirmacao.mockResolvedValue(depois);
    const { fixture, tela } = await abrir({ integrante: umIntegrante() });

    tocarOpcao(tela, 'Recusado');
    await fixture.whenStable();
    expect(api.registrarConfirmacao).not.toHaveBeenCalled();
    digitar(tela, 'Motivo', ' Viagem ');
    await salvar(tela, fixture);

    expect(api.registrarConfirmacao).toHaveBeenCalledWith(20, 11, 'RECUSADO', 'Viagem');
    expect(api.alterarIntegrante).not.toHaveBeenCalled();
    expect(folha.dismiss).toHaveBeenCalledWith({ acao: 'salvo', escala: depois });
  });

  it('sem mudar nada, salvar so fecha', async () => {
    const { fixture, tela } = await abrir({ integrante: umIntegrante() });
    await salvar(tela, fixture);

    expect(api.alterarIntegrante).not.toHaveBeenCalled();
    expect(api.registrarConfirmacao).not.toHaveBeenCalled();
    expect(folha.dismiss).toHaveBeenCalledWith(undefined);
  });

  it('se a confirmacao falha depois das funcoes, mostra o erro e devolve o que valeu', async () => {
    const integrante = umIntegrante({ ministeriadoId: 6 });
    const funcoes = [
      ...integrante.funcoes,
      { id: 5, nome: 'Baixo', tipo: 'INSTRUMENTO' as const, tipoMinisteriado: 'SERVO' as const },
    ];
    const comBaixo = umaEscala({ integrantes: [{ ...integrante, funcoes }] });
    api.alterarIntegrante.mockResolvedValue(comBaixo);
    api.registrarConfirmacao.mockRejectedValue(new ErroApi(0, 'Sem conexão.'));
    const { fixture, tela } = await abrir({ integrante, ministeriados: [bruno] });

    tocarOpcao(tela, 'Baixo');
    tocarOpcao(tela, 'Confirmado');
    await salvar(tela, fixture);
    expect(tela.textContent).toContain('Sem conexão.');
    expect(folha.dismiss).not.toHaveBeenCalled();
    expect(folha.disableClose).toBe(true);

    // Tentar de novo não repete o que já foi gravado.
    await salvar(tela, fixture);
    expect(api.alterarIntegrante).toHaveBeenCalledTimes(1);
    expect(api.registrarConfirmacao).toHaveBeenCalledTimes(2);

    tela.querySelector<HTMLButtonElement>('[aria-label="Fechar"]')!.click();
    expect(folha.dismiss).toHaveBeenCalledWith({ acao: 'salvo', escala: comBaixo });
  });

  it('mostra a mensagem do backend e nao fecha', async () => {
    api.alterarIntegrante.mockRejectedValue(
      new ErroApi(
        409,
        'Este integrante é vocalista de uma música da escala. Troque o vocalista antes.',
      ),
    );
    const { fixture, tela } = await abrir({
      integrante: umIntegrante({ ministeriadoId: 6 }),
      ministeriados: [bruno],
    });
    tocarOpcao(tela, 'Baixo');
    await salvar(tela, fixture);

    expect(tela.textContent).toContain('Troque o vocalista antes.');
    expect(folha.dismiss).not.toHaveBeenCalled();
  });

  it('escala realizada so mostra a confirmacao', async () => {
    const { tela } = await abrir({
      escala: umaEscala({ realizada: true }),
      integrante: umIntegrante(),
    });

    expect(tela.textContent).toContain('Confirmação');
    expect(tela.textContent).not.toContain('Funções nesta escala');
    expect(tela.textContent).not.toContain('Tirar da escala');
  });
});
