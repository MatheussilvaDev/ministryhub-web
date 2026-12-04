# MinistryHub Web

Frontend do [MinistryHub](https://github.com/MatheussilvaDev/MinistryHub), sistema para coordenadores de ministérios de música organizarem ministeriados, repertório e escalas. Feito **para o celular primeiro**: é lá que o coordenador mais usa, muitas vezes na própria igreja.

[![CI](https://github.com/MatheussilvaDev/ministryhub-web/actions/workflows/ci.yml/badge.svg)](https://github.com/MatheussilvaDev/ministryhub-web/actions/workflows/ci.yml)

| Início                                                                              | Ministério criado                                                                                      | Dados do ministério                                                                                     |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| <img src="docs/telas/inicio-celular.png" width="240" alt="Tela inicial no celular"> | <img src="docs/telas/ministerio-criado-celular.png" width="240" alt="Ministério criado, com o código"> | <img src="docs/telas/dados-do-ministerio-celular.png" width="240" alt="Dados do ministério no celular"> |

<img src="docs/telas/mais-computador.png" width="720" alt="No computador, a navegação vira menu lateral">

## Estado

Etapa 9 do MVP 1, em blocos (spec: [`docs/specs/etapa-9-frontend.md`](https://github.com/MatheussilvaDev/MinistryHub/blob/main/docs/specs/etapa-9-frontend.md) no backend):

| Bloco | Conteúdo                                                    | Estado        |
| ----- | ----------------------------------------------------------- | ------------- |
| 9a    | Base: layout mobile-first, escolha do ministério, erros, CI | Entregue (#1) |
| 9b    | Funções e momentos litúrgicos                               | Entregue (#2) |
| 9c    | Ministeriados                                               | Entregue (#3) |
| 9d    | Repertório                                                  | Entregue (#4) |
| 9e    | Escalas                                                     | Em revisão    |

> Ainda não há login (vem depois do MVP 1). Não exponha o sistema na internet sem uma proteção na frente.

## Stack

Angular 22 (standalone, zoneless, signals, `OnPush`), Signal Forms, Angular Material 3 + CDK, TypeScript 6, Vitest, Playwright, ESLint (`angular-eslint`), Prettier, nginx (container), GitHub Actions.

## Como rodar

Requisitos: Node 22.22 ou mais novo (ou 24.15+) e o backend no ar em `http://localhost:8080` (veja o [README do backend](https://github.com/MatheussilvaDev/MinistryHub#como-rodar)).

```bash
npm install
npm start          # http://localhost:4200, com /api repassado ao backend (proxy.conf.json)
```

Tudo em containers (banco, backend construído do repositório dele e frontend):

```bash
docker compose up --build    # http://localhost:8000
```

### Como o ministério é escolhido sem login

A tela inicial cria um ministério ou abre um pelo **código** (o id). O navegador guarda os ministérios já abertos (só id e nome, no `localStorage`), e o seletor no topo troca entre eles. As telas de um ministério ficam em `/m/:id/...`, então um link abre o ministério certo. Um interceptor envia o cabeçalho `X-Ministerio-Id` em toda chamada por ministério.

### Sem CORS

O navegador só fala com uma origem: em desenvolvimento, o `ng serve` repassa `/api` ao backend; no container, o nginx faz o mesmo. Por isso o backend não precisa de configuração de CORS.

## Testes

```bash
npm test               # unitários (Vitest)
npm run lint
npm run e2e            # Playwright: precisa do backend em localhost:8080
```

Os e2e rodam em três perfis: **celular Android** (Pixel 7), **iPhone** (iPhone 14, WebKit) e **computador**. Todos conferem que nenhuma tela rola para o lado.

## Tipos da API

Os tipos vêm do OpenAPI do backend, gerados com `openapi-typescript` em `src/app/api/schema.d.ts` (versionado):

```bash
npm run api:tipos      # com o backend no ar
```

O código usa os apelidos de `src/app/api/tipos.ts`, nunca interfaces escritas à mão. O CI regera o arquivo contra o backend da `main` e falha se ele estiver desatualizado.

## Estrutura

```
src/app
├── api          schema.d.ts (gerado) e apelidos dos tipos
├── core         MinisterioAtual, interceptors, guard, layout (shell, seletor de ministério)
├── shared       ErroApi, avisos, confirmação, estado vazio, chip de status
├── ministerio   tela inicial e dados do ministério
├── funcao       funções (Voz, Violão...)
├── momento      momentos litúrgicos
├── ministeriado ministeriados (lista paginada com filtros, cadastro em tela inteira)
├── repertorio   músicas, tons dos vocalistas e histórico
├── escala       escalas: integrantes, confirmação, músicas (arrastar para ordenar) e avisos
└── mais         destinos que não cabem na barra inferior
```

Decisões e convenções em [`CLAUDE.md`](CLAUDE.md).
