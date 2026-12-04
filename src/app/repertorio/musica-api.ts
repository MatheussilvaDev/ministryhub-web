import { HttpClient, httpResource, type HttpResourceRef } from '@angular/common/http';
import { Injectable, inject, type Signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type {
  AlterarStatusMusica,
  DefinirTomVocalista,
  Musica,
  PaginaDeExecucoes,
  PaginaDeMusicas,
  SalvarMusica,
} from '../api/tipos';

const URL = '/api/v1/musicas';

/** Itens por página das listas ("Carregar mais" traz a próxima). */
export const TAMANHO_DA_PAGINA = 20;

/**
 * Filtros da lista de músicas. Sem `ativa`, o backend lista as ativas; não há "todas".
 */
export interface FiltrosDeMusicas {
  busca?: string;
  momentoId?: number;
  ativa?: boolean;
}

/** Rotas de música do repertório (por ministério). */
@Injectable({ providedIn: 'root' })
export class MusicaApi {
  private readonly http = inject(HttpClient);

  /** Uma página da lista, buscada de novo quando os filtros ou a página mudam. */
  pagina(
    consulta: Signal<{ filtros: FiltrosDeMusicas; pagina: number }>,
  ): HttpResourceRef<PaginaDeMusicas | undefined> {
    return httpResource<PaginaDeMusicas>(() => {
      const { filtros, pagina } = consulta();
      const params: Record<string, string | number | boolean> = {
        page: pagina,
        size: TAMANHO_DA_PAGINA,
      };
      for (const [chave, valor] of Object.entries(filtros)) {
        if (valor !== undefined && valor !== '') {
          params[chave] = valor;
        }
      }
      return { url: URL, params };
    });
  }

  /** Uma música; `undefined` no id não busca nada (cadastro novo). */
  detalhe(id: Signal<number | undefined>): HttpResourceRef<Musica | undefined> {
    return httpResource<Musica>(() => {
      const valor = id();
      return valor === undefined ? undefined : `${URL}/${valor}`;
    });
  }

  /** Escalas realizadas em que a música foi tocada, da mais recente para a mais antiga. */
  execucoes(
    consulta: Signal<{ id: number; pagina: number } | undefined>,
  ): HttpResourceRef<PaginaDeExecucoes | undefined> {
    return httpResource<PaginaDeExecucoes>(() => {
      const valor = consulta();
      return valor === undefined
        ? undefined
        : {
            url: `${URL}/${valor.id}/execucoes`,
            params: { page: valor.pagina, size: TAMANHO_DA_PAGINA },
          };
    });
  }

  criar(dados: SalvarMusica): Promise<Musica> {
    return firstValueFrom(this.http.post<Musica>(URL, dados));
  }

  alterar(id: number, dados: SalvarMusica): Promise<Musica> {
    return firstValueFrom(this.http.put<Musica>(`${URL}/${id}`, dados));
  }

  alterarStatus(id: number, ativa: boolean): Promise<Musica> {
    return firstValueFrom(
      this.http.patch<Musica>(`${URL}/${id}/status`, { ativa } satisfies AlterarStatusMusica),
    );
  }

  excluir(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${URL}/${id}`));
  }

  /** Cria ou troca o tom do vocalista; devolve a música com os tons atualizados. */
  definirTom(id: number, ministeriadoId: number, tom: string): Promise<Musica> {
    return firstValueFrom(
      this.http.put<Musica>(`${URL}/${id}/tons/${ministeriadoId}`, {
        tom,
      } satisfies DefinirTomVocalista),
    );
  }

  removerTom(id: number, ministeriadoId: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${URL}/${id}/tons/${ministeriadoId}`));
  }
}
