import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

import { ErroApi } from '../shared/erro-api';

/**
 * Converte toda falha HTTP em {@link ErroApi}, lendo o `ProblemDetail` do backend. Não mostra
 * nada: quem chamou decide se o erro vai para um campo, para o topo do formulário ou para um aviso.
 */
export const erroInterceptor: HttpInterceptorFn = (requisicao, proximo) =>
  proximo(requisicao).pipe(
    catchError((erro: unknown) =>
      throwError(() => (erro instanceof HttpErrorResponse ? ErroApi.de(erro) : erro)),
    ),
  );
