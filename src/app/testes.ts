import { vi } from 'vitest';
import { signal } from '@angular/core';

import type { Funcao, Ministeriado, Ministerio, PaginaDeMinisteriados } from './api/tipos';

/** Ministério de exemplo para os testes unitários. */
export function umMinisterio(dados: Partial<Ministerio> = {}): Ministerio {
  return { id: 7, nome: 'Maranathá', status: 'ATIVO', criadoEm: '2026-12-04T12:00:00Z', ...dados };
}

export function umaFuncao(dados: Partial<Funcao> = {}): Funcao {
  return { id: 1, nome: 'Violão', tipo: 'INSTRUMENTO', ativa: true, ...dados };
}

export function umMinisteriado(dados: Partial<Ministeriado> = {}): Ministeriado {
  return {
    id: 5,
    pessoaId: 50,
    nome: 'Ana Souza',
    email: 'ana@exemplo.com',
    dataEntrada: '2026-01-10',
    observacoes: null,
    status: 'ATIVO',
    podeExcluir: true,
    funcoes: [
      {
        funcaoId: 1,
        nome: 'Violão',
        tipo: 'INSTRUMENTO',
        funcaoAtiva: true,
        tipoMinisteriado: 'SERVO',
      },
    ],
    ...dados,
  };
}

export function umaPagina(
  conteudo: Ministeriado[],
  dados: Partial<PaginaDeMinisteriados> = {},
): PaginaDeMinisteriados {
  return {
    conteudo,
    pagina: 0,
    tamanho: 20,
    totalElementos: conteudo.length,
    totalPaginas: 1,
    ...dados,
  };
}

/**
 * Um `httpResource` de mentira para os testes de componente: o teste muda `value`, `error`
 * e `isLoading` à mão e confere se `reload` foi chamado.
 */
export function umRecurso<T>(valor?: T) {
  const value = signal<T | undefined>(valor);
  return {
    value,
    hasValue: () => value() !== undefined,
    isLoading: signal(false),
    error: signal<unknown>(undefined),
    reload: vi.fn(),
  };
}
