import { type APIRequestContext, type Page, expect, test as base } from '@playwright/test';

/**
 * O `test` do Playwright com o mouse no meio da tela antes do primeiro `goto`. O mouse do
 * Playwright começa no canto (0, 0), em cima do menu lateral encolhido do computador, que
 * então abre por cima da página e cobre o que o teste quer tocar.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.setContent('<p></p>');
    await page.mouse.move(640, 400);
    await use(page);
  },
});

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

/**
 * Mobile-first: nenhuma tela pode rolar para o lado. Confere também que nenhum campo tem letra
 * menor que 16 px, porque o iPhone aproxima a tela sozinho ao tocar num campo assim.
 */
export async function semRolagemHorizontal(pagina: Page): Promise<void> {
  const larguras = await pagina.evaluate(() => ({
    conteudo: document.documentElement.scrollWidth,
    tela: document.documentElement.clientWidth,
  }));
  expect(larguras.conteudo, `rolagem horizontal em ${pagina.url()}`).toBeLessThanOrEqual(
    larguras.tela,
  );
  const camposPequenos = await pagina.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('input, textarea, select')]
      .filter((campo) => parseFloat(getComputedStyle(campo).fontSize) < 16)
      .map((campo) => campo.getAttribute('aria-label') ?? campo.id),
  );
  expect(camposPequenos, `campos com letra menor que 16 px em ${pagina.url()}`).toEqual([]);
}

/** Sai do ministério pelo menu lateral (no celular, abre a gaveta antes). */
export async function sair(page: Page, isMobile: boolean): Promise<void> {
  if (isMobile) {
    await page.getByRole('button', { name: 'Abrir o menu' }).click();
  }
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page).toHaveURL('/');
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

/** Data `aaaa-mm-dd` daqui a `dias` dias, no fuso do ministério. */
export function daquiA(dias: number): string {
  const data = new Date(Date.now() + dias * 24 * 3600 * 1000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(data);
}

/** Cria uma escala em rascunho (por padrão daqui a uma semana, das 19h às 21h). */
export async function criarEscala(
  request: APIRequestContext,
  ministerioId: number,
  dados: { titulo?: string; dias?: number; inicio?: string; fim?: string } = {},
): Promise<number> {
  const dia = daquiA(dados.dias ?? 7);
  const escala = await request.post('/api/v1/escalas', {
    headers: { 'X-Ministerio-Id': String(ministerioId) },
    data: {
      titulo: dados.titulo ?? 'Missa',
      inicio: `${dia}T${dados.inicio ?? '19:00'}:00-03:00`,
      fim: `${dia}T${dados.fim ?? '21:00'}:00-03:00`,
    },
  });
  expect(escala.status()).toBe(201);
  return ((await escala.json()) as { id: number }).id;
}

/** Adiciona o ministeriado à escala, nas funções dadas. */
export async function adicionarIntegrante(
  request: APIRequestContext,
  ministerioId: number,
  escalaId: number,
  ministeriadoId: number,
  funcaoIds: number[],
): Promise<void> {
  const resposta = await request.post(`/api/v1/escalas/${escalaId}/integrantes`, {
    headers: { 'X-Ministerio-Id': String(ministerioId) },
    data: { ministeriadoId, funcaoIds },
  });
  expect(resposta.ok()).toBe(true);
}

/** Põe o ministeriado numa escala daqui a uma semana, o que impede excluí-lo. */
export async function escalar(
  request: APIRequestContext,
  ministerioId: number,
  ministeriadoId: number,
  funcaoId: number,
): Promise<void> {
  const id = await criarEscala(request, ministerioId);
  await adicionarIntegrante(request, ministerioId, id, ministeriadoId, [funcaoId]);
}

/** Cadastra uma música direto na API. */
export async function criarMusica(
  request: APIRequestContext,
  ministerioId: number,
  dados: { titulo: string; artista?: string; temaIds?: number[] },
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

/** Id de um tema padrão ("Conversão", "Adoração"...). */
export async function idDoTema(
  request: APIRequestContext,
  ministerioId: number,
  nome: string,
): Promise<number> {
  const resposta = await request.get('/api/v1/temas', {
    headers: { 'X-Ministerio-Id': String(ministerioId) },
  });
  const temas = (await resposta.json()) as { id: number; nome: string }[];
  return temas.find((tema) => tema.nome === nome)!.id;
}
