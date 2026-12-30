# CLAUDE.md

Contexto e regras para quem desenvolve no frontend do MinistryHub (pessoas e agentes).

## O projeto

Frontend Angular do [MinistryHub](https://github.com/MatheussilvaDev/MinistryHub) (backend Java/Spring em outro repositório). O coordenador de um ministério de música cuida de funções, ministeriados, repertório e escalas. Primeiro usuário real: Ministério de Música Maranathá. Também é portfólio, então clareza e testes importam tanto quanto funcionar.

Fonte da verdade (no repositório do backend):

- `docs/specs/etapa-9-frontend.md`: escopo, telas por bloco (9a a 9e), decisões do grupo 5 e a seção **Mobile-first**.
- `docs/decisoes.md` e `docs/adr/`: decisões do sistema.
- Swagger do backend (`/swagger-ui.html`): contrato da API.

## Stack

Angular 22, TypeScript 6, Angular Material 3 + CDK, Signal Forms, Vitest (`ng test`), Playwright, ESLint + Prettier, npm. Sem NgRx, sem Tailwind, sem SSR.

## Regras

- **Mobile-first.** Estilos base para 360 px; `@media (min-width: 600px | 960px)` só acrescenta. Alvos de toque com pelo menos 48 × 48 px; nada depende de hover; listas em cartões no celular; filtros e diálogos como folha inferior (`MatBottomSheet`); nenhuma tela com rolagem horizontal (o e2e confere).
- **Componentes standalone, `OnPush`, signals.** `input()`/`output()`, `inject()`, controle de fluxo `@if`/`@for`. Sem NgModules, sem `any`.
- **Tipos da API só do `schema.d.ts`**, pelos apelidos de `src/app/api/tipos.ts`. Nunca escreva uma interface que repita um DTO. Mudou o backend: `npm run api:tipos` e commite o `schema.d.ts`.
- **Serviços de API escritos à mão** (`<Entidade>Api`), um por feature: escritas devolvem `Promise` (encaixam no `submit()` dos Signal Forms); leituras de lista usam `httpResource`.
- **O backend tem as regras.** O formulário valida só o que ajuda quem digita (obrigatório, tamanho, formato). A mensagem mostrada é sempre a do backend, sem reescrever.
- **Erros**: toda falha HTTP chega como `ErroApi` (`erroInterceptor`). Em formulário, devolva `errosDaApi(formulario, erro)` na `action` do `submit()`: 400 vai para os campos, o resto para o topo do formulário. Fora de formulário, `Avisos.erro(erro)`.
- **Ministério**: rotas por ministério ficam sob `/m/:ministerioId` (o `ministerioGuard` carrega o ministério); o `ministerioInterceptor` põe o `X-Ministerio-Id`. Nunca monte o cabeçalho à mão. Ministério inativo: `MinisterioAtual.somenteLeitura()` desabilita os botões de escrita.
- **Datas** em pt-BR, no fuso do ministério (`-03:00`, configurado no `DatePipe`).
- **Ações que não se desfazem ou que travam o uso** (excluir, cancelar, inativar o ministério) pedem confirmação com `Confirmacao.perguntar(...)`. Ativar e desativar um cadastro (função, tema) não pedem: desfazem com um toque.
- **Formulários têm peças próprias, não `mat-form-field`.** Estilo em `src/_formularios.scss` (global): `app-campo` (rótulo em cima, dica ou erro embaixo) com o controle nativo e `appControle` dentro; `.segmentos` para uma entre poucas opções, `.pilulas` para opções curtas, `.opcao.linha` para opções com explicação, sempre com `input` nativo (rádio ou caixa de marcar) cobrindo a opção; `<select>` nativo para listas longas; `.linha-de-acao` para inativar, excluir e tirar. Seções em `.cartao-de-campos` (campo branco no cartão cinza, cinza na folha branca). Tom se escolhe por toque (`SeletorDeTom`, `CampoDeTom`), nunca digitando. Um botão preto por tela (`app-botao-salvar`); vermelho só na confirmação do que apaga (`perigo: true` em `Confirmacao.perguntar`).
- **Logo**: `app-logo` (`shared/logo.ts`), sempre com o nome "MinistryHub" ao lado; o azul `--mh-azul-da-marca` é só da cruz, não vira cor de botão ou link. Os ícones do navegador e do iPhone ficam em `public/` e têm o desenho próprio para tamanho pequeno.
- **Folha = de baixo no celular, janela central no computador.** É o mesmo `MatBottomSheet`; a partir de 960 px o CSS global o centraliza. O conteúdo é um `.folha` com `app-cabecalho-da-folha`, os campos, `.botoes` e, por último, `.outras-acoes`.
- **Cadastro simples = lista + folha.** A lista abre o formulário numa folha (`<Entidade>Folha`). Salvar acontece na folha, com os erros no formulário; a folha devolve `'alternarStatus'` ou `'excluir'` e a lista faz o resto (confirmação, chamada, aviso, `reload()`). Ver `funcao/`.
- **Cadastro grande = tela inteira.** Quando o formulário não cabe numa folha (ministeriado), a lista navega para `<entidade>/novo` e `<entidade>/:id`; o id chega como `input()` (`withComponentInputBinding`), a rota leva `data: { formulario: true }` e, depois de salvar ou excluir, a tela volta para a lista. Ações que valem na hora (ativar, tons do vocalista) atualizam uma cópia (`atual`) com a resposta do backend, sem `reload()`, para não apagar o que já foi digitado no formulário. O formulário é um `.tela-formulario` com `app-cabecalho-do-formulario`, `.colunas` e `.botoes`: no celular, o topo e a barra de navegação saem e o salvar fica preso embaixo; no computador, os botões vão para o cabeçalho e os cartões ficam em duas colunas. Ver `ministeriado/` e `repertorio/`.
- **Página com várias partes (escala)**: cada parte muda numa folha própria (`IntegranteFolha`, `MusicaDaEscalaFolha`), que chama a API e devolve a escala inteira; a página troca o valor do `httpResource` (`escala.value.set(...)`), sem `reload()`. Datas da escala em `escala/datas.ts` (data e hora separadas, offset `-03:00`).
- **Mês das escalas** (`escalas/mes?mes=aaaa-mm`, `EscalasDoMesPage`): domingo sem escala é só da tela; o rascunho nasce no backend quando alguém é escalado ou ganha uma observação, com o padrão dos domingos (título "Grupo de Jovens" e local "COC", fixos em `padraoDosDomingos`; horário do último domingo; dá para trocar na hora). O cartão do dia abre a escala ou, sem nenhuma, `escalas/nova` com a data e o padrão no endereço; `?mes=` acompanha a pessoa nessas telas para o voltar levar ao mês. Publicar é sempre uma escala por vez. As contas de datas e funções ficam em `escala/mes.ts`.
- **Exportar escalas** (`ExportarEscalasFolha`, nas visões Lista e Mês): as escalas de um período como texto para o grupo do WhatsApp, sem as canceladas nem quem recusou. O formato é o que o Maranathá usa e fica em `escala/exportar.ts`, com os títulos entre asteriscos (negrito no WhatsApp): "Momento ES: Mini IDE" e "Matheus&Kauan" (os dois no violão) são fixos no código, como o padrão dos domingos.
- **Listas paginadas** usam "Carregar mais" (nada de números de página): um `linkedSignal` volta a página para 0 quando a busca ou os filtros mudam e outro soma as páginas carregadas. Filtros (inclusive os temas do repertório) abrem numa folha, por um botão ao lado da busca, e aparecem como etiquetas que se tiram com um toque.
- **Navegação**: barra inferior no celular (Início, Escalas, Repertório, Ministério) e menu lateral (`MatSidenav`), que no celular abre pelo botão do topo e a partir de 960 px fica sempre aberto, sem a barra. O menu lateral tem Início, Escalas, Repertório e Ministeriados e, no grupo "Configurações", Ministério, Funções e Temas. Os destinos ficam em `core/layout/navegacao.ts`; no celular, os cadastros (ministeriados, funções, temas) também abrem pela tela Ministério e deixam "Ministério" destacado na barra.
- **Não se troca de ministério dentro do sistema**: "Sair", no fim do menu lateral, volta para a tela inicial (escolher, criar ou esquecer um ministério). Se o endereço mudar de um ministério para outro (histórico do navegador), a tela é recriada (`@for` com `track` no id em volta do `<router-outlet>` do `Shell`), então os componentes não precisam reagir à troca.
- **O título da aba é sempre "MinistryHub"** (`src/index.html`): não ponha `title` nas rotas.
- Toda tela é carregada sob demanda (`loadComponent`). Orçamento do bundle inicial: 550 kB (aviso), 1 MB (erro). O `main` leva o código dos módulos do Angular e do Material que o app inteiro usa (inclusive as partes que só as telas sob demanda chamam), então cresce um pouco com cada componente novo do Material.
- Nomes do domínio em português sem acento (`Ministeriado`, `Funcao`); termos técnicos em inglês (`Api`, `Page`, `routes`). Página: `<nome>-page.ts`, classe `<Nome>Page`.

## Como rodar e testar

```bash
npm start              # precisa do backend em localhost:8080
npm test               # Vitest
npm run lint && npm run format:check
npm run e2e            # Playwright, backend no ar
```

- Teste unitário de componente: `TestBed.createComponent`, API trocada por `vi.fn()` (`{ provide: FuncaoApi, useValue: { listar } }`), dados de exemplo em `src/app/testes.ts`.
- Teste de serviço de API: `provideHttpClientTesting()` + `HttpTestingController`, conferindo método, URL e corpo.
- E2e: cada teste cria os próprios dados pela API (`e2e/apoio.ts`, nomes com `nomeUnico`), porque o banco é compartilhado entre os perfis. Chame `semRolagemHorizontal(page)` em toda tela nova (confere também que nenhum campo tem letra menor que 16 px, o que faria o iPhone aproximar a tela). Listas da página: `page.locator('main mat-nav-list a')`, porque o menu lateral também é uma `mat-nav-list`. Use `getByLabel(..., { exact: true })`: "Nome" também casa com "Buscar pelo nome" da tela anterior enquanto a navegação termina.
- Nomes de teste descrevem o comportamento em português.

## Fluxo de trabalho

- Um bloco da etapa 9 por branch e PR, com CI verde e revisão do Matheus antes do merge.
- Prefira código explícito e pequeno a abstrações espertas; explique no PR o que não for óbvio.
