import { TestBed } from '@angular/core/testing';

import { umMinisterio } from '../testes';
import { CHAVE_MINISTERIOS, MinisterioAtual } from './ministerio-atual';

describe('MinisterioAtual', () => {
  beforeEach(() => localStorage.clear());

  function servico(): MinisterioAtual {
    return TestBed.inject(MinisterioAtual);
  }

  it('escolhe o ministerio e o guarda no topo da lista deste navegador', () => {
    const ministerios = servico();

    ministerios.selecionar(umMinisterio({ id: 1, nome: 'A' }));
    ministerios.selecionar(umMinisterio({ id: 2, nome: 'B' }));
    ministerios.selecionar(umMinisterio({ id: 1, nome: 'A renomeado' }));

    expect(ministerios.atual()?.id).toBe(1);
    expect(ministerios.usados()).toEqual([
      { id: 1, nome: 'A renomeado' },
      { id: 2, nome: 'B' },
    ]);
    expect(JSON.parse(localStorage.getItem(CHAVE_MINISTERIOS)!)).toEqual(ministerios.usados());
  });

  it('le a lista gravada ao iniciar', () => {
    localStorage.setItem(CHAVE_MINISTERIOS, JSON.stringify([{ id: 3, nome: 'C' }]));

    expect(servico().usados()).toEqual([{ id: 3, nome: 'C' }]);
  });

  it('ignora o que foi gravado num formato inesperado', () => {
    localStorage.setItem(CHAVE_MINISTERIOS, '[{"id":"3"},{"id":4,"nome":"D"},null]');

    expect(servico().usados()).toEqual([{ id: 4, nome: 'D' }]);
  });

  it('ignora JSON invalido', () => {
    localStorage.setItem(CHAVE_MINISTERIOS, '{quebrado');

    expect(servico().usados()).toEqual([]);
  });

  it('esquecer o ministerio atual tira ele da lista e da selecao', () => {
    const ministerios = servico();
    ministerios.selecionar(umMinisterio({ id: 1 }));

    ministerios.esquecer(1);

    expect(ministerios.atual()).toBeNull();
    expect(ministerios.usados()).toEqual([]);
  });

  it('ministerio inativo fica so leitura', () => {
    const ministerios = servico();

    ministerios.selecionar(umMinisterio({ status: 'INATIVO' }));

    expect(ministerios.somenteLeitura()).toBe(true);
  });
});
