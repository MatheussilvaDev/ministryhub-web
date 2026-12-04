import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { umMinisterio } from '../../testes';
import { MinisterioAtual } from '../ministerio-atual';
import { Shell } from './shell';

describe('Shell', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  async function abrir(status: 'ATIVO' | 'INATIVO') {
    TestBed.inject(MinisterioAtual).selecionar(umMinisterio({ nome: 'Maranathá', status }));
    const fixture = TestBed.createComponent(Shell);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('mostra o ministerio atual e a navegacao principal', async () => {
    const tela = await abrir('ATIVO');

    expect(tela.querySelector('.seletor')?.textContent).toContain('Maranathá');
    const itens = [...tela.querySelectorAll('nav a')].map((a) => a.textContent?.trim());
    expect(itens).toEqual([
      expect.stringContaining('Escalas'),
      expect.stringContaining('Ministeriados'),
      expect.stringContaining('Repertório'),
      expect.stringContaining('Mais'),
    ]);
    expect(tela.querySelector('.faixa-inativo')).toBeNull();
  });

  it('avisa que o ministerio inativo e so leitura', async () => {
    const tela = await abrir('INATIVO');

    expect(tela.querySelector('.faixa-inativo')?.textContent).toContain('só leitura');
  });
});
