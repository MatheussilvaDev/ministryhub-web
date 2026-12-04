import { HttpClient, httpResource, type HttpResourceRef } from '@angular/common/http';
import { Injectable, inject, type Signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type { AlterarStatusFuncao, Funcao, SalvarFuncao, TipoFuncao } from '../api/tipos';

const URL = '/api/v1/funcoes';

/** Rotas de função (por ministério; o cabeçalho vem do `ministerioInterceptor`). */
@Injectable({ providedIn: 'root' })
export class FuncaoApi {
  private readonly http = inject(HttpClient);

  /**
   * Lista que se recarrega sozinha quando o filtro muda. `ativa` indefinido lista todas.
   * Chame num contexto de injeção (ex.: inicializando um campo do componente).
   */
  lista(ativa: Signal<boolean | undefined>): HttpResourceRef<Funcao[]> {
    return httpResource<Funcao[]>(
      () => {
        const filtro = ativa();
        const params: Record<string, boolean> = filtro === undefined ? {} : { ativa: filtro };
        return { url: URL, params };
      },
      { defaultValue: [] },
    );
  }

  criar(nome: string, tipo: TipoFuncao): Promise<Funcao> {
    return firstValueFrom(this.http.post<Funcao>(URL, { nome, tipo } satisfies SalvarFuncao));
  }

  alterar(id: number, nome: string, tipo: TipoFuncao): Promise<Funcao> {
    return firstValueFrom(
      this.http.put<Funcao>(`${URL}/${id}`, { nome, tipo } satisfies SalvarFuncao),
    );
  }

  alterarStatus(id: number, ativa: boolean): Promise<Funcao> {
    return firstValueFrom(
      this.http.patch<Funcao>(`${URL}/${id}/status`, { ativa } satisfies AlterarStatusFuncao),
    );
  }

  excluir(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${URL}/${id}`));
  }
}

/** Como cada tipo aparece na tela. */
export const ROTULO_DO_TIPO: Readonly<Record<TipoFuncao, string>> = {
  VOZ: 'Voz',
  INSTRUMENTO: 'Instrumento',
  OUTRO: 'Outro',
};
