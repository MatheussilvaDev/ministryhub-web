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
              { path: 'escalas/nova', component: Vazia, data: { formulario: true } },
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

    expect(tela.querySelector('.topo')?.textContent).toContain('Maranathá');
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

  it('no celular, o formulario em tela inteira fica sem topo e sem barra', async () => {
    const tela = await abrir('ATIVO');

    await TestBed.inject(Router).navigateByUrl('/m/7/escalas/nova');
    await TestBed.inject(ApplicationRef).whenStable();
    expect(tela.querySelector('.topo')).toBeNull();
    expect(tela.querySelector('nav.navegacao')).toBeNull();

    await TestBed.inject(Router).navigateByUrl('/m/7/escalas');
    await TestBed.inject(ApplicationRef).whenStable();
    expect(tela.querySelector('.topo')).not.toBeNull();
    expect(tela.querySelector('nav.navegacao')).not.toBeNull();
  });

  it('no celular, o menu lateral tem os destinos, as configuracoes e o sair', async () => {
    const tela = await abrir('ATIVO');

    expect(tela.querySelector('button[aria-label="Abrir o menu"]')).not.toBeNull();
    const menu = [...tela.querySelectorAll('mat-sidenav [mat-list-item]')].map((item) =>
      item.textContent?.trim(),
    );
    expect(menu).toEqual([
      expect.stringContaining('Início'),
      expect.stringContaining('Escalas'),
      expect.stringContaining('Repertório'),
      expect.stringContaining('Ministeriados'),
      expect.stringContaining('Ministério'),
      expect.stringContaining('Funções'),
      expect.stringContaining('Temas'),
      expect.stringContaining('Sair'),
    ]);
    expect(tela.querySelector('mat-sidenav .grupo')?.textContent).toBe('Configurações');
  });

  it('sair volta para a tela inicial', async () => {
    const tela = await abrir('ATIVO');
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    tela.querySelector<HTMLButtonElement>('mat-action-list button')!.click();

    expect(navegar).toHaveBeenCalledWith('/');
  });

  it('no computador, o menu fica aberto e encolhido, sem topo nem barra inferior', async () => {
    TestBed.overrideProvider(BreakpointObserver, {
      useValue: { observe: () => of({ matches: true, breakpoints: {} }) },
    });
    const tela = await abrir('ATIVO');

    const menu = tela.querySelector('mat-sidenav');
    expect(menu?.classList).toContain('mat-drawer-opened');
    expect(menu?.classList).toContain('recolhivel');
    expect(menu?.querySelector('.ministerio-atual')?.textContent).toContain('Maranathá');
    expect(menu?.querySelector('mat-action-list')?.textContent).toContain('Sair');
    expect(tela.querySelector('.topo')).toBeNull();
    expect(tela.querySelector('nav.navegacao')).toBeNull();
  });
});
