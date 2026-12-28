import { expect } from '@playwright/test';

import {
  criarMinisteriado,
  criarMinisterio,
  criarMusica,
  emailUnico,
  idDaFuncao,
  idDoTema,
  nomeUnico,
  semRolagemHorizontal,
  usarEmEscala,
  test,
} from './apoio';

test('cadastra uma musica com tom e temas, edita e desativa', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Repertório'));

  await page.goto(`/m/${id}/repertorio`);
  await expect(page.getByText('Nenhuma música por aqui')).toBeVisible();
  await semRolagemHorizontal(page);

  await page.getByRole('button', { name: 'Nova música' }).click();
  await expect(page).toHaveURL(`/m/${id}/repertorio/nova`);
  await page.getByLabel('Título', { exact: true }).fill('Noite de Paz');
  await page.getByLabel('Artista').fill('Franz Gruber');
  await page.getByLabel('Cifra').fill('cifras.example/noite');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Use um link que comece com http:// ou https://.')).toBeVisible();
  await semRolagemHorizontal(page);

  await page.getByRole('button', { name: /^Tom original/ }).click();
  await page.getByRole('radio', { name: 'F', exact: true }).check();
  await page.getByRole('radio', { name: 'sustenido' }).check();
  await page.getByRole('radio', { name: 'Menor' }).check();
  await page.getByLabel('Cifra').fill('https://cifras.example/noite');
  await page.getByRole('checkbox', { name: 'Conversão' }).check();
  await page.getByRole('checkbox', { name: 'Marianas' }).check();
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page).toHaveURL(`/m/${id}/repertorio`);
  const musica = page.getByRole('link', { name: /Noite de Paz/ });
  await expect(musica).toContainText('Franz Gruber');
  await expect(musica).toContainText('Tom F#m');

  await musica.click();
  await expect(page.getByRole('checkbox', { name: 'Conversão' })).toBeChecked();
  const cifra = page.getByRole('link', { name: 'Abrir a cifra' });
  await expect(cifra).toHaveAttribute('href', 'https://cifras.example/noite');
  await expect(cifra).toHaveAttribute('target', '_blank');
  await expect(page.getByText('Ainda não foi tocada')).toBeVisible();
  await semRolagemHorizontal(page);

  await page.getByRole('button', { name: 'Tom original: F#m' }).click();
  await page.getByRole('button', { name: 'Limpar o tom' }).click();
  await page.getByRole('radio', { name: 'G', exact: true }).check();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('link', { name: /Noite de Paz/ })).toContainText('Tom G');

  await page.getByRole('link', { name: /Noite de Paz/ }).click();
  await page.getByRole('button', { name: 'Desativar' }).click();
  await expect(page.getByRole('button', { name: 'Ativar' })).toBeVisible();
  await page.getByRole('link', { name: 'Voltar para a lista' }).click();
  await expect(page.getByRole('link', { name: /Noite de Paz/ })).toBeHidden();

  await page.getByRole('button', { name: 'Filtros' }).click();
  await page.getByRole('radio', { name: 'Desativadas' }).check();
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByRole('link', { name: /Noite de Paz/ })).toContainText('Desativada');
});

test('busca, filtra por tema e mostra o 409 de musica repetida', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Busca'));
  const conversao = await idDoTema(request, id, 'Conversão');
  await criarMusica(request, id, {
    titulo: 'Pão da Vida',
    artista: 'Comunidade',
    temaIds: [conversao],
  });
  await criarMusica(request, id, { titulo: 'Santo', artista: 'Ir. Kelly' });

  await page.goto(`/m/${id}/repertorio`);
  await expect(page.getByText('2 músicas')).toBeVisible();
  await page.getByLabel('Buscar por título ou artista').fill('pao');
  await expect(page.locator('main .musicas a')).toHaveCount(1);
  await expect(page.getByRole('link', { name: /Pão da Vida/ })).toBeVisible();
  await page.getByLabel('Buscar por título ou artista').fill('');

  await page.getByRole('button', { name: 'Filtros' }).click();
  await page.getByRole('radio', { name: 'Conversão' }).check();
  await semRolagemHorizontal(page);
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByText('1 música', { exact: true })).toBeVisible();
  await semRolagemHorizontal(page);
  await page.getByRole('button', { name: 'Tirar o filtro Conversão' }).click();
  await expect(page.getByText('2 músicas')).toBeVisible();

  await page.getByRole('button', { name: 'Nova música' }).click();
  await expect(page).toHaveURL(`/m/${id}/repertorio/nova`);
  await page.getByLabel('Título', { exact: true }).fill('santo');
  await page.getByLabel('Artista').fill('ir. kelly');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('alert')).toHaveText('Esta música já está no repertório.');
});

test('define, troca e remove o tom de um vocalista', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Tons'));
  const voz = await idDaFuncao(request, id, 'Voz');
  const violao = await idDaFuncao(request, id, 'Violão');
  await criarMinisteriado(request, id, {
    nome: 'Ana Voz',
    email: emailUnico('ana'),
    funcaoIds: [voz],
  });
  await criarMinisteriado(request, id, {
    nome: 'Caio Violão',
    email: emailUnico('caio'),
    funcaoIds: [violao],
  });
  const musica = await criarMusica(request, id, { titulo: 'Aleluia' });

  await page.goto(`/m/${id}/repertorio/${musica}`);
  await expect(page.getByText('Nenhum vocalista tem tom nesta música.')).toBeVisible();
  await page.getByRole('button', { name: 'Definir tom de um vocalista' }).click();
  await page.getByRole('radio', { name: 'Ana Voz' }).check();
  await expect(page.getByRole('radio', { name: 'Caio Violão' })).toBeHidden();
  await page.getByRole('radio', { name: 'A', exact: true }).check();
  await page.getByRole('button', { name: 'Salvar' }).last().click();

  const tom = page.getByRole('button', { name: /Ana Voz/ });
  await expect(tom).toContainText('A');
  await semRolagemHorizontal(page);

  await tom.click();
  await page.getByRole('radio', { name: 'B', exact: true }).check();
  await page.getByRole('radio', { name: 'bemol' }).check();
  await page.getByRole('button', { name: 'Salvar' }).last().click();
  await expect(page.getByRole('button', { name: /Ana Voz/ })).toContainText('Bb');

  await page.getByRole('button', { name: /Ana Voz/ }).click();
  await page.getByRole('button', { name: 'Remover tom' }).click();
  await page.getByRole('button', { name: 'Remover', exact: true }).click();
  await expect(page.getByText('Nenhum vocalista tem tom nesta música.')).toBeVisible();
});

test('cadastra a musica nova ja com o tom de dois vocalistas', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Versões'));
  const voz = await idDaFuncao(request, id, 'Voz');
  for (const nome of ['Ana Voz', 'Bia Voz']) {
    await criarMinisteriado(request, id, { nome, email: emailUnico('voz'), funcaoIds: [voz] });
  }

  await page.goto(`/m/${id}/repertorio/nova`);
  await page.getByLabel('Título', { exact: true }).fill('Ressuscitou');
  for (const [vocalista, tom] of [
    ['Ana Voz', 'A'],
    ['Bia Voz', 'D'],
  ]) {
    await page.getByRole('button', { name: 'Definir tom de um vocalista' }).click();
    await page.getByRole('radio', { name: vocalista }).check();
    await page.getByRole('radio', { name: tom, exact: true }).check();
    await page.getByRole('button', { name: 'Salvar' }).last().click();
    await expect(page.getByRole('button', { name: new RegExp(vocalista) })).toBeVisible();
  }
  await expect(page.getByText('Os tons são gravados junto com a música')).toBeVisible();
  await semRolagemHorizontal(page);

  await page.getByRole('button', { name: 'Salvar' }).first().click();
  await expect(page).toHaveURL(new RegExp(`/m/${id}/repertorio$`));
  await page.getByText('Ressuscitou').click();
  await expect(page.getByRole('button', { name: /Ana Voz/ })).toContainText('A');
  await expect(page.getByRole('button', { name: /Bia Voz/ })).toContainText('D');
});

test('so exclui musica que nao esta em escala', async ({ page, request }) => {
  const id = await criarMinisterio(request, nomeUnico('Excluir música'));
  const usada = await criarMusica(request, id, { titulo: 'Usada' });
  await usarEmEscala(request, id, usada);
  await criarMusica(request, id, { titulo: 'Livre' });

  await page.goto(`/m/${id}/repertorio/${usada}`);
  await expect(page.getByText('Está em alguma escala')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Excluir' })).toBeDisabled();

  await page.goto(`/m/${id}/repertorio`);
  await page.getByRole('link', { name: /Livre/ }).click();
  await page.getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('button', { name: 'Excluir', exact: true }).last().click();
  await expect(page).toHaveURL(`/m/${id}/repertorio`);
  await expect(page.getByRole('link', { name: /Livre/ })).toBeHidden();
  await expect(page.getByRole('link', { name: /Usada/ })).toBeVisible();
});
