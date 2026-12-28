import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { MinisterioAtual } from '../../core/ministerio-atual';
import { ErroApi } from '../../shared/erro-api';
import { umMinisterio } from '../../testes';
import { MinisterioApi } from '../ministerio-api';
import { InicioPage } from './inicio-page';

describe('InicioPage', () => {
  const criar = vi.fn();
  const buscar = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    criar.mockReset();
    buscar.mockReset();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: MinisterioApi, useValue: { criar, buscar } }],
    });
  });

  async function abrirTela() {
    const fixture = TestBed.createComponent(InicioPage);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;

    async function digitar(rotulo: string, valor: string) {
      const campo = [...tela.querySelectorAll('mat-form-field')]
        .find((f) => f.querySelector('mat-label')?.textContent?.trim() === rotulo)!
        .querySelector('input')!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    }

    async function clicar(texto: string) {
      [...tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === texto)!.click();
      await fixture.whenStable();
    }

    return { tela, digitar, clicar };
  }

  it('cria o ministerio e mostra o codigo para guardar', async () => {
    criar.mockResolvedValue(umMinisterio({ id: 42, nome: 'Maranathá' }));
    const { tela, digitar, clicar } = await abrirTela();

    await digitar('Nome do ministério', '  Maranathá  ');
    await clicar('Criar');

    expect(criar).toHaveBeenCalledWith('Maranathá');
    expect(tela.querySelector('[data-testid="codigo-criado"]')?.textContent).toBe('42');
    expect(TestBed.inject(MinisterioAtual).usados()).toEqual([{ id: 42, nome: 'Maranathá' }]);
  });

  it('nao chama a API com o nome vazio', async () => {
    const { tela, clicar } = await abrirTela();

    await clicar('Criar');

    expect(criar).not.toHaveBeenCalled();
    expect(tela.textContent).toContain('Informe o nome do ministério.');
  });

  it('mostra no campo do codigo o 404 de um ministerio que nao existe', async () => {
    buscar.mockRejectedValue(new ErroApi(404, 'Ministério não encontrado.'));
    const { tela, digitar, clicar } = await abrirTela();

    await digitar('Código', '999');
    await clicar('Abrir');

    expect(buscar).toHaveBeenCalledWith(999);
    expect(tela.textContent).toContain('Ministério não encontrado.');
  });

  it('abre o ministerio pelo codigo', async () => {
    buscar.mockResolvedValue(umMinisterio({ id: 5 }));
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const { digitar, clicar } = await abrirTela();

    await digitar('Código', '5');
    await clicar('Abrir');

    expect(navegar).toHaveBeenCalledWith(['/m', 5]);
    expect(TestBed.inject(MinisterioAtual).atual()?.id).toBe(5);
  });

  it('lista os ministerios ja abertos neste aparelho', async () => {
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ id: 3, nome: 'Coral' }));
    const { tela } = await abrirTela();

    expect(tela.textContent).toContain('Neste aparelho');
    expect(tela.textContent).toContain('Coral');
  });

  it('esquece um ministerio deste aparelho', async () => {
    const ministerios = TestBed.inject(MinisterioAtual);
    ministerios.selecionar(umMinisterio({ id: 3, nome: 'Coral' }));
    ministerios.selecionar(umMinisterio({ id: 4, nome: 'Jovem' }));
    const { tela } = await abrirTela();

    tela
      .querySelector<HTMLButtonElement>('button[aria-label="Esquecer Coral neste aparelho"]')!
      .click();
    await TestBed.inject(ApplicationRef).whenStable();

    expect(ministerios.usados()).toEqual([{ id: 4, nome: 'Jovem' }]);
    expect(tela.textContent).not.toContain('Coral');
  });
});
