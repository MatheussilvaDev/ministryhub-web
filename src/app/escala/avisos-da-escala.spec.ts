import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { AvisoDaEscala } from '../api/tipos';
import { AvisosDaEscala } from './avisos-da-escala';

describe('AvisosDaEscala', () => {
  async function mostrar(avisos: AvisoDaEscala[]) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(AvisosDaEscala);
    fixture.componentRef.setInput('avisos', avisos);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('mostra um item por aviso, com o icone do tipo', async () => {
    const tela = await mostrar([
      { tipo: 'CONFLITO_HORARIO', mensagem: 'Ana também está em "Casamento".', escalaId: 21 },
      {
        tipo: 'CONFLITO_HORARIO_OUTRO_MINISTERIO',
        mensagem: 'Esta pessoa já está escalada em outro compromisso neste horário.',
        ministeriadoId: 5,
      },
      { tipo: 'FUNCAO_SO_PREPARACAO', mensagem: 'A função Violão está só com...', funcaoId: 2 },
      { tipo: 'INTEGRANTE_RECUSOU', mensagem: 'Bruno recusou a escala.' },
      { tipo: 'MINISTERIADO_INATIVO', mensagem: 'Carla está inativo.' },
    ]);

    const itens = [...tela.querySelectorAll('li')];
    expect(itens).toHaveLength(5);
    expect(itens.map((item) => item.querySelector('mat-icon')?.textContent?.trim())).toEqual([
      'event_busy',
      'event_busy',
      'school',
      'person_remove',
      'person_off',
    ]);
  });

  it('so o conflito no mesmo ministerio aponta para a outra escala', async () => {
    const tela = await mostrar([
      { tipo: 'CONFLITO_HORARIO', mensagem: 'Conflito.', escalaId: 21 },
      { tipo: 'CONFLITO_HORARIO_OUTRO_MINISTERIO', mensagem: 'Outro compromisso.' },
    ]);

    const links = [...tela.querySelectorAll('a')];
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe('/21');
  });

  it('sem avisos nao mostra nada', async () => {
    const tela = await mostrar([]);
    expect(tela.querySelector('ul')).toBeNull();
  });
});
