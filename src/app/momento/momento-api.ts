import { HttpClient, httpResource, type HttpResourceRef } from '@angular/common/http';
import { Injectable, inject, type Signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type {
  AlterarStatusMomentoLiturgico,
  MomentoLiturgico,
  SalvarMomentoLiturgico,
} from '../api/tipos';

const URL = '/api/v1/momentos';

/** Rotas de momento litúrgico (por ministério). */
@Injectable({ providedIn: 'root' })
export class MomentoApi {
  private readonly http = inject(HttpClient);

  /** Ordenada pela ordem na celebração. `ativo` indefinido lista todos. */
  lista(ativo: Signal<boolean | undefined>): HttpResourceRef<MomentoLiturgico[]> {
    return httpResource<MomentoLiturgico[]>(
      () => {
        const filtro = ativo();
        const params: Record<string, boolean> = filtro === undefined ? {} : { ativo: filtro };
        return { url: URL, params };
      },
      { defaultValue: [] },
    );
  }

  criar(nome: string, ordem: number): Promise<MomentoLiturgico> {
    return firstValueFrom(
      this.http.post<MomentoLiturgico>(URL, { nome, ordem } satisfies SalvarMomentoLiturgico),
    );
  }

  alterar(id: number, nome: string, ordem: number): Promise<MomentoLiturgico> {
    return firstValueFrom(
      this.http.put<MomentoLiturgico>(`${URL}/${id}`, {
        nome,
        ordem,
      } satisfies SalvarMomentoLiturgico),
    );
  }

  alterarStatus(id: number, ativo: boolean): Promise<MomentoLiturgico> {
    return firstValueFrom(
      this.http.patch<MomentoLiturgico>(`${URL}/${id}/status`, {
        ativo,
      } satisfies AlterarStatusMomentoLiturgico),
    );
  }

  excluir(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${URL}/${id}`));
  }
}
