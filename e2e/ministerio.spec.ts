import { expect, test } from '@playwright/test';

import { criarMinisterio, nomeUnico, semRolagemHorizontal } from './apoio';

test('cria o ministerio, entra e ve a navegacao', async ({ page, isMobile }) => {
  const nome = nomeUnico('Maranathá');
  await page.goto('/');
  await semRolagemHorizontal(page);

  await page.getByLabel('Nome do ministério').fill(nome);
  await page.getByRole('button', { name: 'Criar' }).click();
  const codigo = await page.getByTestId('codigo-criado').textContent();
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page).toHaveURL(`/m/${codigo}/escalas`);
  await expect(page.getByRole('button', { name: 'Trocar de ministério' })).toContainText(nome);
  const navegacao = page.getByRole('navigation', { name: 'Navegação principal' });
  for (const destino of ['Escalas', 'Ministeriados', 'Repertório', 'Mais']) {
    await expect(navegacao.getByRole('link', { name: destino })).toBeVisible();
  }
  // No celular a navegação fica embaixo; no computador, ao lado do conteúdo.
  const caixa = (await navegacao.boundingBox())!;
  const tela = page.viewportSize()!;
  if (isMobile) {
    expect(caixa.y + caixa.height).toBeCloseTo(tela.height, -1);
  } else {
    expect(caixa.x).toBe(0);
    expect(caixa.width).toBeLessThan(tela.width / 3);
  }
  await semRolagemHorizontal(page);
});

test('abre pelo codigo e troca de ministerio pelo seletor', async ({ page, request }) => {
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
    await expect(page).toHaveURL(`/m/${id}/escalas`);
    await page.goto('/');
  }
  await expect(page.getByRole('link', { name: new RegExp(nomeB) })).toBeVisible();

  await page.getByRole('link', { name: new RegExp(nomeB) }).click();
  await page.getByRole('button', { name: 'Trocar de ministério' }).click();
  await page.getByRole('button', { name: new RegExp(`^${nomeA}`) }).click();

  await expect(page).toHaveURL(`/m/${idA}/escalas`);
  await expect(page.getByRole('button', { name: 'Trocar de ministério' })).toContainText(nomeA);
});

test('renomeia, inativa e reativa o ministerio', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Coral'));
  const novoNome = nomeUnico('Coral renomeado');

  await page.goto(`/m/${id}/mais`);
  await page.getByRole('link', { name: /Dados do ministério/ }).click();
  await semRolagemHorizontal(page);

  await page.getByLabel('Nome do ministério').fill(novoNome);
  await page.getByRole('button', { name: 'Salvar nome' }).click();
  await expect(page.getByRole('button', { name: 'Trocar de ministério' })).toContainText(novoNome);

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
