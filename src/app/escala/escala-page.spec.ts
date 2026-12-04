import { DATE_PIPE_DEFAULT_OPTIONS } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';

import type { Escala, MusicaDaEscala, PaginaDeMinisteriados } from '../api/tipos';
import { MinisterioAtual } from '../core/ministerio-atual';
import { MinisteriadoApi } from '../ministeriado/ministeriado-api';
import { Avisos } from '../shared/avisos';
import { Confirmacao } from '../shared/confirmacao';
import { ErroApi } from '../shared/erro-api';
import { umaEscala, umaPagina, umIntegrante, umMinisterio, umRecurso } from '../testes';
import { EscalaApi } from './escala-api';
import { EscalaPage } from './escala-page';

describe('EscalaPage', () => {
  let detalhe: ReturnType<typeof umRecurso<Escala>>;
  const api = {
    detalhe: vi.fn(() => detalhe),
    publicar: vi.fn(),
    cancelar: vi.fn(),
    excluir: vi.fn(),
    definirMusicas: vi.fn(),
    removerIntegrante: vi.fn(),
  };
  const avisos = { sucesso: vi.fn(), erro: vi.fn() };
  const confirmacao = { perguntar: vi.fn() };
  const folha = { open: vi.fn() };
  const musica = (ordem: number, titulo: string): MusicaDaEscala => ({
    ordem,
    musicaId: ordem,
    titulo,
    momentoId: null,
    tom: 'G',
    vocalistaId: null,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    detalhe = umRecurso<Escala>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { timezone: '-0300' } },
        { provide: EscalaApi, useValue: api },
        {
          provide: MinisteriadoApi,
          useValue: { ativos: () => umRecurso<PaginaDeMinisteriados>(umaPagina([])) },
        },
        { provide: Avisos, useValue: avisos },
        { provide: Confirmacao, useValue: confirmacao },
        { provide: MatBottomSheet, useValue: folha },
      ],
    });
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio());
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  async function abrirTela(escala: Escala) {
    detalhe.value.set(escala);
    const fixture = TestBed.createComponent(EscalaPage);
    fixture.componentRef.setInput('id', String(escala.id));
    await fixture.whenStable();
    return { fixture, tela: fixture.nativeElement as HTMLElement };
  }

  const botao = (tela: HTMLElement, texto: string) =>
    [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto);

  it('rascunho publica depois de confirmar e mostra a escala devolvida', async () => {
    confirmacao.perguntar.mockResolvedValue(true);
    api.publicar.mockResolvedValue(umaEscala({ status: 'PUBLICADA' }));
    const { tela, fixture } = await abrirTela(umaEscala({ integrantes: [umIntegrante()] }));

    expect(botao(tela, 'Cancelar escala')).toBeUndefined();
    botao(tela, 'Publicar')!.click();
    await fixture.whenStable();

    expect(api.publicar).toHaveBeenCalledWith(20);
    expect(tela.textContent).toContain('Publicada');
    expect(botao(tela, 'Cancelar escala')).toBeDefined();
    expect(botao(tela, 'Excluir rascunho')).toBeUndefined();
  });

  it('mostra o 409 de publicar sem integrante', async () => {
    confirmacao.perguntar.mockResolvedValue(true);
    const semNinguem = new ErroApi(409, 'Escala sem integrantes não pode ser publicada.');
    api.publicar.mockRejectedValue(semNinguem);
    const { tela, fixture } = await abrirTela(umaEscala());

    botao(tela, 'Publicar')!.click();
    await fixture.whenStable();

    expect(avisos.erro).toHaveBeenCalledWith(semNinguem);
  });

  it('exclui o rascunho e volta para a lista', async () => {
    confirmacao.perguntar.mockResolvedValue(true);
    api.excluir.mockResolvedValue(undefined);
    const { tela, fixture } = await abrirTela(umaEscala());

    botao(tela, 'Excluir rascunho')!.click();
    await fixture.whenStable();

    expect(api.excluir).toHaveBeenCalledWith(20);
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['..'], expect.anything());
  });

  it('cancelada fica so leitura', async () => {
    const { tela } = await abrirTela(
      umaEscala({ status: 'CANCELADA', integrantes: [umIntegrante()], musicas: [musica(1, 'A')] }),
    );

    expect(botao(tela, 'person_add Escalar alguém')).toBeUndefined();
    expect(botao(tela, 'queue_music Pôr uma música')).toBeUndefined();
    expect(tela.querySelector('.outras-acoes')).toBeNull();
    expect(tela.querySelector<HTMLButtonElement>('[mat-list-item]')!.disabled).toBe(true);
  });

  it('realizada ainda aceita a confirmacao, mas nao integrantes nem musicas', async () => {
    const { tela } = await abrirTela(
      umaEscala({ status: 'PUBLICADA', realizada: true, integrantes: [umIntegrante()] }),
    );

    expect(tela.querySelector<HTMLButtonElement>('[mat-list-item]')!.disabled).toBe(false);
    expect(botao(tela, 'person_add Escalar alguém')).toBeUndefined();
    expect(botao(tela, 'Cancelar escala')).toBeUndefined();
  });

  it('integrante salvo na folha atualiza a escala sem recarregar', async () => {
    const depois = umaEscala({
      integrantes: [umIntegrante({ confirmacao: 'CONFIRMADO' })],
    });
    folha.open.mockReturnValue({ afterDismissed: () => of({ acao: 'salvo', escala: depois }) });
    const { tela, fixture } = await abrirTela(umaEscala({ integrantes: [umIntegrante()] }));

    tela.querySelector<HTMLButtonElement>('[mat-list-item]')!.click();
    await fixture.whenStable();

    expect(tela.textContent).toContain('Confirmado');
    expect(detalhe.reload).not.toHaveBeenCalled();
  });

  it('tira o integrante so depois de confirmar', async () => {
    folha.open.mockReturnValue({ afterDismissed: () => of({ acao: 'remover' }) });
    confirmacao.perguntar.mockResolvedValue(true);
    api.removerIntegrante.mockResolvedValue(undefined);
    const { tela, fixture } = await abrirTela(umaEscala({ integrantes: [umIntegrante()] }));

    tela.querySelector<HTMLButtonElement>('[mat-list-item]')!.click();
    await fixture.whenStable();

    expect(api.removerIntegrante).toHaveBeenCalledWith(20, 11);
    expect(detalhe.reload).toHaveBeenCalled();
  });

  it('reordena na hora e volta a ordem anterior se o backend recusar', async () => {
    const antes = umaEscala({ musicas: [musica(1, 'A'), musica(2, 'B')] });
    let responder: (erro: unknown) => void = () => undefined;
    api.definirMusicas.mockReturnValue(new Promise((_, rejeitar) => (responder = rejeitar)));
    const { tela, fixture } = await abrirTela(antes);
    const titulos = () => [...tela.querySelectorAll('.titulo')].map((e) => e.textContent);

    const pagina = fixture.componentInstance as unknown as {
      reordenar(e: Escala, m: MusicaDaEscala[]): Promise<void>;
    };
    const reordenando = pagina.reordenar(antes, [antes.musicas[1], antes.musicas[0]]);
    await fixture.whenStable();
    expect(titulos()).toEqual(['B', 'A']);
    expect(api.definirMusicas).toHaveBeenCalledWith(20, [
      { musicaId: 2, momentoId: null, tom: 'G', vocalistaId: null },
      { musicaId: 1, momentoId: null, tom: 'G', vocalistaId: null },
    ]);

    responder(new ErroApi(409, 'Escala já realizada não pode ser alterada.'));
    await reordenando;
    await fixture.whenStable();
    expect(titulos()).toEqual(['A', 'B']);
    expect(avisos.erro).toHaveBeenCalled();
  });

  it('ministerio inativo nao mostra acoes de escrita', async () => {
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ status: 'INATIVO' }));
    const { tela } = await abrirTela(umaEscala());

    expect(botao(tela, 'Publicar')).toBeUndefined();
    expect(tela.textContent).not.toContain('Editar dados');
  });
});
