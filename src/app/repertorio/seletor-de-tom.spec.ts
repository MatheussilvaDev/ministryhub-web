import { TestBed } from '@angular/core/testing';

import { tocarOpcao } from '../testes';
import { SeletorDeTom } from './seletor-de-tom';

describe('SeletorDeTom', () => {
  async function abrir(valor: string) {
    const fixture = TestBed.createComponent(SeletorDeTom);
    fixture.componentRef.setInput('value', valor);
    await fixture.whenStable();
    const tela = fixture.nativeElement as HTMLElement;
    const tocar = async (texto: string) => {
      tocarOpcao(tela, texto);
      await fixture.whenStable();
    };
    return { seletor: fixture.componentInstance, tela, tocar };
  }

  it('monta o tom com nota, acidente e modo', async () => {
    const { seletor, tocar } = await abrir('');

    await tocar('F');
    expect(seletor.value()).toBe('F');
    await tocar('sustenido');
    await tocar('Menor');
    expect(seletor.value()).toBe('F#m');
    await tocar('natural');
    expect(seletor.value()).toBe('Fm');
  });

  it('marca as partes do tom que recebe', async () => {
    const { tela } = await abrir('Bb');

    const marcadas = [...tela.querySelectorAll<HTMLInputElement>('input:checked')].map((campo) =>
      campo.parentElement!.textContent?.trim(),
    );
    expect(marcadas).toEqual(['B', 'b', 'Maior']);
  });

  it('acidente antes da nota comeca do do', async () => {
    const { seletor, tocar } = await abrir('');
    await tocar('sustenido');
    expect(seletor.value()).toBe('C#');
  });
});
