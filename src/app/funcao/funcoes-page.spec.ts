import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { of } from 'rxjs';

import type { Funcao } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { Avisos } from '../shared/avisos';
import { Confirmacao } from '../shared/confirmacao';
import { ErroApi } from '../shared/erro-api';
import { umaFuncao, umMinisterio } from '../testes';
import { FuncaoApi } from './funcao-api';
import { FuncoesPage } from './funcoes-page';

describe('FuncoesPage', () => {
  const lista = {
    value: signal<Funcao[]>([]),
    isLoading: signal(false),
    error: signal<unknown>(undefined),
    hasValue: () => true,
    reload: vi.fn(),
  };
  const api = { lista: vi.fn(() => lista), alterarStatus: vi.fn(), excluir: vi.fn() };
  const folha = { open: vi.fn() };
  const avisos = { sucesso: vi.fn(), erro: vi.fn() };
  const confirmacao = { perguntar: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    lista.value.set([
      umaFuncao({ id: 1, nome: 'Violão' }),
      umaFuncao({ id: 2, nome: 'Voz', tipo: 'VOZ' }),
    ]);
    lista.error.set(undefined);
    TestBed.configureTestingModule({
      providers: [
        { provide: FuncaoApi, useValue: api },
        { provide: MatBottomSheet, useValue: folha },
        { provide: Avisos, useValue: avisos },
        { provide: Confirmacao, useValue: confirmacao },
      ],
    });
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio());
  });

  async function abrirTela() {
    const fixture = TestBed.createComponent(FuncoesPage);
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  function aoFecharAFolha(resultado: string | undefined) {
    folha.open.mockReturnValue({ afterDismissed: () => of(resultado) });
  }

  function clicarNaFuncao(tela: HTMLElement, nome: string) {
    [...tela.querySelectorAll<HTMLButtonElement>('[mat-list-item]')]
      .find((item) => item.textContent?.includes(nome))!
      .click();
  }

  it('lista as funcoes com o tipo', async () => {
    const { tela } = await abrirTela();

    const itens = [...tela.querySelectorAll('[mat-list-item]')].map((i) => i.textContent?.trim());
    expect(itens).toEqual([expect.stringContaining('Violão'), expect.stringContaining('Voz')]);
    expect(tela.textContent).toContain('Instrumento');
  });

  it('mostra a mensagem e o botao de tentar de novo quando a lista falha', async () => {
    lista.error.set(new ErroApi(0, 'Não foi possível falar com o servidor. Tente de novo.'));
    const { tela } = await abrirTela();

    expect(tela.textContent).toContain('Não foi possível falar com o servidor.');
    [...tela.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Tentar de novo'))!
      .click();
    expect(lista.reload).toHaveBeenCalled();
  });

  it('recarrega a lista depois de salvar na folha', async () => {
    aoFecharAFolha('salva');
    const { tela, fixture } = await abrirTela();

    clicarNaFuncao(tela, 'Violão');
    await fixture.whenStable();

    expect(folha.open).toHaveBeenCalledWith(expect.anything(), {
      data: { funcao: umaFuncao({ id: 1, nome: 'Violão' }), somenteLeitura: false },
    });
    expect(lista.reload).toHaveBeenCalled();
    expect(avisos.sucesso).toHaveBeenCalledWith('Função salva.');
  });

  it('desativa a funcao escolhida', async () => {
    aoFecharAFolha('alternarStatus');
    api.alterarStatus.mockResolvedValue(umaFuncao({ ativa: false }));
    const { tela, fixture } = await abrirTela();

    clicarNaFuncao(tela, 'Violão');
    await fixture.whenStable();

    expect(api.alterarStatus).toHaveBeenCalledWith(1, false);
    expect(avisos.sucesso).toHaveBeenCalledWith('Função desativada.');
  });

  it('so exclui depois de confirmar e mostra o 409 do backend', async () => {
    aoFecharAFolha('excluir');
    confirmacao.perguntar.mockResolvedValue(true);
    const emUso = new ErroApi(409, 'Função em uso. Desative-a em vez de excluir.');
    api.excluir.mockRejectedValue(emUso);
    const { tela, fixture } = await abrirTela();

    clicarNaFuncao(tela, 'Voz');
    await fixture.whenStable();

    expect(api.excluir).toHaveBeenCalledWith(2);
    expect(avisos.erro).toHaveBeenCalledWith(emUso);
    expect(lista.reload).not.toHaveBeenCalled();
  });

  it('nao exclui sem confirmar', async () => {
    aoFecharAFolha('excluir');
    confirmacao.perguntar.mockResolvedValue(false);
    const { tela, fixture } = await abrirTela();

    clicarNaFuncao(tela, 'Voz');
    await fixture.whenStable();

    expect(api.excluir).not.toHaveBeenCalled();
  });

  it('ministerio inativo desabilita o botao de nova funcao', async () => {
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ status: 'INATIVO' }));
    const { tela } = await abrirTela();

    const novo = [...tela.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Nova função'),
    );
    expect(novo?.disabled).toBe(true);
  });
});
