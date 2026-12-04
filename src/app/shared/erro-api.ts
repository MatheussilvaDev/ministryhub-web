import { HttpErrorResponse } from '@angular/common/http';

import type { Problema } from '../api/tipos';

export const MENSAGEM_SEM_CONEXAO = 'Não foi possível falar com o servidor. Tente de novo.';

/**
 * Um erro da API já lido. Toda chamada HTTP que falha chega às telas assim (ver
 * `erroInterceptor`), com a mensagem do backend em português, que a tela mostra sem reescrever.
 */
export class ErroApi extends Error {
  constructor(
    /** Status HTTP; 0 quando o servidor nem respondeu. */
    readonly status: number,
    readonly mensagem: string,
    /** Só em erro de validação (400): a mensagem de cada campo inválido. */
    readonly errosDeCampo: Readonly<Record<string, string>> = {},
  ) {
    super(mensagem);
    this.name = 'ErroApi';
  }

  static de(resposta: HttpErrorResponse): ErroApi {
    const problema = ehProblema(resposta.error) ? resposta.error : null;
    if (resposta.status === 0 || resposta.status >= 500 || !problema?.detail) {
      return new ErroApi(resposta.status, MENSAGEM_SEM_CONEXAO);
    }
    return new ErroApi(resposta.status, problema.detail, problema.errors ?? {});
  }
}

function ehProblema(corpo: unknown): corpo is Problema {
  return typeof corpo === 'object' && corpo !== null && 'detail' in corpo;
}
