import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';

import { FiltrosDeMusicasFolha } from './filtros-de-musicas-folha';
import type { FiltrosDeMusicas } from './musica-api';

describe('FiltrosDeMusicasFolha', () => {
  const folha = { dismiss: vi.fn() };

  async function abrir(filtros: FiltrosDeMusicas) {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: MatBottomSheetRef, useValue: folha },
        {
          provide: MAT_BOTTOM_SHEET_DATA,
          useValue: { filtros, temas: [{ id: 4, nome: 'Conversão', ordem: 9, ativo: true }] },
        },
      ],
    });
    const fixture = TestBed.createComponent(FiltrosDeMusicasFolha);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    const opcao = (rotulo: string) =>
      [...tela.querySelectorAll('label')]
        .find((label) => label.textContent?.includes(rotulo))!
        .querySelector('input')!;
    const tocar = async (rotulo: string) => {
      [...tela.querySelectorAll('button')].find((b) => b.textContent?.includes(rotulo))!.click();
      await fixture.whenStable();
    };
    return { opcao, tocar };
  }

  it('devolve o tema e a situacao escolhidos', async () => {
    const { opcao, tocar } = await abrir({});
    expect(opcao('Todos').checked).toBe(true);
    expect(opcao('Ativas').checked).toBe(true);

    opcao('Conversão').click();
    opcao('Desativadas').click();
    await tocar('Aplicar');

    expect(folha.dismiss).toHaveBeenCalledWith({ temaId: 4, ativa: false });
  });

  it('abre com os filtros atuais e limpar volta para todos os temas e as ativas', async () => {
    const { opcao, tocar } = await abrir({ temaId: 4, ativa: false });
    expect(opcao('Conversão').checked).toBe(true);
    expect(opcao('Desativadas').checked).toBe(true);

    await tocar('Limpar');
    expect(opcao('Todos').checked).toBe(true);
    await tocar('Aplicar');

    expect(folha.dismiss).toHaveBeenCalledWith({ temaId: undefined, ativa: undefined });
  });
});
