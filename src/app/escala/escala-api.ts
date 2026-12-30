import { HttpClient, httpResource, type HttpResourceRef } from '@angular/common/http';
import { Injectable, inject, type Signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type {
  AdicionarIntegrante,
  AlterarIntegrante,
  Escala,
  EscalaResumo,
  MusicaDaEscalaSolicitada,
  PaginaDeEscalas,
  RegistrarConfirmacao,
  SalvarEscala,
  StatusConfirmacao,
  StatusEscala,
} from '../api/tipos';

const URL = '/api/v1/escalas';

/** Itens por página da lista ("Carregar mais" traz a próxima). */
export const TAMANHO_DA_PAGINA = 20;

/** Filtros da lista. Sem `de`, o backend lista de hoje em diante. */
export interface FiltrosDeEscalas {
  de?: string;
  ate?: string;
  status?: StatusEscala;
  ministeriadoId?: number;
}

/** Rotas de escala (por ministério). Toda escrita devolve a escala inteira, com os avisos. */
@Injectable({ providedIn: 'root' })
export class EscalaApi {
  private readonly http = inject(HttpClient);

  /** Uma página da lista, buscada de novo quando os filtros ou a página mudam. */
  pagina(
    consulta: Signal<{ filtros: FiltrosDeEscalas; pagina: number }>,
  ): HttpResourceRef<PaginaDeEscalas | undefined> {
    return httpResource<PaginaDeEscalas>(() => {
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

  /** As escalas de um período, sem integrantes nem avisos. Até 100, o máximo do backend. */
  async resumos(de: string, ate: string): Promise<EscalaResumo[]> {
    const pagina = await firstValueFrom(
      this.http.get<PaginaDeEscalas>(URL, { params: { de, ate, page: 0, size: 100 } }),
    );
    return pagina.conteudo;
  }

  /**
   * As escalas de um período, cada uma inteira, para a tela do mês. A lista só traz o resumo,
   * então busca o detalhe de cada uma; num mês são poucas.
   */
  async completas(de: string, ate: string): Promise<Escala[]> {
    return this.detalhes(await this.resumos(de, ate));
  }

  /** Como `completas`, sem as canceladas, para a tela de Início e para exportar. */
  async agenda(de: string, ate: string): Promise<Escala[]> {
    const escalas = await this.resumos(de, ate);
    return this.detalhes(escalas.filter((escala) => escala.status !== 'CANCELADA'));
  }

  private detalhes(escalas: EscalaResumo[]): Promise<Escala[]> {
    return Promise.all(escalas.map((escala) => this.buscar(escala.id)));
  }

  /** Uma escala, uma vez só (para a tela que se atualiza sozinha, use `detalhe`). */
  buscar(id: number): Promise<Escala> {
    return firstValueFrom(this.http.get<Escala>(`${URL}/${id}`));
  }

  /** Uma escala; `undefined` no id não busca nada (escala nova). */
  detalhe(id: Signal<number | undefined>): HttpResourceRef<Escala | undefined> {
    return httpResource<Escala>(() => {
      const valor = id();
      return valor === undefined ? undefined : `${URL}/${valor}`;
    });
  }

  criar(dados: SalvarEscala): Promise<Escala> {
    return firstValueFrom(this.http.post<Escala>(URL, dados));
  }

  alterar(id: number, dados: SalvarEscala): Promise<Escala> {
    return firstValueFrom(this.http.put<Escala>(`${URL}/${id}`, dados));
  }

  excluir(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${URL}/${id}`));
  }

  publicar(id: number): Promise<Escala> {
    return firstValueFrom(this.http.post<Escala>(`${URL}/${id}/publicar`, null));
  }

  cancelar(id: number): Promise<Escala> {
    return firstValueFrom(this.http.post<Escala>(`${URL}/${id}/cancelar`, null));
  }

  adicionarIntegrante(id: number, ministeriadoId: number, funcaoIds: number[]): Promise<Escala> {
    return firstValueFrom(
      this.http.post<Escala>(`${URL}/${id}/integrantes`, {
        ministeriadoId,
        funcaoIds,
      } satisfies AdicionarIntegrante),
    );
  }

  alterarIntegrante(id: number, integranteId: number, funcaoIds: number[]): Promise<Escala> {
    return firstValueFrom(
      this.http.put<Escala>(`${URL}/${id}/integrantes/${integranteId}`, {
        funcaoIds,
      } satisfies AlterarIntegrante),
    );
  }

  removerIntegrante(id: number, integranteId: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${URL}/${id}/integrantes/${integranteId}`));
  }

  registrarConfirmacao(
    id: number,
    integranteId: number,
    status: StatusConfirmacao,
    motivo: string | null = null,
  ): Promise<Escala> {
    return firstValueFrom(
      this.http.patch<Escala>(`${URL}/${id}/integrantes/${integranteId}/confirmacao`, {
        status,
        motivo,
      } satisfies RegistrarConfirmacao),
    );
  }

  /** Substitui a lista inteira; a posição na lista é a ordem. */
  definirMusicas(id: number, musicas: MusicaDaEscalaSolicitada[]): Promise<Escala> {
    return firstValueFrom(this.http.put<Escala>(`${URL}/${id}/musicas`, musicas));
  }
}

export const ROTULO_DO_STATUS: Readonly<Record<StatusEscala, string>> = {
  RASCUNHO: 'Rascunho',
  PUBLICADA: 'Publicada',
  CANCELADA: 'Cancelada',
};

export const ROTULO_DA_CONFIRMACAO: Readonly<Record<StatusConfirmacao, string>> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  RECUSADO: 'Recusado',
};
