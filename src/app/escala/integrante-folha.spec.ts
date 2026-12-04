import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

import { ErroApi } from '../shared/erro-api';
import { umaEscala, umIntegrante, umMinisteriado } from '../testes';
import { EscalaApi } from './escala-api';
import { type DadosDaFolhaDeIntegrante, IntegranteFolha } from './integrante-folha';

describe('IntegranteFolha', () => {
  const api = {
    adicionarIntegrante: vi.fn(),
    alterarIntegrante: vi.fn(),
    registrarConfirmacao: vi.fn(),
  };
  const folha = { dismiss: vi.fn() };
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

  interface Folha {
    escolherMinisteriado(id: number): void;
    disponiveis: { nome: string }[];
    opcoes(): { nome: string }[];
  }

  const botao = (tela: HTMLElement, texto: string) =>
    [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto)!;

  it('oferece quem nao esta na escala e so as funcoes ativas dele', async () => {
    const ana = umMinisteriado({ id: 5, nome: 'Ana' });
    const escala = umaEscala({ integrantes: [umIntegrante({ ministeriadoId: 5 })] });
    const { fixture, tela } = await abrir({ escala, ministeriados: [ana, bruno] });
    const componente = fixture.componentInstance as unknown as Folha;

    expect(componente.disponiveis.map((m) => m.nome)).toEqual(['Bruno']);
    componente.escolherMinisteriado(6);
    await fixture.whenStable();
    expect(componente.opcoes().map((f) => f.nome)).toEqual(['Violão']);
    expect(tela.textContent).toContain('(em preparação)');
  });

  it('escala com as funcoes marcadas e devolve a escala', async () => {
    const depois = umaEscala({ integrantes: [umIntegrante()] });
    api.adicionarIntegrante.mockResolvedValue(depois);
    const { fixture, tela } = await abrir({ ministeriados: [bruno] });
    (fixture.componentInstance as unknown as Folha).escolherMinisteriado(6);
    await fixture.whenStable();

    tela.querySelector<HTMLInputElement>('mat-checkbox input')!.click();
    botao(tela, 'Escalar').click();
    await fixture.whenStable();

    expect(api.adicionarIntegrante).toHaveBeenCalledWith(20, 6, [3]);
    expect(folha.dismiss).toHaveBeenCalledWith({ acao: 'salvo', escala: depois });
  });

  it('sem funcao marcada nao chama o backend', async () => {
    const { fixture, tela } = await abrir({ ministeriados: [bruno] });
    (fixture.componentInstance as unknown as Folha).escolherMinisteriado(6);
    await fixture.whenStable();

    botao(tela, 'Escalar').click();
    await fixture.whenStable();

    expect(api.adicionarIntegrante).not.toHaveBeenCalled();
    expect(tela.textContent).toContain('Escolha pelo menos uma função.');
  });

  it('confirmado vale com um toque; a recusa espera o motivo', async () => {
    api.registrarConfirmacao.mockResolvedValue(umaEscala());
    const { fixture, tela } = await abrir({ integrante: umIntegrante() });

    botao(tela, 'Recusado').click();
    await fixture.whenStable();
    expect(api.registrarConfirmacao).not.toHaveBeenCalled();
    const motivo = tela.querySelector<HTMLInputElement>('.motivo input')!;
    motivo.value = ' Viagem ';
    motivo.dispatchEvent(new Event('input'));
    botao(tela, 'Registrar recusa').click();
    await fixture.whenStable();
    expect(api.registrarConfirmacao).toHaveBeenCalledWith(20, 11, 'RECUSADO', 'Viagem');

    botao(tela, 'Confirmado').click();
    await fixture.whenStable();
    expect(api.registrarConfirmacao).toHaveBeenLastCalledWith(20, 11, 'CONFIRMADO', null);
  });

  it('mostra a mensagem do backend e nao fecha', async () => {
    api.alterarIntegrante.mockRejectedValue(
      new ErroApi(
        409,
        'Este integrante é vocalista de uma música da escala. Troque o vocalista antes.',
      ),
    );
    const { fixture, tela } = await abrir({ integrante: umIntegrante() });

    botao(tela, 'Salvar funções').click();
    await fixture.whenStable();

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
