import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { MinisterioApi } from '../ministerio/ministerio-api';
import { Avisos } from '../shared/avisos';
import { ErroApi } from '../shared/erro-api';
import { MinisterioAtual } from './ministerio-atual';

/**
 * Protege as rotas `/m/:ministerioId/...`: carrega o ministério do endereço antes de abrir a
 * tela. Assim um link compartilhado abre o ministério certo, e um código que não existe volta
 * para a tela inicial.
 *
 * Tudo o que vem de `inject()` é pego antes do `await`: depois dele, o contexto de injeção acabou.
 */
export const ministerioGuard: CanActivateFn = async (rota) => {
  const router = inject(Router);
  const atual = inject(MinisterioAtual);
  const api = inject(MinisterioApi);
  const avisos = inject(Avisos);
  const id = Number(rota.paramMap.get('ministerioId'));

  if (!Number.isSafeInteger(id) || id < 1) {
    return router.parseUrl('/');
  }
  if (atual.atual()?.id === id) {
    return true;
  }
  try {
    atual.selecionar(await api.buscar(id));
    return true;
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 404) {
      atual.esquecer(id);
    }
    avisos.erro(erro);
    return router.parseUrl('/');
  }
};
