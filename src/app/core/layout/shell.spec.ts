import { TestBed } from '@angular/core/testing';
import { ApplicationRef, Component } from '@angular/core';
import { provideRouter, Router } from '@angular/router';

import { umMinisterio } from '../../testes';
import { MinisterioAtual } from '../ministerio-atual';
import { Shell } from './shell';

@Component({ template: '' })
class Vazia {}

describe('Shell', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'm/:id',
            children: [
              { path: 'funcoes', component: Vazia },
              { path: 'escalas', component: Vazia },
            ],
          },
        ]),
      ],
    });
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

  it('destaca "Mais" nas telas que se abrem a partir dele', async () => {
    const tela = await abrir('ATIVO');
    const mais = () =>
      [...tela.querySelectorAll('nav a')].find((a) => a.textContent?.includes('Mais'))!;

    await TestBed.inject(Router).navigateByUrl('/m/7/funcoes');
    await TestBed.inject(ApplicationRef).whenStable();
    expect(mais().classList).toContain('destacado');

    await TestBed.inject(Router).navigateByUrl('/m/7/escalas');
    await TestBed.inject(ApplicationRef).whenStable();
    expect(mais().classList).not.toContain('destacado');
  });
});
