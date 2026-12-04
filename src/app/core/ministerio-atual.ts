import { Injectable, computed, signal } from '@angular/core';

import type { Ministerio } from '../api/tipos';

/** O que o navegador guarda de cada ministério já aberto: só o necessário para a lista. */
export interface MinisterioUsado {
  id: number;
  nome: string;
}

export const CHAVE_MINISTERIOS = 'ministryhub.ministerios';

/**
 * O ministério em que a pessoa está trabalhando, e os já abertos neste navegador.
 *
 * Sem login, não existe "meus ministérios" no servidor (nem listagem de todos, de propósito).
 * A lista fica no `localStorage`; perder a lista só obriga a abrir de novo pelo código.
 */
@Injectable({ providedIn: 'root' })
export class MinisterioAtual {
  private readonly ministerio = signal<Ministerio | null>(null);
  private readonly lista = signal<MinisterioUsado[]>(lerUsados());

  readonly atual = this.ministerio.asReadonly();
  readonly usados = this.lista.asReadonly();
  /** Ministério inativo aceita leitura; escrita o backend recusa com 409. */
  readonly somenteLeitura = computed(() => this.ministerio()?.status === 'INATIVO');

  /** Passa a trabalhar neste ministério e o põe no topo da lista. Serve também para atualizá-lo. */
  selecionar(ministerio: Ministerio): void {
    this.ministerio.set(ministerio);
    this.lista.update((lista) => [
      { id: ministerio.id, nome: ministerio.nome },
      ...lista.filter((usado) => usado.id !== ministerio.id),
    ]);
    this.gravar();
  }

  /** Tira o ministério da lista deste navegador. Nada muda no servidor. */
  esquecer(id: number): void {
    this.lista.update((lista) => lista.filter((usado) => usado.id !== id));
    if (this.ministerio()?.id === id) {
      this.ministerio.set(null);
    }
    this.gravar();
  }

  sair(): void {
    this.ministerio.set(null);
  }

  private gravar(): void {
    localStorage.setItem(CHAVE_MINISTERIOS, JSON.stringify(this.lista()));
  }
}

/** Ignora o que estiver gravado num formato inesperado, em vez de quebrar a tela inicial. */
function lerUsados(): MinisterioUsado[] {
  try {
    const gravado: unknown = JSON.parse(localStorage.getItem(CHAVE_MINISTERIOS) ?? '[]');
    return Array.isArray(gravado) ? gravado.filter(ehMinisterioUsado) : [];
  } catch {
    return [];
  }
}

function ehMinisterioUsado(valor: unknown): valor is MinisterioUsado {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    typeof (valor as MinisterioUsado).id === 'number' &&
    typeof (valor as MinisterioUsado).nome === 'string'
  );
}
