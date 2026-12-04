import { HttpErrorResponse } from '@angular/common/http';

import { ErroApi, MENSAGEM_SEM_CONEXAO } from './erro-api';

describe('ErroApi', () => {
  it('le a mensagem e os erros de campo do ProblemDetail', () => {
    const erro = ErroApi.de(
      new HttpErrorResponse({
        status: 400,
        error: {
          type: 'urn:ministryhub:problem:validacao',
          detail: 'Um ou mais campos estão inválidos.',
          errors: { nome: 'Nome é obrigatório.' },
        },
      }),
    );

    expect(erro.status).toBe(400);
    expect(erro.mensagem).toBe('Um ou mais campos estão inválidos.');
    expect(erro.errosDeCampo).toEqual({ nome: 'Nome é obrigatório.' });
  });

  it('usa a mensagem do backend num 409', () => {
    const erro = ErroApi.de(
      new HttpErrorResponse({
        status: 409,
        error: { detail: 'Ministério inativo não aceita alterações.' },
      }),
    );

    expect(erro.mensagem).toBe('Ministério inativo não aceita alterações.');
    expect(erro.errosDeCampo).toEqual({});
  });

  it.each([0, 500, 503])('troca a mensagem por uma generica quando o status e %i', (status) => {
    const erro = ErroApi.de(
      new HttpErrorResponse({ status, error: { detail: 'NullPointerException' } }),
    );

    expect(erro.mensagem).toBe(MENSAGEM_SEM_CONEXAO);
  });

  it('usa a mensagem generica quando o corpo nao e um ProblemDetail', () => {
    const erro = ErroApi.de(
      new HttpErrorResponse({ status: 404, error: '<html>Not Found</html>' }),
    );

    expect(erro.mensagem).toBe(MENSAGEM_SEM_CONEXAO);
  });
});
