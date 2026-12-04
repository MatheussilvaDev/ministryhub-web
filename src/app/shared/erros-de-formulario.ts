import type { FieldTree, ValidationError } from '@angular/forms/signals';

import { ErroApi } from './erro-api';

/**
 * Transforma o erro de uma chamada à API em erros do formulário, para devolver na `action` do
 * `submit()` dos Signal Forms.
 *
 * - Erro de validação (400 com `errors`): cada mensagem vai para o campo de mesmo nome.
 * - Qualquer outro erro da API (404, 409, sem conexão): uma mensagem no formulário inteiro.
 *
 * Erro que não veio da API (bug no código) é relançado, para não virar uma mensagem enganosa.
 */
export function errosDaApi<T>(
  formulario: FieldTree<T>,
  erro: unknown,
): ValidationError.WithOptionalFieldTree[] {
  if (!(erro instanceof ErroApi)) {
    throw erro;
  }
  const campos = formulario as unknown as Record<string, FieldTree<unknown> | undefined>;
  const porCampo = Object.entries(erro.errosDeCampo).map(([campo, mensagem]) => ({
    kind: 'servidor',
    message: mensagem,
    fieldTree: campos[campo] ?? formulario,
  }));
  return porCampo.length > 0 ? porCampo : [{ kind: 'servidor', message: erro.mensagem }];
}
