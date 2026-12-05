import { expect, test } from '@playwright/test';

import { criarMinisterio, nomeUnico, semRolagemHorizontal } from './apoio';

test('lista as funcoes padrao, cria, edita e desativa uma funcao', async ({
  page,
  request,
  isMobile,
}) => {
  const id = await criarMinisterio(request, nomeUnico('Funções'));

  await page.goto(`/m/${id}/ministerio`);
  await page
    .getByRole('main')
    .getByRole('link', { name: /Funções/ })
    .click();
  await expect(page).toHaveURL(`/m/${id}/funcoes`);
  await expect(page.getByRole('button', { name: /^Voz/ })).toBeVisible();
  if (isMobile) {
    const barra = page.getByRole('navigation', { name: 'Navegação principal' });
    await expect(barra.getByRole('link', { name: 'Ministério' })).toHaveClass(/destacado/);
  }
  await semRolagemHorizontal(page);

  await page.getByRole('button', { name: 'Nova função' }).click();
  await page.getByLabel('Nome').fill('Flauta');
  await page.getByRole('combobox', { name: 'Tipo' }).click();
  await page.getByRole('option', { name: 'Instrumento' }).click();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('button', { name: /^Flauta Instrumento/ })).toBeVisible();

  // Nome repetido: o 409 do backend aparece no formulário.
  await page.getByRole('button', { name: 'Nova função' }).click();
  await page.getByLabel('Nome').fill('flauta');
  await page.getByRole('combobox', { name: 'Tipo' }).click();
  await page.getByRole('option', { name: 'Instrumento' }).click();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('alert')).toHaveText('Já existe uma função com este nome.');
  await page.getByRole('button', { name: 'Voltar' }).click();

  await page.getByRole('button', { name: /^Flauta/ }).click();
  await page.getByLabel('Nome').fill('Flauta doce');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('button', { name: /^Flauta doce/ })).toBeVisible();

  await page.getByRole('button', { name: /^Flauta doce/ }).click();
  await page.getByRole('button', { name: 'Desativar' }).click();
  await expect(page.getByRole('button', { name: /^Flauta doce/ })).toBeHidden();
  await page.getByRole('radio', { name: 'Todas' }).click();
  await expect(page.getByRole('button', { name: /^Flauta doce.*Desativada/ })).toBeVisible();
});

test('funcao em uso nao e excluida: a mensagem do backend aparece', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Em uso'));
  const cabecalho = { 'X-Ministerio-Id': String(id) };
  const funcoes = (await (await request.get('/api/v1/funcoes', { headers: cabecalho })).json()) as {
    id: number;
    nome: string;
  }[];
  const voz = funcoes.find((funcao) => funcao.nome === 'Voz')!;
  const resposta = await request.post('/api/v1/ministeriados', {
    headers: cabecalho,
    data: {
      nome: 'Maria',
      email: `${nomeUnico('maria').replace(/\W/g, '')}@exemplo.com`,
      funcoes: [{ funcaoId: voz.id, tipoMinisteriado: 'SERVO' }],
    },
  });
  expect(resposta.status()).toBe(201);

  await page.goto(`/m/${id}/funcoes`);
  await page.getByRole('button', { name: /^Voz/ }).click();
  await page.getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('button', { name: 'Excluir', exact: true }).click();

  await expect(page.getByText('Função em uso. Desative-a em vez de excluir.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Voz/ })).toBeVisible();
});

test('cria um momento com a ordem sugerida e exclui um sem uso', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Momentos'));

  await page.goto(`/m/${id}/momentos`);
  await expect(page.getByRole('button', { name: /Comunhão/ })).toBeVisible();
  await semRolagemHorizontal(page);

  await page.getByRole('button', { name: 'Novo momento' }).click();
  await expect(page.getByLabel('Ordem na celebração')).not.toHaveValue('');
  await page.getByLabel('Nome').fill('Hino Mariano');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('button', { name: /Hino Mariano/ })).toBeVisible();

  await page.getByRole('button', { name: /Hino Mariano/ }).click();
  await page.getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('button', { name: 'Excluir', exact: true }).click();
  await expect(page.getByRole('button', { name: /Hino Mariano/ })).toBeHidden();
});

test('trocar de ministerio na tela de funcoes mostra as funcoes do outro', async ({
  page,
  request,
}) => {
  const nomeA = nomeUnico('Ministério A');
  const idA = await criarMinisterio(request, nomeA);
  const idB = await criarMinisterio(request, nomeUnico('Ministério B'));
  const soDoA = await request.post('/api/v1/funcoes', {
    headers: { 'X-Ministerio-Id': String(idA) },
    data: { nome: 'Saxofone', tipo: 'INSTRUMENTO' },
  });
  expect(soDoA.status()).toBe(201);

  await page.goto(`/m/${idA}/funcoes`);
  await expect(page.getByRole('button', { name: /^Saxofone/ })).toBeVisible();
  await page.goto(`/m/${idB}/funcoes`);
  await expect(page.getByRole('button', { name: /^Voz/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Saxofone/ })).toBeHidden();

  await page.getByRole('button', { name: 'Trocar de ministério' }).click();
  await page.getByRole('button', { name: new RegExp(`^${nomeA}`) }).click();

  await expect(page).toHaveURL(`/m/${idA}/funcoes`);
  await expect(page.getByRole('button', { name: /^Saxofone/ })).toBeVisible();
});

test('ministerio inativo: a lista abre e nao deixa criar', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Inativo'));
  await request.patch(`/api/v1/ministerios/${id}/status`, { data: { status: 'INATIVO' } });

  await page.goto(`/m/${id}/funcoes`);

  await expect(page.getByRole('button', { name: /^Voz/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nova função' })).toBeDisabled();
  await page.getByRole('button', { name: /^Voz/ }).click();
  await expect(page.getByText('Ministério inativo: só leitura.').last()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Salvar' })).toBeHidden();
});
