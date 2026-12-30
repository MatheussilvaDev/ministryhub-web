import { type Page, expect } from '@playwright/test';

import {
  adicionarIntegrante,
  criarEscala,
  criarMinisteriado,
  criarMinisterio,
  criarMusica,
  daquiA,
  emailUnico,
  idDaFuncao,
  nomeUnico,
  semRolagemHorizontal,
  test,
} from './apoio';

/** Ministério com Ana (voz), Bruno (violão, em preparação) e duas músicas. */
async function prepararMinisterio(request: Parameters<typeof criarMinisterio>[0]) {
  const id = await criarMinisterio(request, nomeUnico('Escalas'));
  const voz = await idDaFuncao(request, id, 'Voz');
  const violao = await idDaFuncao(request, id, 'Violão');
  const ana = await criarMinisteriado(request, id, {
    nome: 'Ana Voz',
    email: emailUnico('ana'),
    funcaoIds: [voz],
  });
  const resposta = await request.post('/api/v1/ministeriados', {
    headers: { 'X-Ministerio-Id': String(id) },
    data: {
      nome: 'Bruno Violão',
      email: emailUnico('bruno'),
      funcoes: [{ funcaoId: violao, tipoMinisteriado: 'PREPARACAO' }],
    },
  });
  expect(resposta.status()).toBe(201);
  const bruno = ((await resposta.json()) as { id: number }).id;
  await criarMusica(request, id, { titulo: 'Noite de Paz', artista: 'Franz Gruber' });
  await criarMusica(request, id, { titulo: 'Santo' });
  return { id, voz, violao, ana, bruno };
}

const integrante = (page: Page, nome: string) =>
  page.getByRole('button', { name: new RegExp(`^${nome}`) });

test('cria, escala, confirma, poe musicas e publica', async ({ page, request }) => {
  const { id } = await prepararMinisterio(request);

  await page.goto(`/m/${id}/escalas`);
  await expect(page.getByText('Nenhuma escala por aqui')).toBeVisible();
  await semRolagemHorizontal(page);

  await page.getByRole('button', { name: 'Nova escala' }).click();
  await expect(page).toHaveURL(`/m/${id}/escalas/nova`);
  await page.getByLabel('Título', { exact: true }).fill('Missa de domingo');
  await page.getByLabel('Data', { exact: true }).fill(daquiA(5));
  await page.getByLabel('Local').fill('Igreja Matriz');
  await semRolagemHorizontal(page);
  await page.getByRole('button', { name: 'Criar escala' }).click();

  await expect(page).toHaveURL(new RegExp(`/m/${id}/escalas/\\d+$`));
  await expect(page.getByRole('heading', { name: 'Missa de domingo' })).toBeVisible();
  await expect(page.getByText('Ninguém escalado ainda.')).toBeVisible();

  // Escalar Ana na voz e Bruno no violão (só ele, em preparação: gera aviso).
  await page.getByRole('button', { name: 'Escalar alguém' }).click();
  await page.getByRole('radio', { name: /Ana Voz/ }).check();
  // Ela só tem uma função, que já vem marcada.
  await expect(page.getByRole('checkbox', { name: 'Voz' })).toBeChecked();
  await semRolagemHorizontal(page);
  await page.getByRole('button', { name: 'Escalar', exact: true }).click();
  await expect(integrante(page, 'Ana Voz')).toContainText('Pendente');

  await page.getByRole('button', { name: 'Escalar alguém' }).click();
  await expect(page.getByRole('radio', { name: /Bruno Violão/ })).toBeVisible();
  await expect(page.getByRole('radio', { name: /Ana Voz/ })).toBeHidden();
  await page.getByRole('searchbox', { name: 'Quem vai servir' }).fill('violao');
  await page.getByRole('radio', { name: /Bruno Violão/ }).check();
  await page.getByRole('button', { name: 'Escalar', exact: true }).click();
  await expect(
    page.getByText('A função Violão está só com ministeriados em preparação.'),
  ).toBeVisible();

  // Confirmação: Ana confirma; Bruno recusa com motivo.
  await integrante(page, 'Ana Voz').click();
  await page.getByRole('radio', { name: 'Confirmado' }).check();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(integrante(page, 'Ana Voz')).toContainText('Confirmado');
  await integrante(page, 'Bruno Violão').click();
  await page.getByRole('radio', { name: 'Recusado' }).check();
  await page.getByLabel('Motivo (opcional)').fill('Viagem');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(integrante(page, 'Bruno Violão')).toContainText('“Viagem”');
  await expect(page.getByText(/Bruno Violão recusou/)).toBeVisible();

  // Músicas: busca no repertório, vocalista e tom.
  await page.getByRole('button', { name: 'Pôr uma música' }).click();
  await page.getByRole('searchbox', { name: 'Música' }).fill('noite');
  await expect(page.getByRole('radio', { name: /Santo/ })).toBeHidden();
  await page.getByRole('radio', { name: /Noite de Paz/ }).check();
  await page.getByRole('radio', { name: 'Ana Voz' }).check();
  await page.getByRole('button', { name: /^Tom:/ }).click();
  await page.getByRole('radio', { name: 'A', exact: true }).check();
  await semRolagemHorizontal(page);
  await page.getByRole('button', { name: 'Pôr na escala' }).click();
  await expect(page.getByRole('button', { name: /^Noite de Paz/ })).toContainText('Ana Voz');
  await expect(page.getByLabel('Tom A')).toBeVisible();

  await page.getByRole('button', { name: 'Publicar' }).click();
  await page.getByRole('button', { name: 'Publicar', exact: true }).last().click();
  await expect(page.locator('app-etiqueta-da-escala')).toHaveText('Publicada');
  await expect(page.getByRole('button', { name: 'Excluir rascunho' })).toBeHidden();
  await semRolagemHorizontal(page);

  await page.getByRole('link', { name: 'Voltar para as escalas' }).click();
  await expect(page.getByRole('link', { name: /Missa de domingo/ })).toContainText('Publicada');
});

test('avisa o conflito de horario e leva a outra escala', async ({ page, request }) => {
  const { id, voz, ana } = await prepararMinisterio(request);
  const missa = await criarEscala(request, id, { titulo: 'Missa', dias: 3 });
  const casamento = await criarEscala(request, id, {
    titulo: 'Casamento',
    dias: 3,
    inicio: '20:00',
    fim: '22:00',
  });
  await adicionarIntegrante(request, id, missa, ana, [voz]);
  await adicionarIntegrante(request, id, casamento, ana, [voz]);

  await page.goto(`/m/${id}/escalas/${missa}`);
  await expect(page.getByText(/Ana Voz também está na escala "Casamento"/)).toBeVisible();
  await page.getByRole('link', { name: 'Ver a outra escala' }).click();
  await expect(page).toHaveURL(`/m/${id}/escalas/${casamento}`);
  await expect(page.getByRole('heading', { name: 'Casamento' })).toBeVisible();
});

test('reordena as musicas arrastando e salva a ordem', async ({ page, request }) => {
  const { id } = await prepararMinisterio(request);
  const escala = await criarEscala(request, id, { titulo: 'Ensaio' });
  const musicas = (await (
    await request.get('/api/v1/musicas', { headers: { 'X-Ministerio-Id': String(id) } })
  ).json()) as { conteudo: { id: number; titulo: string }[] };
  const porTitulo = (titulo: string) => musicas.conteudo.find((m) => m.titulo === titulo)!.id;
  await request.put(`/api/v1/escalas/${escala}/musicas`, {
    headers: { 'X-Ministerio-Id': String(id) },
    data: [{ musicaId: porTitulo('Santo') }, { musicaId: porTitulo('Noite de Paz') }],
  });

  await page.goto(`/m/${id}/escalas/${escala}`);
  const titulos = page.locator('app-musicas-da-escala .titulo');
  await expect(titulos).toHaveText(['Santo', 'Noite de Paz']);

  const alca = page.getByRole('button', { name: 'Arrastar Noite de Paz' });
  const destino = page.getByRole('button', { name: 'Arrastar Santo' });
  // No celular, a lista pode estar atrás da barra de navegação flutuante: traz para o meio da tela.
  await destino.evaluate((alcaDoSanto) => alcaDoSanto.scrollIntoView({ block: 'center' }));
  const de = (await alca.boundingBox())!;
  const para = (await destino.boundingBox())!;
  await page.mouse.move(de.x + de.width / 2, de.y + de.height / 2);
  await page.mouse.down();
  for (let passo = 1; passo <= 10; passo++) {
    await page.mouse.move(de.x + de.width / 2, de.y + (para.y - 10 - de.y) * (passo / 10));
  }
  await page.mouse.up();

  await expect(titulos).toHaveText(['Noite de Paz', 'Santo']);
  await page.reload();
  await expect(titulos).toHaveText(['Noite de Paz', 'Santo']);
});

test('cancela a publicada, que fica so leitura, e exclui o rascunho', async ({ page, request }) => {
  const { id, voz, ana } = await prepararMinisterio(request);
  const publicada = await criarEscala(request, id, { titulo: 'Publicada' });
  await adicionarIntegrante(request, id, publicada, ana, [voz]);
  await request.post(`/api/v1/escalas/${publicada}/publicar`, {
    headers: { 'X-Ministerio-Id': String(id) },
  });
  const rascunho = await criarEscala(request, id, { titulo: 'Rascunho', dias: 8 });

  await page.goto(`/m/${id}/escalas/${publicada}`);
  await page.getByRole('button', { name: 'Cancelar escala' }).click();
  await page.getByRole('button', { name: 'Cancelar escala', exact: true }).last().click();
  await expect(page.locator('app-etiqueta-da-escala')).toHaveText('Cancelada');
  await expect(page.getByRole('button', { name: 'Escalar alguém' })).toBeHidden();
  await expect(page.getByRole('link', { name: 'Editar dados' })).toBeHidden();
  await expect(integrante(page, 'Ana Voz')).toBeDisabled();

  await page.goto(`/m/${id}/escalas/${rascunho}`);
  await page.getByRole('button', { name: 'Excluir rascunho' }).click();
  await page.getByRole('button', { name: 'Excluir', exact: true }).last().click();
  await expect(page).toHaveURL(`/m/${id}/escalas`);
  await expect(page.getByRole('link', { name: /^Rascunho/ })).toBeHidden();
  await expect(page.getByRole('link', { name: /^Publicada/ })).toContainText('Cancelada');
});

test('edita os dados e filtra por ministeriado', async ({ page, request }) => {
  const { id, voz, ana } = await prepararMinisterio(request);
  const comAna = await criarEscala(request, id, { titulo: 'Com Ana', dias: 2 });
  await adicionarIntegrante(request, id, comAna, ana, [voz]);
  await criarEscala(request, id, { titulo: 'Sem Ana', dias: 4 });

  await page.goto(`/m/${id}/escalas/${comAna}`);
  await page.getByRole('link', { name: 'Editar dados' }).click();
  await expect(page).toHaveURL(`/m/${id}/escalas/${comAna}/editar`);
  await expect(page.getByLabel('Início', { exact: true })).toHaveValue('19:00');
  await page.getByLabel('Fim', { exact: true }).fill('01:00');
  await expect(page.getByText('Termina no dia seguinte.')).toBeVisible();
  await page.getByLabel('Fim', { exact: true }).fill('21:30');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page).toHaveURL(`/m/${id}/escalas/${comAna}`);
  await expect(page.getByText(/às 21h30/)).toBeVisible();

  await page.goto(`/m/${id}/escalas`);
  await expect(page.locator('main .escalas a')).toHaveCount(2);
  await page.getByRole('button', { name: 'Filtros' }).click();
  await page.getByRole('combobox', { name: 'Ministeriado' }).selectOption('Ana Voz');
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.locator('main .escalas a')).toHaveCount(1);
  await expect(page.getByRole('link', { name: /Com Ana/ })).toBeVisible();
  await semRolagemHorizontal(page);
});

/** O mês que vem, `aaaa-mm`: nele todos os domingos ainda vão acontecer. */
function mesQueVem(): string {
  const [ano, mes] = daquiA(0).split('-').map(Number);
  return new Date(Date.UTC(ano, mes, 1)).toISOString().slice(0, 7);
}

test('monta os domingos do mes e publica um de cada vez', async ({ page, request }) => {
  const { id } = await prepararMinisterio(request);

  await page.goto(`/m/${id}/escalas`);
  await page.getByRole('link', { name: 'Mês', exact: true }).click();
  await expect(page).toHaveURL(`/m/${id}/escalas/mes`);
  await page.goto(`/m/${id}/escalas/mes?mes=${mesQueVem()}`);
  const dias = page.getByRole('list', { name: 'Dias do mês' }).getByRole('listitem');
  await expect(dias.first()).toContainText('Sem escala');
  const quantos = await dias.count();
  expect(quantos).toBeGreaterThanOrEqual(4);
  await semRolagemHorizontal(page);

  // O padrão muda uma vez e vale para os domingos criados depois.
  await expect(page.getByText('19h às 21h · COC')).toBeVisible();
  await page.getByRole('button', { name: 'Alterar padrão' }).click();
  await page.getByLabel('Fim', { exact: true }).fill('20:30');
  await semRolagemHorizontal(page);
  await page.getByRole('button', { name: 'Usar nos domingos' }).click();
  await expect(page.getByText('19h às 20h30 · COC')).toBeVisible();
  await dias.nth(0).getByRole('button', { name: /^Voz/ }).click();
  await page.getByRole('checkbox', { name: /Ana Voz/ }).check();
  await semRolagemHorizontal(page);
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(dias.nth(0).getByRole('button', { name: /^Voz/ })).toContainText('Ana Voz');
  await expect(dias.nth(0)).toContainText('Rascunho');

  await dias
    .nth(1)
    .getByRole('button', { name: /^Violão/ })
    .click();
  await expect(page.getByRole('checkbox', { name: /Ana Voz/ })).toBeHidden();
  await page.getByRole('checkbox', { name: /Bruno Violão/ }).check();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(dias.nth(1)).toContainText('Grupo de Jovens');

  await dias.nth(1).getByRole('button', { name: 'Pôr observação' }).click();
  await page.getByLabel('Observações (opcional)').fill('Ana não vai estar');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(dias.nth(1)).toContainText('Ana não vai estar');

  await dias
    .nth(0)
    .getByRole('button', { name: /^Publicar/ })
    .click();
  await page.getByRole('button', { name: 'Publicar', exact: true }).click();
  await expect(dias.nth(0)).toContainText('Publicada');
  await expect(dias.nth(1)).toContainText('Rascunho');

  // Vale depois de recarregar, e tirar a única função tira a pessoa da escala.
  await page.reload();
  await expect(dias).toHaveCount(quantos);
  await expect(dias.nth(0)).toContainText('Publicada');
  await dias
    .nth(1)
    .getByRole('button', { name: /^Violão/ })
    .click();
  await page.getByRole('checkbox', { name: /Bruno Violão/ }).uncheck();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(dias.nth(1).getByRole('button', { name: /^Violão/ })).toContainText('Escalar');
  await semRolagemHorizontal(page);
});

test('abre pelo cartao do mes um domingo sem ninguem, poe musica e volta para o mes', async ({
  page,
  request,
}) => {
  const { id } = await prepararMinisterio(request);
  const mes = mesQueVem();
  await page.goto(`/m/${id}/escalas/mes?mes=${mes}`);
  const dias = page.getByRole('list', { name: 'Dias do mês' }).getByRole('listitem');

  // Toca num canto do cartão, longe dos botões e do texto.
  await dias.nth(1).click({ position: { x: 6, y: 40 } });
  await expect(page).toHaveURL(/escalas\/nova\?/);
  await expect(page.getByLabel('Data', { exact: true })).toHaveValue(new RegExp(`^${mes}-`));
  await expect(page.getByLabel('Título', { exact: true })).toHaveValue('Grupo de Jovens');
  await expect(page.getByLabel('Local')).toHaveValue('COC');
  await semRolagemHorizontal(page);
  await page.getByRole('button', { name: 'Criar escala' }).click();

  await expect(page.getByText('Ninguém escalado ainda.')).toBeVisible();
  await page.getByRole('button', { name: 'Pôr uma música' }).click();
  await page.getByRole('radio', { name: /Santo/ }).check();
  await page.getByRole('button', { name: 'Pôr na escala' }).click();
  await expect(page.getByRole('button', { name: /^Santo/ })).toBeVisible();

  await page.getByRole('link', { name: 'Voltar para as escalas' }).click();
  await expect(page).toHaveURL(`/m/${id}/escalas/mes?mes=${mes}`);
  await expect(dias.nth(1)).toContainText('Rascunho');
  await dias.nth(1).click({ position: { x: 6, y: 40 } });
  await expect(page.getByRole('heading', { name: 'Grupo de Jovens' })).toBeVisible();
});

test('exporta as escalas do periodo como texto para o WhatsApp', async ({ page, request }) => {
  const { id, voz, violao, ana, bruno } = await prepararMinisterio(request);
  const primeira = await criarEscala(request, id, { dias: 2 });
  await adicionarIntegrante(request, id, primeira, ana, [voz]);
  await adicionarIntegrante(request, id, primeira, bruno, [violao]);
  const segunda = await criarEscala(request, id, { dias: 9 });
  await adicionarIntegrante(request, id, segunda, ana, [voz]);

  await page.goto(`/m/${id}/escalas`);
  await semRolagemHorizontal(page);
  await page.getByRole('button', { name: 'Exportar' }).click();
  await page.getByLabel('Data início', { exact: true }).fill(daquiA(1));
  await page.getByLabel('Data fim', { exact: true }).fill(daquiA(9));

  const diaEMes = (data: string) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;
  await expect(page.getByLabel('Texto', { exact: true })).toHaveValue(
    [
      `*Escala ${diaEMes(daquiA(2))}*`,
      '*Momento ES*: Mini IDE',
      '*Voz*: @Ana Voz',
      '*Violão*: @Bruno Violão',
      '',
      `*Escala ${diaEMes(daquiA(9))}*`,
      '*Momento ES*: Mini IDE',
      '*Voz*: @Ana Voz',
    ].join('\n'),
  );
  await semRolagemHorizontal(page);
  await page.getByRole('button', { name: 'Copiar' }).click();
  await expect(page.getByText('Escalas copiadas. É só colar no WhatsApp.')).toBeVisible();
  await expect(page.getByLabel('Texto', { exact: true })).toBeHidden();
});
