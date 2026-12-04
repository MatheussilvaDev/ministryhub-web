import { DATE_PIPE_DEFAULT_OPTIONS } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';

import type { MomentoLiturgico, Musica, PaginaDeExecucoes } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { MomentoApi } from '../momento/momento-api';
import { Avisos } from '../shared/avisos';
import { Confirmacao } from '../shared/confirmacao';
import { ErroApi } from '../shared/erro-api';
import { umaMusica, umaPagina, umMinisterio, umRecurso } from '../testes';
import { MusicaApi } from './musica-api';
import { MusicaPage } from './musica-page';

describe('MusicaPage', () => {
  let detalhe: ReturnType<typeof umRecurso<Musica>>;
  let historico: ReturnType<typeof umRecurso<PaginaDeExecucoes>>;
  const api = {
    detalhe: vi.fn(() => detalhe),
    execucoes: vi.fn(() => historico),
    criar: vi.fn(),
    alterar: vi.fn(),
    alterarStatus: vi.fn(),
    excluir: vi.fn(),
    definirTom: vi.fn(),
    removerTom: vi.fn(),
  };
  const momentos = umRecurso<MomentoLiturgico[]>([
    { id: 1, nome: 'Entrada', ordem: 1, ativo: true },
    { id: 4, nome: 'Comunhão', ordem: 9, ativo: true },
    { id: 7, nome: 'Hino antigo', ordem: 12, ativo: false },
  ]);
  const avisos = { sucesso: vi.fn(), erro: vi.fn() };
  const confirmacao = { perguntar: vi.fn() };
  const folha = { open: vi.fn() };
  const ana = { ministeriadoId: 8, nome: 'Ana', tom: 'A' };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    detalhe = umRecurso<Musica>();
    historico = umRecurso<PaginaDeExecucoes>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { timezone: '-0300' } },
        { provide: MusicaApi, useValue: api },
        { provide: MomentoApi, useValue: { lista: () => momentos } },
        { provide: Avisos, useValue: avisos },
        { provide: Confirmacao, useValue: confirmacao },
        { provide: MatBottomSheet, useValue: folha },
      ],
    });
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio());
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  async function abrirTela(id?: string) {
    const fixture = TestBed.createComponent(MusicaPage);
    if (id !== undefined) {
      fixture.componentRef.setInput('id', id);
    }
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  function digitar(tela: HTMLElement, rotulo: string, valor: string) {
    const campo = [...tela.querySelectorAll('mat-form-field')]
      .find((c) => c.querySelector('mat-label')?.textContent?.trim() === rotulo)!
      .querySelector<HTMLInputElement>('input, textarea')!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  }

  const botao = (tela: HTMLElement, texto: string) =>
    [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto);

  async function salvar(tela: HTMLElement, fixture: { whenStable(): Promise<unknown> }) {
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('cadastra com tom normalizado, momentos e textos vazios como null', async () => {
    api.criar.mockResolvedValue(umaMusica());
    const { tela, fixture } = await abrirTela();

    expect(tela.textContent).not.toContain('Hino antigo');
    digitar(tela, 'Título', ' Noite de Paz ');
    digitar(tela, 'Tom original', ' f#M ');
    digitar(tela, 'Link da cifra', 'https://cifras.example/noite');
    [...tela.querySelectorAll<HTMLElement>('mat-chip-option')]
      .find((chip) => chip.textContent?.includes('Comunhão'))!
      .querySelector<HTMLButtonElement>('button')!
      .click();
    await salvar(tela, fixture);

    expect(api.criar).toHaveBeenCalledWith({
      titulo: 'Noite de Paz',
      artista: null,
      tomOriginal: 'F#m',
      linkCifra: 'https://cifras.example/noite',
      linkReferencia: null,
      momentoIds: [4],
      observacoes: null,
    });
    expect(avisos.sucesso).toHaveBeenCalledWith('Música cadastrada.');
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['..'], expect.anything());
  });

  it('no cadastro, guarda o tom escolhido e grava depois de criar a musica', async () => {
    api.criar.mockResolvedValue(umaMusica({ id: 12 }));
    api.definirTom.mockResolvedValue(umaMusica({ id: 12 }));
    folha.open.mockReturnValue({ afterDismissed: () => of({ acao: 'definido', tom: ana }) });
    const { tela, fixture } = await abrirTela();

    digitar(tela, 'Título', 'Noite de Paz');
    botao(tela, 'add Definir tom de um vocalista')!.click();
    await fixture.whenStable();

    expect(folha.open).toHaveBeenCalledWith(expect.anything(), {
      data: { musica: null, tons: [], tom: null },
    });
    expect(tela.textContent).toContain('Ana');
    expect(api.definirTom).not.toHaveBeenCalled();

    await salvar(tela, fixture);

    expect(api.criar).toHaveBeenCalled();
    expect(api.definirTom).toHaveBeenCalledWith(12, 8, 'A');
    expect(avisos.sucesso).toHaveBeenCalledWith('Música cadastrada.');
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['..'], expect.anything());
  });

  it('no cadastro, remover um tom so tira da lista, sem confirmar', async () => {
    folha.open.mockReturnValueOnce({ afterDismissed: () => of({ acao: 'definido', tom: ana }) });
    const { tela, fixture } = await abrirTela();
    botao(tela, 'add Definir tom de um vocalista')!.click();
    await fixture.whenStable();

    folha.open.mockReturnValueOnce({ afterDismissed: () => of({ acao: 'remover' }) });
    [...tela.querySelectorAll<HTMLButtonElement>('[mat-list-item]')]
      .find((item) => item.textContent?.includes('Ana'))!
      .click();
    await fixture.whenStable();

    expect(confirmacao.perguntar).not.toHaveBeenCalled();
    expect(tela.textContent).toContain('Nenhum vocalista tem tom nesta música.');
  });

  it('se um tom falha depois de criar, abre a musica salva e mostra o erro', async () => {
    const erro = new ErroApi(409, 'Este ministeriado não tem função de voz.');
    api.criar.mockResolvedValue(umaMusica({ id: 12 }));
    api.definirTom.mockRejectedValue(erro);
    folha.open.mockReturnValue({ afterDismissed: () => of({ acao: 'definido', tom: ana }) });
    const { tela, fixture } = await abrirTela();
    digitar(tela, 'Título', 'Noite de Paz');
    botao(tela, 'add Definir tom de um vocalista')!.click();
    await fixture.whenStable();

    await salvar(tela, fixture);

    expect(avisos.erro).toHaveBeenCalledWith(erro);
    expect(avisos.sucesso).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['..', 12], expect.anything());
  });

  it('recusa tom e link em formato errado antes de chamar o backend', async () => {
    const { tela, fixture } = await abrirTela();

    digitar(tela, 'Título', 'Santo');
    digitar(tela, 'Tom original', 'H');
    digitar(tela, 'Link de referência', 'youtube.com/x');
    await salvar(tela, fixture);

    expect(api.criar).not.toHaveBeenCalled();
    expect(tela.textContent).toContain('Use uma nota de A a G');
    expect(tela.textContent).toContain('Use um link que comece com http:// ou https://.');
  });

  it('mostra no topo o 409 de musica repetida', async () => {
    api.criar.mockRejectedValue(new ErroApi(409, 'Esta música já está no repertório.'));
    const { tela, fixture } = await abrirTela();

    digitar(tela, 'Título', 'Noite de Paz');
    await salvar(tela, fixture);

    expect(tela.querySelector('.erro-formulario')?.textContent).toContain(
      'Esta música já está no repertório.',
    );
  });

  it('na edicao mostra os links, mantem o momento desativado e o historico', async () => {
    detalhe.value.set(
      umaMusica({
        linkCifra: 'https://cifras.example/noite',
        momentos: [{ id: 7, nome: 'Hino antigo' }],
      }),
    );
    historico.value.set(
      umaPagina([
        {
          escalaId: 12,
          titulo: 'Missa de Natal',
          inicio: '2026-12-24T22:00:00-03:00',
          ordem: 1,
          momento: 'Comunhão',
          tom: 'A',
          vocalista: 'Ana',
        },
      ]),
    );
    api.alterar.mockResolvedValue(umaMusica());
    const { tela, fixture } = await abrirTela('3');

    const cifra = [...tela.querySelectorAll('a')].find((a) => a.textContent?.includes('cifra'))!;
    expect(cifra.getAttribute('href')).toBe('https://cifras.example/noite');
    expect(cifra.getAttribute('target')).toBe('_blank');
    expect(tela.textContent).toContain('Missa de Natal');
    expect(tela.textContent).toContain('Comunhão · Tom A · Ana');
    expect(tela.textContent).toContain('24/12/2026 às 22:00');

    await salvar(tela, fixture);
    expect(api.alterar).toHaveBeenCalledWith(3, expect.objectContaining({ momentoIds: [7] }));
  });

  it('tom salvo na folha atualiza a lista sem apagar o que foi digitado', async () => {
    detalhe.value.set(umaMusica());
    const comTom = umaMusica({ tonsVocalistas: [ana] });
    folha.open.mockReturnValue({ afterDismissed: () => of({ acao: 'salvo', musica: comTom }) });
    const { tela, fixture } = await abrirTela('3');

    digitar(tela, 'Artista', 'Gruber');
    botao(tela, 'add Definir tom de um vocalista')!.click();
    await fixture.whenStable();

    expect(tela.textContent).toContain('Ana');
    expect(detalhe.reload).not.toHaveBeenCalled();
    const artista = [...tela.querySelectorAll<HTMLInputElement>('input')].find(
      (campo) => campo.value === 'Gruber',
    );
    expect(artista).toBeDefined();
  });

  it('remove o tom so depois de confirmar', async () => {
    detalhe.value.set(umaMusica({ tonsVocalistas: [ana] }));
    folha.open.mockReturnValue({ afterDismissed: () => of({ acao: 'remover' }) });
    confirmacao.perguntar.mockResolvedValue(true);
    api.removerTom.mockResolvedValue(undefined);
    const { tela, fixture } = await abrirTela('3');

    [...tela.querySelectorAll<HTMLButtonElement>('[mat-list-item]')]
      .find((item) => item.textContent?.includes('Ana'))!
      .click();
    await fixture.whenStable();

    expect(api.removerTom).toHaveBeenCalledWith(3, 8);
    expect(tela.textContent).toContain('Nenhum vocalista tem tom');
  });

  it('desativa e mostra a etiqueta sem recarregar', async () => {
    detalhe.value.set(umaMusica());
    api.alterarStatus.mockResolvedValue(umaMusica({ ativa: false }));
    const { tela, fixture } = await abrirTela('3');

    botao(tela, 'Desativar')!.click();
    await fixture.whenStable();

    expect(api.alterarStatus).toHaveBeenCalledWith(3, false);
    expect(botao(tela, 'Ativar')).toBeDefined();
    expect(avisos.sucesso).toHaveBeenCalledWith('Música desativada.');
  });

  it('musica em escala nao tem o botao de excluir', async () => {
    detalhe.value.set(umaMusica({ podeExcluir: false }));
    const { tela } = await abrirTela('3');

    expect(botao(tela, 'Excluir')).toBeUndefined();
    expect(tela.textContent).toContain('Está em alguma escala');
  });

  it('exclui depois de confirmar e volta para a lista', async () => {
    detalhe.value.set(umaMusica());
    confirmacao.perguntar.mockResolvedValue(true);
    api.excluir.mockResolvedValue(undefined);
    const { tela, fixture } = await abrirTela('3');

    botao(tela, 'Excluir')!.click();
    await fixture.whenStable();

    expect(api.excluir).toHaveBeenCalledWith(3);
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['..'], expect.anything());
  });

  it('ministerio inativo deixa so ler', async () => {
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ status: 'INATIVO' }));
    detalhe.value.set(umaMusica({ tonsVocalistas: [ana] }));
    const { tela } = await abrirTela('3');

    expect(botao(tela, 'Salvar')).toBeUndefined();
    expect(botao(tela, 'Desativar')).toBeUndefined();
    expect(botao(tela, 'add Definir tom de um vocalista')).toBeUndefined();
  });
});
