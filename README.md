# MinistryHub Web

Frontend do [MinistryHub](https://github.com/MatheussilvaDev/MinistryHub), sistema para coordenadores de ministérios de música organizarem ministeriados, repertório e escalas. Feito **para o celular primeiro**: é lá que o coordenador mais usa, muitas vezes na própria igreja.

[![CI](https://github.com/MatheussilvaDev/ministryhub-web/actions/workflows/ci.yml/badge.svg)](https://github.com/MatheussilvaDev/ministryhub-web/actions/workflows/ci.yml)

| Início do ministério                                                                                                  | Menu lateral                                                                             | Ministério                                                                                       |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| <img src="docs/telas/inicio-do-ministerio-celular.png" width="240" alt="Início: escalas de hoje e dos próximos dias"> | <img src="docs/telas/menu-celular.png" width="240" alt="Menu lateral aberto no celular"> | <img src="docs/telas/ministerio-celular.png" width="240" alt="Tela Ministério com os cadastros"> |

<img src="docs/telas/inicio-do-ministerio-computador.png" width="720" alt="No computador, o menu lateral fica sempre aberto">

## Estado

Etapa 9 do MVP 1, em blocos (spec: [`docs/specs/etapa-9-frontend.md`](https://github.com/MatheussilvaDev/MinistryHub/blob/main/docs/specs/etapa-9-frontend.md) no backend):

| Bloco | Conteúdo                                                    | Estado        |
| ----- | ----------------------------------------------------------- | ------------- |
| 9a    | Base: layout mobile-first, escolha do ministério, erros, CI | Entregue (#1) |
| 9b    | Funções e momentos litúrgicos                               | Entregue (#2) |
| 9c    | Ministeriados                                               | Entregue (#3) |
| 9d    | Repertório                                                  | Entregue (#4) |
| 9e    | Escalas                                                     | Entregue (#5) |

Depois do MVP 1, ajustes pedidos nos testes no celular (spec: [`docs/specs/ajustes-mvp1.md`](https://github.com/MatheussilvaDev/MinistryHub/blob/main/docs/specs/ajustes-mvp1.md) no backend): tons dos vocalistas já no cadastro da música (#6); tela de Início, barra inferior nova, menu lateral, campos sem zoom automático, momentos viram temas e datas já preenchidas com hoje (#7).

> Ainda não há login (vem depois do MVP 1). Não exponha o sistema na internet sem a senha de entrada (abaixo).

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

#### Dados de exemplo

Para testar com os dados do protótipo já cadastrados (ministério "Maranathá (exemplo)", ministeriados, repertório e escalas a partir do próximo domingo), suba com o perfil `exemplo` do backend:

```bash
SPRING_PROFILES_ACTIVE=exemplo docker compose up --build
docker compose logs backend | grep -A3 "Dados de exemplo"   # mostra o código do ministério
```

Abra http://localhost:8000 e informe o código em "Abrir pelo código". A carga só acontece uma vez (se o ministério de exemplo já existe, nada é criado) e não mexe nos ministérios que já estão no banco. Para recomeçar do zero, `docker compose down -v` apaga o banco inteiro.

### Como o ministério é escolhido sem login

A tela inicial cria um ministério ou abre um pelo **código** (o id). O navegador guarda os ministérios já abertos (só id e nome, no `localStorage`), e a tela inicial os lista. Dentro de um ministério não há troca: o botão **Sair**, no menu lateral, volta para a tela inicial. As telas de um ministério ficam em `/m/:id/...`, então um link abre o ministério certo. Um interceptor envia o cabeçalho `X-Ministerio-Id` em toda chamada por ministério.

### Sem CORS

O navegador só fala com uma origem: em desenvolvimento, o `ng serve` repassa `/api` ao backend; no container, o nginx faz o mesmo. Por isso o backend não precisa de configuração de CORS.

### Senha de entrada

Enquanto não há login, a imagem do container pede usuário e senha para tudo (telas e `/api`) quando a variável `SENHA_ACESSO` existe. O usuário é `ministryhub`, ou o que estiver em `USUARIO_ACESSO`. Sem a variável, nada é pedido. A senha é uma só para todos: quem a tem abre qualquer ministério.

A publicação (Cloud Run e Neon, a cada merge na `main`) está em [`docs/publicacao.md`](https://github.com/MatheussilvaDev/MinistryHub/blob/main/docs/publicacao.md), no backend.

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
├── core         MinisterioAtual, interceptors, guard, layout (shell com barra e menu lateral)
├── shared       ErroApi, avisos, confirmação, estado vazio, chip de status
├── ministerio   tela inicial e dados do ministério
├── funcao       funções (Voz, Violão...)
├── tema         temas das músicas (Adoração, Conversão...), antes "momentos litúrgicos"
├── ministeriado ministeriados (lista paginada com filtros, cadastro em tela inteira)
├── repertorio   músicas, tons dos vocalistas e histórico
├── escala       escalas: integrantes, confirmação, músicas (arrastar para ordenar), avisos e o mês inteiro
└── inicio       tela de início do ministério: escalas de hoje, dos próximos dias e avisos
```

Decisões e convenções em [`CLAUDE.md`](CLAUDE.md).
