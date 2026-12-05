import { HttpClient, httpResource, type HttpResourceRef } from '@angular/common/http';
import { Injectable, inject, type Signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type { AlterarStatusTema, Tema, SalvarTema } from '../api/tipos';

const URL = '/api/v1/temas';

/** Rotas de tema (por ministério). */
@Injectable({ providedIn: 'root' })
export class TemaApi {
  private readonly http = inject(HttpClient);

  /** Ordenada pela ordem da lista. `ativo` indefinido lista todos. */
  lista(ativo: Signal<boolean | undefined>): HttpResourceRef<Tema[]> {
    return httpResource<Tema[]>(
      () => {
        const filtro = ativo();
        const params: Record<string, boolean> = filtro === undefined ? {} : { ativo: filtro };
        return { url: URL, params };
      },
      { defaultValue: [] },
    );
  }

  criar(nome: string, ordem: number): Promise<Tema> {
    return firstValueFrom(this.http.post<Tema>(URL, { nome, ordem } satisfies SalvarTema));
  }

  alterar(id: number, nome: string, ordem: number): Promise<Tema> {
    return firstValueFrom(
      this.http.put<Tema>(`${URL}/${id}`, {
        nome,
        ordem,
      } satisfies SalvarTema),
    );
  }

  alterarStatus(id: number, ativo: boolean): Promise<Tema> {
    return firstValueFrom(
      this.http.patch<Tema>(`${URL}/${id}/status`, {
        ativo,
      } satisfies AlterarStatusTema),
    );
  }

  excluir(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${URL}/${id}`));
  }
}
