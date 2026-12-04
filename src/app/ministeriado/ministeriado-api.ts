import { HttpClient, httpResource, type HttpResourceRef } from '@angular/common/http';
import { Injectable, inject, type Signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type {
  AlterarStatusMinisteriado,
  Ministeriado,
  PaginaDeMinisteriados,
  SalvarMinisteriado,
  StatusMinisteriado,
  TipoMinisteriado,
} from '../api/tipos';

const URL = '/api/v1/ministeriados';

/** Itens por página da lista ("Carregar mais" traz a próxima). */
export const TAMANHO_DA_PAGINA = 20;

/** Filtros da listagem; todos opcionais e combináveis, como no backend. */
export interface FiltrosDeMinisteriados {
  nome?: string;
  funcaoId?: number;
  status?: StatusMinisteriado;
  tipo?: TipoMinisteriado;
}

/** Rotas de ministeriado (por ministério). */
@Injectable({ providedIn: 'root' })
export class MinisteriadoApi {
  private readonly http = inject(HttpClient);

  /** Uma página da lista, buscada de novo quando os filtros ou a página mudam. */
  pagina(
    consulta: Signal<{ filtros: FiltrosDeMinisteriados; pagina: number }>,
  ): HttpResourceRef<PaginaDeMinisteriados | undefined> {
    return httpResource<PaginaDeMinisteriados>(() => {
      const { filtros, pagina } = consulta();
      const params: Record<string, string | number> = { page: pagina, size: TAMANHO_DA_PAGINA };
      for (const [chave, valor] of Object.entries(filtros)) {
        if (valor !== undefined && valor !== '') {
          params[chave] = valor;
        }
      }
      return { url: URL, params };
    });
  }

  /**
   * Os ministeriados ativos de uma vez (até 100, o máximo do backend), para escolher numa
   * lista, como o vocalista de uma música.
   */
  ativos(): HttpResourceRef<PaginaDeMinisteriados | undefined> {
    return httpResource<PaginaDeMinisteriados>(() => ({
      url: URL,
      params: { status: 'ATIVO', page: 0, size: 100 },
    }));
  }

  /** Um ministeriado; `undefined` no id não busca nada (cadastro novo). */
  detalhe(id: Signal<number | undefined>): HttpResourceRef<Ministeriado | undefined> {
    return httpResource<Ministeriado>(() => {
      const valor = id();
      return valor === undefined ? undefined : `${URL}/${valor}`;
    });
  }

  criar(dados: SalvarMinisteriado): Promise<Ministeriado> {
    return firstValueFrom(this.http.post<Ministeriado>(URL, dados));
  }

  alterar(id: number, dados: SalvarMinisteriado): Promise<Ministeriado> {
    return firstValueFrom(this.http.put<Ministeriado>(`${URL}/${id}`, dados));
  }

  alterarStatus(id: number, status: StatusMinisteriado): Promise<Ministeriado> {
    return firstValueFrom(
      this.http.patch<Ministeriado>(`${URL}/${id}/status`, {
        status,
      } satisfies AlterarStatusMinisteriado),
    );
  }

  excluir(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${URL}/${id}`));
  }
}

export const ROTULO_DO_TIPO_MINISTERIADO: Readonly<Record<TipoMinisteriado, string>> = {
  SERVO: 'Servo',
  PREPARACAO: 'Em preparação',
};
