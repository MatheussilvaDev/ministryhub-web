import { type APIRequestContext, type Page, expect } from '@playwright/test';

/** Cria um ministério direto na API, para testes que não são sobre a tela de criação. */
export async function criarMinisterio(request: APIRequestContext, nome: string): Promise<number> {
  const resposta = await request.post('/api/v1/ministerios', { data: { nome } });
  expect(resposta.status()).toBe(201);
  return ((await resposta.json()) as { id: number }).id;
}

/** Nome único por teste: o banco é compartilhado entre os projetos (celular, computador). */
export function nomeUnico(prefixo: string): string {
  return `${prefixo} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Mobile-first: nenhuma tela pode rolar para o lado. */
export async function semRolagemHorizontal(pagina: Page): Promise<void> {
  const larguras = await pagina.evaluate(() => ({
    conteudo: document.documentElement.scrollWidth,
    tela: document.documentElement.clientWidth,
  }));
  expect(larguras.conteudo, `rolagem horizontal em ${pagina.url()}`).toBeLessThanOrEqual(
    larguras.tela,
  );
}

/** E-mail único por teste: a pessoa é global, e um e-mail repetido seria reaproveitado. */
export function emailUnico(prefixo: string): string {
  return `${nomeUnico(prefixo).replace(/\W/g, '').toLowerCase()}@exemplo.com`;
}

/** Id de uma função padrão do ministério ("Voz", "Violão"...). */
export async function idDaFuncao(
  request: APIRequestContext,
  ministerioId: number,
  nome: string,
): Promise<number> {
  const resposta = await request.get('/api/v1/funcoes', {
    headers: { 'X-Ministerio-Id': String(ministerioId) },
  });
  const funcoes = (await resposta.json()) as { id: number; nome: string }[];
  return funcoes.find((funcao) => funcao.nome === nome)!.id;
}

/** Cadastra um ministeriado servo nas funções dadas, direto na API. */
export async function criarMinisteriado(
  request: APIRequestContext,
  ministerioId: number,
  dados: { nome: string; email: string; funcaoIds: number[] },
): Promise<number> {
  const resposta = await request.post('/api/v1/ministeriados', {
    headers: { 'X-Ministerio-Id': String(ministerioId) },
    data: {
      nome: dados.nome,
      email: dados.email,
      funcoes: dados.funcaoIds.map((funcaoId) => ({ funcaoId, tipoMinisteriado: 'SERVO' })),
    },
  });
  expect(resposta.status()).toBe(201);
  return ((await resposta.json()) as { id: number }).id;
}

/** Cria uma escala em rascunho daqui a uma semana, das 19h às 21h. */
export async function criarEscala(
  request: APIRequestContext,
  ministerioId: number,
): Promise<number> {
  const inicio = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  const fim = new Date(inicio.getTime() + 2 * 3600 * 1000);
  const escala = await request.post('/api/v1/escalas', {
    headers: { 'X-Ministerio-Id': String(ministerioId) },
    data: { titulo: 'Missa', inicio: inicio.toISOString(), fim: fim.toISOString() },
  });
  expect(escala.status()).toBe(201);
  return ((await escala.json()) as { id: number }).id;
}

/** Põe o ministeriado numa escala daqui a uma semana, o que impede excluí-lo. */
export async function escalar(
  request: APIRequestContext,
  ministerioId: number,
  ministeriadoId: number,
  funcaoId: number,
): Promise<void> {
  const id = await criarEscala(request, ministerioId);
  const integrante = await request.post(`/api/v1/escalas/${id}/integrantes`, {
    headers: { 'X-Ministerio-Id': String(ministerioId) },
    data: { ministeriadoId, funcaoIds: [funcaoId] },
  });
  expect(integrante.ok()).toBe(true);
}

/** Cadastra uma música direto na API. */
export async function criarMusica(
  request: APIRequestContext,
  ministerioId: number,
  dados: { titulo: string; artista?: string; momentoIds?: number[] },
): Promise<number> {
  const resposta = await request.post('/api/v1/musicas', {
    headers: { 'X-Ministerio-Id': String(ministerioId) },
    data: dados,
  });
  expect(resposta.status()).toBe(201);
  return ((await resposta.json()) as { id: number }).id;
}

/** Põe a música numa escala daqui a uma semana, o que impede excluí-la. */
export async function usarEmEscala(
  request: APIRequestContext,
  ministerioId: number,
  musicaId: number,
): Promise<void> {
  const id = await criarEscala(request, ministerioId);
  const resposta = await request.put(`/api/v1/escalas/${id}/musicas`, {
    headers: { 'X-Ministerio-Id': String(ministerioId) },
    data: [{ musicaId }],
  });
  expect(resposta.ok()).toBe(true);
}

/** Id de um momento litúrgico padrão ("Comunhão", "Entrada"...). */
export async function idDoMomento(
  request: APIRequestContext,
  ministerioId: number,
  nome: string,
): Promise<number> {
  const resposta = await request.get('/api/v1/momentos', {
    headers: { 'X-Ministerio-Id': String(ministerioId) },
  });
  const momentos = (await resposta.json()) as { id: number; nome: string }[];
  return momentos.find((momento) => momento.nome === nome)!.id;
}
