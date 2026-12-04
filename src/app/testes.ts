import { vi } from 'vitest';
import { signal } from '@angular/core';

import type {
  Escala,
  Funcao,
  Integrante,
  Ministeriado,
  Ministerio,
  Musica,
  PaginaDeMinisteriados,
} from './api/tipos';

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

export function umaMusica(dados: Partial<Musica> = {}): Musica {
  return {
    id: 3,
    titulo: 'Noite de Paz',
    artista: 'Franz Gruber',
    tomOriginal: 'G',
    linkCifra: null,
    linkReferencia: null,
    observacoes: null,
    ativa: true,
    podeExcluir: true,
    momentos: [],
    tonsVocalistas: [],
    ...dados,
  };
}

export function umIntegrante(dados: Partial<Integrante> = {}): Integrante {
  return {
    id: 11,
    ministeriadoId: 5,
    nome: 'Ana Souza',
    ativo: true,
    confirmacao: 'PENDENTE',
    confirmacaoEm: null,
    confirmacaoOrigem: null,
    motivoRecusa: null,
    funcoes: [{ id: 2, nome: 'Voz', tipo: 'VOZ', tipoMinisteriado: 'SERVO' }],
    ...dados,
  };
}

export function umaEscala(dados: Partial<Escala> = {}): Escala {
  return {
    id: 20,
    titulo: 'Missa de domingo',
    inicio: '2026-12-13T19:00:00-03:00',
    fim: '2026-12-13T21:00:00-03:00',
    local: 'Igreja Matriz',
    observacoes: null,
    status: 'RASCUNHO',
    realizada: false,
    avisos: [],
    integrantes: [],
    musicas: [],
    ...dados,
  };
}

/** Página de qualquer lista paginada do backend. */
export function umaPagina<T>(
  conteudo: T[],
  dados: Partial<Omit<PaginaDeMinisteriados, 'conteudo'>> = {},
): {
  conteudo: T[];
  pagina: number;
  tamanho: number;
  totalElementos: number;
  totalPaginas: number;
} {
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
