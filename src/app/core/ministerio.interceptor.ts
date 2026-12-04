import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { MinisterioAtual } from './ministerio-atual';

export const CABECALHO_MINISTERIO = 'X-Ministerio-Id';

/**
 * Até o login, o backend sabe de qual ministério são os dados pelo cabeçalho `X-Ministerio-Id`.
 * Este interceptor o acrescenta às rotas por ministério, com o ministério escolhido na tela.
 */
export const ministerioInterceptor: HttpInterceptorFn = (requisicao, proximo) => {
  const ministerio = inject(MinisterioAtual).atual();
  if (!ministerio || !ehRotaPorMinisterio(requisicao.url)) {
    return proximo(requisicao);
  }
  return proximo(
    requisicao.clone({ setHeaders: { [CABECALHO_MINISTERIO]: String(ministerio.id) } }),
  );
};

/** Toda rota da API é por ministério, menos `/ministerios/**` (as mesmas `RotasGlobais` do backend). */
export function ehRotaPorMinisterio(url: string): boolean {
  return url.startsWith('/api/v1/') && !/^\/api\/v1\/ministerios(\/|$|\?)/.test(url);
}
