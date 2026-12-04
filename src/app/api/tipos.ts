import type { components } from './schema';

/**
 * Apelidos para os tipos gerados do OpenAPI do backend (`schema.d.ts`, `npm run api:tipos`).
 * O resto do código importa daqui, e nunca escreve à mão uma interface que repita um DTO.
 */
type Schemas = components['schemas'];

export type Ministerio = Schemas['MinisterioResponse'];
export type StatusMinisterio = Ministerio['status'];
export type SalvarMinisterio = Schemas['SalvarMinisterioRequest'];
export type AlterarStatusMinisterio = Schemas['AlterarStatusMinisterioRequest'];

export type Problema = Schemas['ProblemDetail'];

/** O `PaginaResponse<T>` do backend, que o OpenAPI só descreve já com o `T` aplicado. */
export type Pagina<T> = Omit<Schemas['PaginaResponseMusicaResponse'], 'conteudo'> & {
  conteudo: T[];
};
