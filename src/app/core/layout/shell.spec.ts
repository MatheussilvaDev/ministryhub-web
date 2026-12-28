import { BreakpointObserver } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { ApplicationRef, Component } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';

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
              { path: 'ministeriados/:id', component: Vazia },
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
    const itens = [...tela.querySelectorAll('nav.navegacao a')].map((a) => a.textContent?.trim());
    expect(itens).toEqual([
      expect.stringContaining('Início'),
      expect.stringContaining('Escalas'),
      expect.stringContaining('Repertório'),
      expect.stringContaining('Ministério'),
    ]);
    expect(tela.querySelector('.faixa-inativo')).toBeNull();
  });

  it('avisa que o ministerio inativo e so leitura', async () => {
    const tela = await abrir('INATIVO');

    expect(tela.querySelector('.faixa-inativo')?.textContent).toContain('só leitura');
  });

  it('destaca "Ministério" nos cadastros que se abrem a partir dele', async () => {
    const tela = await abrir('ATIVO');
    const ministerio = () =>
      [...tela.querySelectorAll('nav.navegacao a')].find((a) =>
        a.textContent?.includes('Ministério'),
      )!;

    for (const url of ['/m/7/funcoes', '/m/7/ministeriados/3']) {
      await TestBed.inject(Router).navigateByUrl(url);
      await TestBed.inject(ApplicationRef).whenStable();
      expect(ministerio().classList).toContain('destacado');
    }

    await TestBed.inject(Router).navigateByUrl('/m/7/escalas');
    await TestBed.inject(ApplicationRef).whenStable();
    expect(ministerio().classList).not.toContain('destacado');
  });

  it('no celular, o menu lateral tem os destinos, os cadastros e a troca de ministerio', async () => {
    const tela = await abrir('ATIVO');

    expect(tela.querySelector('button[aria-label="Abrir o menu"]')).not.toBeNull();
    const menu = [...tela.querySelectorAll('mat-sidenav [mat-list-item]')].map((item) =>
      item.textContent?.trim(),
    );
    expect(menu).toEqual([
      expect.stringContaining('Início'),
      expect.stringContaining('Escalas'),
      expect.stringContaining('Repertório'),
      expect.stringContaining('Ministério'),
      expect.stringContaining('Ministeriados'),
      expect.stringContaining('Funções'),
      expect.stringContaining('Temas'),
      expect.stringContaining('Trocar ministério'),
    ]);
  });

  describe('no computador', () => {
    beforeEach(() => {
      TestBed.overrideProvider(BreakpointObserver, {
        useValue: { observe: () => of({ matches: true, breakpoints: {} }) },
      });
    });

    function menuAberto(tela: HTMLElement) {
      return tela.querySelector('mat-sidenav')?.classList.contains('mat-drawer-opened');
    }

    it('esconde e mostra o menu lateral, e lembra a escolha', async () => {
      const tela = await abrir('ATIVO');
      expect(menuAberto(tela)).toBe(true);
      expect(tela.querySelector('button[aria-label="Mostrar o menu"]')).toBeNull();

      tela.querySelector<HTMLButtonElement>('button[aria-label="Esconder o menu"]')!.click();
      await TestBed.inject(ApplicationRef).whenStable();
      expect(menuAberto(tela)).toBe(false);
      expect(localStorage.getItem('ministryhub.menuEscondido')).toBe('sim');

      tela.querySelector<HTMLButtonElement>('button[aria-label="Mostrar o menu"]')!.click();
      await TestBed.inject(ApplicationRef).whenStable();
      expect(menuAberto(tela)).toBe(true);
      expect(localStorage.getItem('ministryhub.menuEscondido')).toBeNull();
    });

    it('abre com o menu escondido se foi a ultima escolha', async () => {
      localStorage.setItem('ministryhub.menuEscondido', 'sim');
      const tela = await abrir('ATIVO');

      expect(menuAberto(tela)).toBe(false);
      expect(tela.querySelector('button[aria-label="Mostrar o menu"]')).not.toBeNull();
    });
  });
});
