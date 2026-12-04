import type { Ministerio } from './api/tipos';

/** Ministério de exemplo para os testes unitários. */
export function umMinisterio(dados: Partial<Ministerio> = {}): Ministerio {
  return { id: 7, nome: 'Maranathá', status: 'ATIVO', criadoEm: '2026-12-04T12:00:00Z', ...dados };
}
