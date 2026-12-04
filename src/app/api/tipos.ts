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

export type Funcao = Schemas['FuncaoResponse'];
export type TipoFuncao = Funcao['tipo'];
export type SalvarFuncao = Schemas['SalvarFuncaoRequest'];
export type AlterarStatusFuncao = Schemas['AlterarStatusFuncaoRequest'];

export type MomentoLiturgico = Schemas['MomentoLiturgicoResponse'];
export type SalvarMomentoLiturgico = Schemas['SalvarMomentoLiturgicoRequest'];
export type AlterarStatusMomentoLiturgico = Schemas['AlterarStatusMomentoLiturgicoRequest'];

export type Ministeriado = Schemas['MinisteriadoResponse'];
export type FuncaoDoMinisteriado = Schemas['FuncaoDoMinisteriadoResponse'];
export type StatusMinisteriado = Ministeriado['status'];
export type TipoMinisteriado = FuncaoDoMinisteriado['tipoMinisteriado'];
export type SalvarMinisteriado = Schemas['SalvarMinisteriadoRequest'];
export type FuncaoDoMinisteriadoSolicitada = Schemas['FuncaoDoMinisteriadoRequest'];
export type AlterarStatusMinisteriado = Schemas['AlterarStatusMinisteriadoRequest'];
export type PaginaDeMinisteriados = Schemas['PaginaResponseMinisteriadoResponse'];

export type Problema = Schemas['ProblemDetail'];

/** O `PaginaResponse<T>` do backend, que o OpenAPI só descreve já com o `T` aplicado. */
export type Pagina<T> = Omit<Schemas['PaginaResponseMusicaResponse'], 'conteudo'> & {
  conteudo: T[];
};

export type Musica = Schemas['MusicaResponse'];
export type TomDoVocalista = Schemas['TomDoVocalista'];
export type SalvarMusica = Schemas['SalvarMusicaRequest'];
export type AlterarStatusMusica = Schemas['AlterarStatusMusicaRequest'];
export type DefinirTomVocalista = Schemas['DefinirTomVocalistaRequest'];
export type PaginaDeMusicas = Schemas['PaginaResponseMusicaResponse'];
export type ExecucaoDaMusica = Schemas['ExecucaoMusicaResponse'];
export type PaginaDeExecucoes = Schemas['PaginaResponseExecucaoMusicaResponse'];

export type Escala = Schemas['EscalaResponse'];
export type EscalaResumo = Schemas['EscalaResumoResponse'];
export type StatusEscala = Escala['status'];
export type Integrante = Schemas['Integrante'];
export type StatusConfirmacao = Integrante['confirmacao'];
export type AvisoDaEscala = Schemas['AvisoDaEscala'];
export type TipoAviso = AvisoDaEscala['tipo'];
export type MusicaDaEscala = Schemas['MusicaDaEscala'];
export type MusicaDaEscalaSolicitada = Schemas['MusicaDaEscalaRequest'];
export type SalvarEscala = Schemas['SalvarEscalaRequest'];
export type AdicionarIntegrante = Schemas['AdicionarIntegranteRequest'];
export type AlterarIntegrante = Schemas['AlterarIntegranteRequest'];
export type RegistrarConfirmacao = Schemas['RegistrarConfirmacaoRequest'];
export type PaginaDeEscalas = Schemas['PaginaResponseEscalaResumoResponse'];
