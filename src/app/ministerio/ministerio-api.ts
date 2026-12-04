import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type {
  AlterarStatusMinisterio,
  Ministerio,
  SalvarMinisterio,
  StatusMinisterio,
} from '../api/tipos';

const URL = '/api/v1/ministerios';

/** Rotas globais de ministério. Escritas devolvem `Promise`, para encaixar no `submit()`. */
@Injectable({ providedIn: 'root' })
export class MinisterioApi {
  private readonly http = inject(HttpClient);

  criar(nome: string): Promise<Ministerio> {
    return firstValueFrom(this.http.post<Ministerio>(URL, { nome } satisfies SalvarMinisterio));
  }

  buscar(id: number): Promise<Ministerio> {
    return firstValueFrom(this.http.get<Ministerio>(`${URL}/${id}`));
  }

  renomear(id: number, nome: string): Promise<Ministerio> {
    return firstValueFrom(
      this.http.put<Ministerio>(`${URL}/${id}`, { nome } satisfies SalvarMinisterio),
    );
  }

  alterarStatus(id: number, status: StatusMinisterio): Promise<Ministerio> {
    return firstValueFrom(
      this.http.patch<Ministerio>(`${URL}/${id}/status`, {
        status,
      } satisfies AlterarStatusMinisterio),
    );
  }
}
