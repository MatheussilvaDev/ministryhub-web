import { type Page, expect } from '@playwright/test';

import { criarMinisterio, nomeUnico, sair, semRolagemHorizontal, test } from './apoio';

/** Onde aparece o nome do ministério aberto: no topo do celular ou no menu do computador. */
function ministerioAtual(page: Page, isMobile: boolean) {
  return page.locator(isMobile ? '.ministerio-topo' : '.ministerio-atual');
}

test('cria o ministerio, entra e ve a navegacao', async ({ page, isMobile }) => {
  const nome = nomeUnico('Maranathá');
  await page.goto('/');
  await semRolagemHorizontal(page);

  await page.getByLabel('Nome do ministério').fill(nome);
  await page.getByRole('button', { name: 'Criar' }).click();
  const codigo = await page.getByTestId('codigo-criado').textContent();
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page).toHaveURL(`/m/${codigo}/inicio`);
  await expect(page.getByRole('heading', { name: 'Início', level: 1 })).toBeVisible();
  await expect(page.getByText('Nenhuma escala nos próximos dias')).toBeVisible();
  await expect(ministerioAtual(page, isMobile)).toContainText(nome);
  await semRolagemHorizontal(page);

  const menu = page.getByRole('navigation', { name: 'Menu principal' });
  const tela = page.viewportSize()!;
  if (isMobile) {
    // No celular: barra embaixo com os quatro destinos e o menu lateral pelo botão do topo.
    const barra = page.getByRole('navigation', { name: 'Navegação principal' });
    for (const destino of ['Início', 'Escalas', 'Repertório', 'Ministério']) {
      await expect(barra.getByRole('link', { name: destino })).toBeVisible();
    }
    // A barra flutua em pílula, 12 px acima da borda de baixo.
    const caixa = (await barra.boundingBox())!;
    expect(caixa.y + caixa.height).toBeCloseTo(tela.height - 12, -1);
    await expect(menu).toBeHidden();
    await page.getByRole('button', { name: 'Abrir o menu' }).click();
  } else {
    // No computador: menu lateral sempre aberto e nenhuma barra embaixo.
    await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Abrir o menu' })).toHaveCount(0);
  }
  for (const destino of ['Início', 'Escalas', 'Repertório', 'Ministério', 'Temas']) {
    await expect(menu.getByRole('link', { name: destino, exact: true })).toBeVisible();
  }
  // No celular a gaveta desliza da esquerda: espera a animação terminar.
  await expect.poll(async () => (await page.locator('mat-sidenav').boundingBox())?.x).toBe(0);

  await menu.getByRole('link', { name: 'Ministeriados' }).click();
  await expect(page).toHaveURL(`/m/${codigo}/ministeriados`);
  if (isMobile) {
    await expect(menu).toBeHidden();
  }
  await semRolagemHorizontal(page);
});

test('abre pelo codigo e troca de ministerio saindo pelo menu', async ({
  page,
  request,
  isMobile,
}) => {
  const nomeA = nomeUnico('Ministério A');
  const nomeB = nomeUnico('Ministério B');
  const idA = await criarMinisterio(request, nomeA);
  const idB = await criarMinisterio(request, nomeB);

  await page.goto('/');
  await page.getByLabel('Código').fill('999999999');
  await page.getByRole('button', { name: 'Abrir' }).click();
  await expect(page.getByText('Ministério não encontrado.')).toBeVisible();

  for (const id of [idA, idB]) {
    await page.getByLabel('Código').fill(String(id));
    await page.getByRole('button', { name: 'Abrir' }).click();
    await expect(page).toHaveURL(`/m/${id}/inicio`);
    await sair(page, isMobile);
  }
  await expect(page.getByRole('link', { name: new RegExp(nomeB) })).toBeVisible();

  await page.getByRole('link', { name: new RegExp(nomeB) }).click();
  await expect(page).toHaveURL(`/m/${idB}/inicio`);
  await sair(page, isMobile);
  await semRolagemHorizontal(page);
  await page.getByRole('link', { name: new RegExp(nomeA) }).click();

  await expect(page).toHaveURL(`/m/${idA}/inicio`);
  await expect(ministerioAtual(page, isMobile)).toContainText(nomeA);
});

test('renomeia, inativa e reativa o ministerio', async ({ page, request, isMobile }) => {
  const id = await criarMinisterio(request, nomeUnico('Coral'));
  const novoNome = nomeUnico('Coral renomeado');

  await page.goto(`/m/${id}/inicio`);
  await page.getByRole('link', { name: 'Ministério', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ministério', exact: true })).toBeVisible();
  await semRolagemHorizontal(page);

  await page.getByLabel('Nome do ministério').fill(novoNome);
  await page.getByRole('button', { name: 'Salvar nome' }).click();
  await expect(ministerioAtual(page, isMobile)).toContainText(novoNome);

  await page.getByRole('button', { name: 'Inativar ministério' }).click();
  await page.getByRole('button', { name: 'Inativar', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'só leitura' })).toBeVisible();

  await page.getByRole('button', { name: 'Reativar ministério' }).click();
  await expect(page.getByText('Ministério inativo: só leitura.')).toBeHidden();
});

test('endereco de ministerio inexistente volta para o inicio', async ({ page }) => {
  await page.goto('/m/999999999/escalas');

  await expect(page).toHaveURL('/');
  await expect(page.getByText('Ministério não encontrado.')).toBeVisible();
});
