import { Injector, runInInjectionContext, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { TestBed } from '@angular/core/testing';

import { ErroApi } from './erro-api';
import { errosDaApi } from './erros-de-formulario';

describe('errosDaApi', () => {
  function umFormulario() {
    return runInInjectionContext(TestBed.inject(Injector), () =>
      form(signal({ nome: '', email: '' })),
    );
  }

  it('manda cada erro de validacao para o campo de mesmo nome', () => {
    const formulario = umFormulario();

    const erros = errosDaApi(
      formulario,
      new ErroApi(400, 'Um ou mais campos estão inválidos.', { email: 'E-mail inválido.' }),
    );

    expect(erros).toEqual([
      { kind: 'servidor', message: 'E-mail inválido.', fieldTree: formulario.email },
    ]);
  });

  it('poe no formulario inteiro um erro sem campo', () => {
    const erros = errosDaApi(
      umFormulario(),
      new ErroApi(409, 'Já existe uma função com este nome.'),
    );

    expect(erros).toEqual([{ kind: 'servidor', message: 'Já existe uma função com este nome.' }]);
  });

  it('relanca o que nao veio da API', () => {
    const bug = new TypeError('x is undefined');

    expect(() => errosDaApi(umFormulario(), bug)).toThrow(bug);
  });
});
