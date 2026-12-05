import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import type { Funcao, Ministeriado } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { hojeNoMinisterio } from '../escala/datas';
import { FuncaoApi } from '../funcao/funcao-api';
import { Avisos } from '../shared/avisos';
import { Confirmacao } from '../shared/confirmacao';
import { ErroApi } from '../shared/erro-api';
import { umaFuncao, umMinisteriado, umMinisterio, umRecurso } from '../testes';
import { MinisteriadoApi } from './ministeriado-api';
import { MinisteriadoPage } from './ministeriado-page';

describe('MinisteriadoPage', () => {
  let detalhe: ReturnType<typeof umRecurso<Ministeriado>>;
  const api = {
    detalhe: vi.fn(() => detalhe),
    criar: vi.fn(),
    alterar: vi.fn(),
    alterarStatus: vi.fn(),
    excluir: vi.fn(),
  };
  const funcoes = umRecurso<Funcao[]>([
    umaFuncao({ id: 1, nome: 'Violão' }),
    umaFuncao({ id: 2, nome: 'Voz', tipo: 'VOZ' }),
    umaFuncao({ id: 9, nome: 'Flauta', ativa: false }),
  ]);
  const avisos = { sucesso: vi.fn(), erro: vi.fn() };
  const confirmacao = { perguntar: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    detalhe = umRecurso<Ministeriado>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: MinisteriadoApi, useValue: api },
        { provide: FuncaoApi, useValue: { lista: () => funcoes } },
        { provide: Avisos, useValue: avisos },
        { provide: Confirmacao, useValue: confirmacao },
      ],
    });
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio());
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  async function abrirTela(id?: string) {
    const fixture = TestBed.createComponent(MinisteriadoPage);
    if (id !== undefined) {
      fixture.componentRef.setInput('id', id);
    }
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  function campo(tela: HTMLElement, rotulo: string) {
    return [...tela.querySelectorAll('mat-form-field')]
      .find((c) => c.querySelector('mat-label')?.textContent?.includes(rotulo))!
      .querySelector<HTMLInputElement>('input, textarea')!;
  }

  function digitar(tela: HTMLElement, rotulo: string, valor: string) {
    const alvo = campo(tela, rotulo);
    alvo.value = valor;
    alvo.dispatchEvent(new Event('input'));
  }

  function marcar(tela: HTMLElement, funcao: string) {
    [...tela.querySelectorAll('mat-checkbox')]
      .find((c) => c.textContent?.includes(funcao))!
      .querySelector<HTMLInputElement>('input')!
      .click();
  }

  const botao = (tela: HTMLElement, texto: string) =>
    [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto);

  async function salvar(tela: HTMLElement, fixture: { whenStable(): Promise<unknown> }) {
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('cadastra com as funcoes marcadas e o tipo de cada uma', async () => {
    api.criar.mockResolvedValue(umMinisteriado({ nome: 'Bruno Lima' }));
    const { tela, fixture } = await abrirTela();

    expect(tela.textContent).not.toContain('Flauta');
    // A data de entrada já abre com hoje (antes ficava vazia e o backend gravava hoje sem mostrar).
    expect(campo(tela, 'Data de entrada').value).toBe(hojeNoMinisterio());
    digitar(tela, 'Nome', ' Bruno Lima ');
    digitar(tela, 'E-mail', 'bruno@exemplo.com');
    marcar(tela, 'Violão');
    marcar(tela, 'Voz');
    await fixture.whenStable();
    tela
      .querySelector('[aria-label="Situação em Voz"]')!
      .querySelectorAll<HTMLButtonElement>('button')[1]
      .click();
    await salvar(tela, fixture);

    expect(api.criar).toHaveBeenCalledWith({
      nome: 'Bruno Lima',
      email: 'bruno@exemplo.com',
      dataEntrada: hojeNoMinisterio(),
      observacoes: null,
      funcoes: [
        { funcaoId: 1, tipoMinisteriado: 'SERVO' },
        { funcaoId: 2, tipoMinisteriado: 'PREPARACAO' },
      ],
    });
    expect(avisos.sucesso).toHaveBeenCalledWith('Ministeriado cadastrado.');
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['..'], expect.anything());
  });

  it('nao salva sem nenhuma funcao', async () => {
    const { tela, fixture } = await abrirTela();

    digitar(tela, 'Nome', 'Bruno');
    digitar(tela, 'E-mail', 'bruno@exemplo.com');
    marcar(tela, 'Violão');
    marcar(tela, 'Violão');
    await salvar(tela, fixture);

    expect(api.criar).not.toHaveBeenCalled();
    expect(tela.textContent).toContain('Escolha pelo menos uma função.');
  });

  it('avisa quando o e-mail ja era de outra pessoa', async () => {
    api.criar.mockResolvedValue(umMinisteriado({ nome: 'Ana Souza' }));
    const { tela, fixture } = await abrirTela();

    digitar(tela, 'Nome', 'Aninha');
    digitar(tela, 'E-mail', 'ana@exemplo.com');
    marcar(tela, 'Violão');
    await salvar(tela, fixture);

    expect(avisos.sucesso).toHaveBeenCalledWith(
      'Este e-mail já era de Ana Souza: o cadastro usa o nome que já estava salvo.',
    );
  });

  it('mostra no topo o 409 do backend', async () => {
    api.criar.mockRejectedValue(new ErroApi(409, 'Esta pessoa já é ministeriado aqui.'));
    const { tela, fixture } = await abrirTela();

    digitar(tela, 'Nome', 'Ana');
    digitar(tela, 'E-mail', 'ana@exemplo.com');
    marcar(tela, 'Violão');
    await salvar(tela, fixture);

    expect(tela.querySelector('.erro-formulario')?.textContent).toContain(
      'Esta pessoa já é ministeriado aqui.',
    );
  });

  it('edita mantendo a funcao desativada que ele ja tinha', async () => {
    detalhe.value.set(
      umMinisteriado({
        observacoes: 'Toca aos domingos',
        funcoes: [
          {
            funcaoId: 9,
            nome: 'Flauta',
            tipo: 'INSTRUMENTO',
            funcaoAtiva: false,
            tipoMinisteriado: 'SERVO',
          },
        ],
      }),
    );
    api.alterar.mockResolvedValue(umMinisteriado());
    const { tela, fixture } = await abrirTela('5');

    expect(api.detalhe.mock.calls.length).toBe(1);
    expect(tela.textContent).toContain('Flauta');
    await salvar(tela, fixture);

    expect(api.alterar).toHaveBeenCalledWith(5, {
      nome: 'Ana Souza',
      email: 'ana@exemplo.com',
      dataEntrada: '2026-01-10',
      observacoes: 'Toca aos domingos',
      funcoes: [{ funcaoId: 9, tipoMinisteriado: 'SERVO' }],
    });
    expect(avisos.sucesso).toHaveBeenCalledWith('Ministeriado salvo.');
  });

  it('inativa sem perguntar e recarrega', async () => {
    detalhe.value.set(umMinisteriado());
    api.alterarStatus.mockResolvedValue(umMinisteriado({ status: 'INATIVO' }));
    const { tela, fixture } = await abrirTela('5');

    botao(tela, 'Inativar')!.click();
    await fixture.whenStable();

    expect(confirmacao.perguntar).not.toHaveBeenCalled();
    expect(api.alterarStatus).toHaveBeenCalledWith(5, 'INATIVO');
    expect(tela.textContent).toContain('Reativar');
  });

  it('exclui so depois de confirmar', async () => {
    detalhe.value.set(umMinisteriado());
    confirmacao.perguntar.mockResolvedValue(true);
    api.excluir.mockResolvedValue(undefined);
    const { tela, fixture } = await abrirTela('5');

    botao(tela, 'Excluir')!.click();
    await fixture.whenStable();

    expect(api.excluir).toHaveBeenCalledWith(5);
    expect(avisos.sucesso).toHaveBeenCalledWith('Ministeriado excluído.');
  });

  it('quem esta em escala nao tem o botao de excluir', async () => {
    detalhe.value.set(umMinisteriado({ podeExcluir: false }));
    const { tela } = await abrirTela('5');

    expect(botao(tela, 'Excluir')).toBeUndefined();
    expect(tela.textContent).toContain('Está em alguma escala');
  });

  it('ministerio inativo mostra so leitura, sem salvar', async () => {
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ status: 'INATIVO' }));
    detalhe.value.set(umMinisteriado());
    const { tela } = await abrirTela('5');

    expect(tela.querySelector<HTMLInputElement>('input[autocomplete="name"]')!.disabled).toBe(true);
    expect(botao(tela, 'Salvar')).toBeUndefined();
    expect(botao(tela, 'Inativar')).toBeUndefined();
  });
});
