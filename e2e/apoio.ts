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
