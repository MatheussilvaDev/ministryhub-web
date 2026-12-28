import { expect } from '@playwright/test';

import {
  criarMinisteriado,
  criarMinisterio,
  emailUnico,
  escalar,
  idDaFuncao,
  nomeUnico,
  semRolagemHorizontal,
  test,
} from './apoio';

test('cadastra com funcoes e tipo, edita e inativa um ministeriado', async ({
  page,
  request,
  isMobile,
}) => {
  const id = await criarMinisterio(request, nomeUnico('Ministeriados'));
  const email = emailUnico('joana');

  await page.goto(`/m/${id}/ministeriados`);
  await expect(page.getByText('Ninguém por aqui')).toBeVisible();
  await semRolagemHorizontal(page);

  await page.getByRole('button', { name: 'Novo ministeriado' }).click();
  await expect(page).toHaveURL(`/m/${id}/ministeriados/novo`);
  if (isMobile) {
    // No celular, o salvar fica preso embaixo, no lugar da barra de navegação.
    await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Salvar' })).toBeInViewport();
  }
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Informe o nome.')).toBeVisible();
  await expect(page.getByText('Escolha pelo menos uma função.')).toBeVisible();
  await semRolagemHorizontal(page);

  await page.getByLabel('Nome', { exact: true }).fill('Joana Lima');
  await page.getByLabel('E-mail').fill(email);
  await page.getByRole('checkbox', { name: 'Violão' }).check();
  await page.getByRole('checkbox', { name: 'Voz' }).check();
  await page
    .getByRole('radiogroup', { name: 'Situação em Voz' })
    .getByRole('radio', { name: 'Em preparação' })
    .check();
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page).toHaveURL(`/m/${id}/ministeriados`);
  const joana = page.getByRole('link', { name: /Joana Lima/ });
  await expect(joana).toContainText('Violão · Voz (em preparação)');

  await joana.click();
  await expect(page.getByLabel('Nome', { exact: true })).toHaveValue('Joana Lima');
  await page.getByLabel('Nome', { exact: true }).fill('Joana Lima Souza');
  await page.getByRole('checkbox', { name: 'Violão' }).uncheck();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('link', { name: /Joana Lima Souza/ })).toContainText(
    'Voz (em preparação)',
  );

  await page.getByRole('link', { name: /Joana Lima Souza/ }).click();
  await page.getByRole('button', { name: 'Inativar' }).click();
  await expect(page.getByRole('button', { name: 'Reativar' })).toBeVisible();
  await page.getByRole('link', { name: 'Voltar para a lista' }).click();
  await expect(page.getByRole('link', { name: /Joana Lima Souza/ })).toBeHidden();

  await page.getByRole('button', { name: 'Tirar o filtro Ativos' }).click();
  await expect(page.getByRole('link', { name: /Joana Lima Souza/ })).toContainText('Inativo');
});

test('mostra o 409 de pessoa repetida e avisa quando o e-mail ja tem nome', async ({
  page,
  request,
}) => {
  const id = await criarMinisterio(request, nomeUnico('Repetidos'));
  const outro = await criarMinisterio(request, nomeUnico('Outro'));
  const email = emailUnico('carlos');
  await criarMinisteriado(request, outro, {
    nome: 'Carlos Alberto',
    email,
    funcaoIds: [await idDaFuncao(request, outro, 'Voz')],
  });

  // O e-mail já é de alguém de outro ministério: o cadastro usa o nome salvo e a tela avisa.
  await page.goto(`/m/${id}/ministeriados/novo`);
  await page.getByLabel('Nome', { exact: true }).fill('Carlinhos');
  await page.getByLabel('E-mail').fill(email);
  await page.getByRole('checkbox', { name: 'Voz' }).check();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(
    page.getByText(
      'Este e-mail já era de Carlos Alberto: o cadastro usa o nome que já estava salvo.',
    ),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /Carlos Alberto/ })).toBeVisible();

  // De novo no mesmo ministério: a regra é do backend, e a mensagem dele aparece no formulário.
  await page.goto(`/m/${id}/ministeriados/novo`);
  await page.getByLabel('Nome', { exact: true }).fill('Carlos Alberto');
  await page.getByLabel('E-mail').fill(email);
  await page.getByRole('checkbox', { name: 'Voz' }).check();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('alert')).toHaveText(
    'Esta pessoa já é ministeriado deste ministério.',
  );
});

test('busca, filtra por funcao e carrega mais', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Muitos'));
  const voz = await idDaFuncao(request, id, 'Voz');
  const violao = await idDaFuncao(request, id, 'Violão');
  for (let i = 1; i <= 21; i++) {
    await criarMinisteriado(request, id, {
      nome: `Pessoa ${String(i).padStart(2, '0')}`,
      email: emailUnico(`pessoa${i}`),
      funcaoIds: [voz],
    });
  }
  await criarMinisteriado(request, id, {
    nome: 'Zélia Violeira',
    email: emailUnico('zelia'),
    funcaoIds: [violao],
  });

  await page.goto(`/m/${id}/ministeriados`);
  await expect(page.getByText('22 ministeriados')).toBeVisible();
  await expect(page.locator('main mat-nav-list a')).toHaveCount(20);
  await page.getByRole('button', { name: 'Carregar mais' }).click();
  await expect(page.locator('main mat-nav-list a')).toHaveCount(22);
  await expect(page.getByRole('button', { name: 'Carregar mais' })).toBeHidden();

  await page.getByLabel('Buscar pelo nome').fill('zelia');
  await expect(page.locator('main mat-nav-list a')).toHaveCount(1);
  await expect(page.getByRole('link', { name: /Zélia Violeira/ })).toBeVisible();
  await page.getByLabel('Buscar pelo nome').fill('');

  await page.getByRole('button', { name: 'Filtros' }).click();
  await page.getByRole('combobox', { name: 'Função' }).selectOption('Violão');
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByText('1 ministeriado', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tirar o filtro Violão' })).toBeVisible();
  await semRolagemHorizontal(page);
});

test('so exclui quem nao esta em escala', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Excluir'));
  const voz = await idDaFuncao(request, id, 'Voz');
  const escalado = await criarMinisteriado(request, id, {
    nome: 'Escalado',
    email: emailUnico('escalado'),
    funcaoIds: [voz],
  });
  await escalar(request, id, escalado, voz);
  await criarMinisteriado(request, id, {
    nome: 'Livre',
    email: emailUnico('livre'),
    funcaoIds: [voz],
  });

  await page.goto(`/m/${id}/ministeriados/${escalado}`);
  await expect(page.getByText('Está em alguma escala')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Excluir' })).toBeDisabled();

  await page.goto(`/m/${id}/ministeriados`);
  await page.getByRole('link', { name: /Livre/ }).click();
  await page.getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('button', { name: 'Excluir', exact: true }).last().click();
  await expect(page).toHaveURL(`/m/${id}/ministeriados`);
  await expect(page.getByRole('link', { name: /Livre/ })).toBeHidden();
  await expect(page.getByRole('link', { name: /Escalado/ })).toBeVisible();
});

test('ministerio inativo abre o cadastro so para leitura', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Inativo'));
  await criarMinisteriado(request, id, {
    nome: 'Somente Leitura',
    email: emailUnico('leitura'),
    funcaoIds: [await idDaFuncao(request, id, 'Voz')],
  });
  const resposta = await request.patch(`/api/v1/ministerios/${id}/status`, {
    data: { status: 'INATIVO' },
  });
  expect(resposta.ok()).toBe(true);

  await page.goto(`/m/${id}/ministeriados`);
  await expect(page.getByRole('button', { name: 'Novo ministeriado' })).toBeDisabled();
  await page.getByRole('link', { name: /Somente Leitura/ }).click();
  await expect(page.getByLabel('Nome', { exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Salvar' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Inativar' })).toBeHidden();
});
