import type { CdkDragDrop } from '@angular/cdk/drag-drop';
import { TestBed } from '@angular/core/testing';

import type { MusicaDaEscala } from '../api/tipos';
import { MusicasDaEscala } from './musicas-da-escala';

describe('MusicasDaEscala', () => {
  const musica = (ordem: number, titulo: string): MusicaDaEscala => ({
    ordem,
    musicaId: ordem * 10,
    titulo,
    momento: 'Comunhão',
    vocalista: 'Ana',
    tom: 'G',
  });
  const musicas = [musica(1, 'Entrada'), musica(2, 'Santo'), musica(3, 'Final')];

  async function mostrar(editavel: boolean) {
    const fixture = TestBed.createComponent(MusicasDaEscala);
    fixture.componentRef.setInput('musicas', musicas);
    fixture.componentRef.setInput('editavel', editavel);
    await fixture.whenStable();
    return fixture;
  }

  it('emite a lista inteira na ordem nova ao soltar', async () => {
    const fixture = await mostrar(true);
    const emitidas: MusicaDaEscala[][] = [];
    fixture.componentInstance.reordenar.subscribe((lista) => emitidas.push(lista));

    (
      fixture.componentInstance as unknown as { soltar(e: Partial<CdkDragDrop<unknown>>): void }
    ).soltar({ previousIndex: 2, currentIndex: 0 });

    expect(emitidas).toHaveLength(1);
    expect(emitidas[0].map((m) => m.titulo)).toEqual(['Final', 'Entrada', 'Santo']);
    expect(musicas.map((m) => m.titulo)).toEqual(['Entrada', 'Santo', 'Final']);
  });

  it('soltar no mesmo lugar nao emite nada', async () => {
    const fixture = await mostrar(true);
    const emitir = vi.fn();
    fixture.componentInstance.reordenar.subscribe(emitir);

    (
      fixture.componentInstance as unknown as { soltar(e: Partial<CdkDragDrop<unknown>>): void }
    ).soltar({ previousIndex: 1, currentIndex: 1 });

    expect(emitir).not.toHaveBeenCalled();
  });

  it('so leitura mostra a ordem no lugar da alca e nao abre a musica', async () => {
    const fixture = await mostrar(false);
    const tela = fixture.nativeElement as HTMLElement;

    expect(tela.querySelector('[cdkDragHandle]')).toBeNull();
    expect(tela.querySelector('.ordem')?.textContent).toBe('1');
    expect(tela.querySelector<HTMLButtonElement>('.conteudo')!.disabled).toBe(true);
    expect(tela.textContent).toContain('Comunhão · Ana');
  });
});
