import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

import type { Tema, MusicaDaEscala, PaginaDeMusicas } from '../api/tipos';
import { TemaApi } from '../tema/tema-api';
import { MusicaApi } from '../repertorio/musica-api';
import { tocarOpcao, umaEscala, umaMusica, umaPagina, umIntegrante, umRecurso } from '../testes';
import { EscalaApi } from './escala-api';
import { type DadosDaFolhaDeMusica, MusicaDaEscalaFolha } from './musica-da-escala-folha';

describe('MusicaDaEscalaFolha', () => {
  const api = { definirMusicas: vi.fn() };
  const repertorio = umaMusica({
    id: 9,
    titulo: 'Noite de Paz',
    tomOriginal: 'Bb',
    tonsVocalistas: [{ ministeriadoId: 5, nome: 'Ana Souza', tom: 'A' }],
  });
  const folha = { dismiss: vi.fn() };
  const item = (ordem: number, musicaId: number): MusicaDaEscala => ({
    ordem,
    musicaId,
    titulo: `Música ${musicaId}`,
    temaId: null,
    tom: 'G',
    vocalistaId: null,
  });
  const escala = umaEscala({
    musicas: [item(1, 3), item(2, 4)],
    integrantes: [
      umIntegrante({ id: 11, ministeriadoId: 5, nome: 'Ana' }),
      umIntegrante({
        id: 12,
        ministeriadoId: 6,
        nome: 'Bruno',
        funcoes: [{ id: 3, nome: 'Violão', tipo: 'INSTRUMENTO', tipoMinisteriado: 'SERVO' }],
      }),
    ],
  });

  async function abrir(dados: DadosDaFolhaDeMusica) {
    vi.clearAllMocks();
    api.definirMusicas.mockResolvedValue(escala);
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_BOTTOM_SHEET_DATA, useValue: dados },
        { provide: MatBottomSheetRef, useValue: folha },
        { provide: EscalaApi, useValue: api },
        {
          provide: MusicaApi,
          useValue: { pagina: () => umRecurso<PaginaDeMusicas>(umaPagina([repertorio])) },
        },
        { provide: TemaApi, useValue: { lista: () => umRecurso<Tema[]>([]) } },
      ],
    });
    const fixture = TestBed.createComponent(MusicaDaEscalaFolha);
    await fixture.whenStable();
    return {
      fixture,
      tela: fixture.nativeElement as HTMLElement,
      folhaDeMusica: fixture.componentInstance as unknown as {
        vocalistas: { nome: string }[];
        escolhida: { set(m: unknown): void };
        tom: { set(t: string): void };
        salvar(evento: Event): Promise<void>;
        tirar(): Promise<void>;
      },
    };
  }

  it('so integrantes com voz podem ser vocalistas', async () => {
    const { folhaDeMusica } = await abrir({ escala, musica: null });
    expect(folhaDeMusica.vocalistas.map((v) => v.nome)).toEqual(['Ana']);
  });

  it('poe a musica escolhida no fim da lista', async () => {
    const { folhaDeMusica } = await abrir({ escala, musica: null });

    folhaDeMusica.escolhida.set(umaMusica({ id: 9 }));
    folhaDeMusica.tom.set('Bb');
    await folhaDeMusica.salvar(new Event('submit'));

    expect(api.definirMusicas).toHaveBeenCalledWith(20, [
      { musicaId: 3, temaId: null, tom: 'G', vocalistaId: null },
      { musicaId: 4, temaId: null, tom: 'G', vocalistaId: null },
      { musicaId: 9, temaId: null, tom: 'Bb', vocalistaId: null },
    ]);
    expect(folha.dismiss).toHaveBeenCalledWith({ escala });
  });

  it('troca a musica no mesmo lugar e tira da lista', async () => {
    const { folhaDeMusica } = await abrir({ escala, musica: escala.musicas[0] });

    folhaDeMusica.tom.set('');
    await folhaDeMusica.salvar(new Event('submit'));
    expect(api.definirMusicas).toHaveBeenLastCalledWith(20, [
      { musicaId: 3, temaId: null, tom: null, vocalistaId: null },
      { musicaId: 4, temaId: null, tom: 'G', vocalistaId: null },
    ]);

    await folhaDeMusica.tirar();
    expect(api.definirMusicas).toHaveBeenLastCalledWith(20, [
      { musicaId: 4, temaId: null, tom: 'G', vocalistaId: null },
    ]);
  });

  it('sem musica escolhida nao chama o backend', async () => {
    const { folhaDeMusica, fixture, tela } = await abrir({ escala, musica: null });

    await folhaDeMusica.salvar(new Event('submit'));
    await fixture.whenStable();
    expect(tela.textContent).toContain('Escolha a música.');
    expect(api.definirMusicas).not.toHaveBeenCalled();
  });

  it('mostra o tom que vale sem escolher: o do vocalista ou o original', async () => {
    const { fixture, tela } = await abrir({ escala, musica: null });
    const tom = () => tela.querySelector('app-campo-de-tom .controle')!.textContent;

    tocarOpcao(tela, 'Noite de Paz');
    await fixture.whenStable();
    expect(tom()).toContain('Bb, o tom original');

    tocarOpcao(tela, 'Ana');
    await fixture.whenStable();
    expect(tom()).toContain('A, o tom de Ana');
  });
});
