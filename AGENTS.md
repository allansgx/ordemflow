# AGENTS.md — OrdemFlow

Regras para qualquer assistente de IA (Claude Code, Cursor, etc.) trabalhando neste
repositório. Leia antes de rodar comandos ou gerar código.

## Sobre o projeto

Projeto de estudo: o objetivo é aprender a stack que a empresa do dono do repo vai
adotar, não entregar velocidade. Ao fazer qualquer mudança, explique o que está
sendo feito e por quê — não apenas execute.

## Gerenciador de pacotes

- Use **pnpm**, sempre.
- Este é um workspace Nx "package-based": **não existe `package.json` por app**.
  Toda dependência (API, web, o que for) é instalada na raiz com `pnpm add`.
  Os `package.json` dentro de `apps/*` são apenas metadados usados no build/empacotamento,
  não pacotes pnpm de verdade — `pnpm --filter` neles não funciona.
- Pacotes com scripts de build nativos (ex.: `@parcel/watcher`, `@prisma/engines`,
  `esbuild`) pedem aprovação em `pnpm-workspace.yaml` (`allowBuilds`). Aprove apenas
  o que for necessário para o projeto rodar.

## Portas

- API (NestJS): `3000`. Web (Next.js): `4200` (configurado em
  `apps/web/project.json`, target `dev`, `args: ["--port=4200"]`). Keycloak: `8080`.

## Banco de dados

- Suba com `pnpm infra:up` (Postgres via Docker Compose, contêiner `ordemflow_postgres`,
  porta `5434`).
- **Nunca mexa no contêiner `aura_postgres`** — é de outro projeto do usuário,
  não relacionado ao OrdemFlow.

## Keycloak

- Sobe junto com `pnpm infra:up` (mesmo `docker-compose.yml`), contêiner
  `ordemflow_keycloak`, porta `8080`, modo `start-dev` (não usar essa config em produção).
- O realm `ordemflow` é importado automaticamente do arquivo versionado
  `keycloak/realm-export.json` (`--import-realm`), com o client `ordemflow-web`,
  as roles `admin`/`tecnico`/`cliente` e 3 usuários de teste (`admin.teste`,
  `tecnico.teste`, `cliente.teste`, senha `ordemflow123`).
- Esse import só acontece se o volume `ordemflow_keycloak_data` estiver vazio
  (realm já existente é ignorado). Para reimportar do zero depois de editar o
  JSON: `docker compose down keycloak && docker volume rm ordemflow_ordemflow_keycloak_data && pnpm infra:up`.
- **Gerado via API do Keycloak, não escrito à mão**: um realm JSON mínimo
  escrito manualmente falha no login (`"Account is not fully set up"`,
  `error="resolve_required_actions"`) porque falta o `firstName`/`lastName`
  dos usuários — o `VERIFY_PROFILE` required action dispara dinamicamente
  quando o perfil está incompleto, independente da lista `requiredActions`
  do próprio usuário. O arquivo atual foi criado configurando um Keycloak
  limpo via REST admin API e depois exportando com `kc.sh export`, que já
  inclui todos os defaults corretos (flows, required actions, etc.).
- Console admin: `http://localhost:8080` (usuário `admin`/`admin`, só dev).
- Client secret (`ordemflow-web-dev-secret`) e senhas de teste são valores
  de desenvolvimento, sem problema estarem no `realm-export.json` versionado.

## Autenticação (Next.js + Keycloak)

- `apps/web/src/auth.ts`: configuração central do NextAuth (Auth.js v5 beta,
  pacote `next-auth@beta`), provider `Keycloak` (lê `AUTH_KEYCLOAK_ID`/`_SECRET`/`_ISSUER`
  do ambiente automaticamente, convenção do v5). Sessão em JWT (cookie),
  `callbacks.jwt` decodifica o `access_token` do Keycloak pra extrair
  `realm_access.roles` e guarda junto com o `accessToken` no token da sessão;
  `callbacks.session` expõe os dois em `session.accessToken`/`session.roles`.
- **Renovação automática do access token**: o `access_token` do Keycloak expira
  em 5 min (`expires_in`). `callbacks.jwt` guarda `accessTokenExpires`
  (`account.expires_at * 1000`, já em ms) e `refreshToken`; em toda chamada
  sem `account` (ou seja, não é o primeiro login), confere se já passou da
  validade e, se sim, troca o `refresh_token` por um novo `access_token` no
  endpoint `/protocol/openid-connect/token` do Keycloak (`grant_type=refresh_token`).
  Se a renovação falhar (refresh_token expirado/revogado), marca
  `token.error = 'RefreshTokenError'`; `UserMenu` observa `session.error` e
  chama `signIn('keycloak')` de novo automaticamente. **Testado de verdade**
  esperando os 5 minutos reais passarem e confirmando que o `access_token`
  muda sozinho, sem precisar relogar.
- **Next.js 16 renomeou `middleware.ts` para `proxy.ts`** (mesma função, só
  nome do arquivo/export mudou — `middleware` virou deprecated). Esse projeto
  já usa `apps/web/src/proxy.ts`. Não recriar `middleware.ts`.
- `apps/web/src/proxy.ts` protege `/clientes/:path*`: sem sessão, redireciona
  pro login do Keycloak (via `/api/auth/signin`).
- `apps/web/src/lib/api-client.ts` tem um interceptor do Axios que busca a
  sessão (`getSession()`) e manda o `accessToken` como `Authorization: Bearer`
  em toda chamada à API. **Isso expõe o access token pro código do browser**
  (via `useSession()`/`getSession()`), não é um proxy BFF que escondo o token
  no servidor — simplificação aceitável pra esse projeto de estudo, mas não é
  o que se faria em produção (lá o ideal é a API Next.js fazer de proxy e o
  token nunca chegar ao client).
- **Augmentação de tipos é chata nessa versão**: `Session`/`JWT` do `next-auth`
  não declaram os campos localmente — eles só re-exportam de `@auth/core`.
  Por isso `declare module "next-auth" { interface Session {...} }` **não
  funciona** pra adicionar campos (o merge não encontra a interface original).
  O fix certo é:
  1. Instalar `@auth/core` como dependência explícita (só pra tipos — sem
     isso o pacote não é resolvível a partir do nosso código no pnpm, que não
     faz hoisting, e a augmentação vira uma declaração órfã que não funde com nada).
  2. Direcionar a augmentação pra `declare module "@auth/core/types"`, não
     `"next-auth"` (ver `apps/web/src/types/next-auth.d.ts`).
  3. O arquivo de augmentação precisa ter pelo menos um `export {}` (ou import
     real) no topo — sem isso o TS trata o arquivo como script global e o
     `declare module` **substitui** o módulo inteiro em vez de só estendê-lo
     (quebra até a importação do `NextAuth(...)` em si, erro bizarro de
     "no call signatures").
- Usuários de teste no Keycloak: `admin.teste` / `tecnico.teste` / `cliente.teste`,
  senha `ordemflow123` (ver seção Keycloak acima).

## Autenticação na API (NestJS)

- `apps/api/src/auth/`: `JwtStrategy` (passport-jwt + `jwks-rsa`) valida o
  `access_token` do Keycloak — assinatura (via JWKS, com cache), emissor
  (`KEYCLOAK_ISSUER` no `.env`) e algoritmo (`RS256`). **Não precisa de
  client secret nenhum** nesse lado — só confia na chave pública do realm.
- `JwtAuthGuard` (exige token válido) + `RolesGuard` (lê `@Roles(...)` via
  `Reflector` e confere contra `realm_access.roles` do token) protegem o
  `ClientesController`: leitura liberada pra qualquer papel autenticado,
  criar/editar exige `admin` ou `tecnico`, excluir exige só `admin`.
- **Simplificação consciente**: não valida `aud` (audience) do token — só
  `iss` + assinatura. O Keycloak emite o `access_token` do `ordemflow-web`
  com `aud: "account"` por padrão (não existe um client dedicado pra API).
  Validar audience exigiria um protocol mapper extra no realm; pra esse
  projeto de estudo, confiar em issuer+assinatura é suficiente.
- Testado com curl + tokens reais (grant `password` direto no Keycloak, só
  pra teste/script — não é o fluxo que o Next.js usa): sem token → 401;
  token de role sem permissão → 403; token forjado (assinatura inválida)
  → 401. Script de teste não ficou no repo (era só pra validar manualmente).
- **Responsável técnico sem tabela de usuários local**: `OrdemServico` guarda
  `tecnicoSub` (o `sub` do Keycloak, estável enquanto a conta existir — serve
  pra filtrar/buscar) e `tecnicoNome` (retrato do nome no momento da
  atribuição, sobrevive se a conta for excluída depois — mesma ideia de uma
  nota fiscal registrar o nome do cliente, não só o ID). Os dois são
  preenchidos automaticamente a partir do token de quem chama
  `POST /ordens-servico/:id/orcar`.
- **`Decimal` do Prisma vira string no JSON**: `quantidade`/`valorUnitario`
  de `ItemOrcamento` chegam na resposta da API como `"150.5"`, não `150.5`
  — é o `toJSON()` do decimal.js (evita perda de precisão convertendo pra
  `number`). O frontend vai precisar converter (`Number(...)`) antes de somar.

## Fila (Redis + BullMQ)

- Redis sobe junto com `pnpm infra:up`, contêiner `ordemflow_redis`, porta
  `6379`, sem senha (só dev). Endereço configurado via `REDIS_HOST`/`REDIS_PORT`
  no `.env`, lidos em `BullModule.forRoot(...)` no `AppModule`.
- **`bullmq` trata o cliente Redis como peer dependency opcional** (`ioredis`,
  `redis` ou até `pg` — ele suporta múltiplos backends). Como o projeto já
  tinha `pg` instalado (pro Prisma), o pnpm "satisfez" esse peer com ele e
  nunca instalou o `ioredis` de verdade — a fila bootava sem erro, mas todo
  job ficava preso (nunca chegava no Redis). Precisou instalar `ioredis`
  manualmente (`pnpm add ioredis`).
- `apps/api/src/notificacoes/`: primeiro producer/worker do projeto, pra
  aprender o padrão. Quando uma ordem de serviço é concluída
  (`OrdensServicoService.concluir`), um job é enfileirado
  (`NotificacoesService.notificarConclusao`); o worker
  (`NotificacoesProcessor`) processa com um delay proposital de 2s simulando
  trabalho real (enviar notificação pra esse cliente) e só loga — não há
  envio de e-mail/SMS de verdade.
- **Cuidado com import circular no nome da fila**: a constante do nome da
  fila (`FILA_NOTIFICACOES`) precisa morar num arquivo próprio
  (`notificacoes.constants.ts`), não dentro do `.module.ts`. Se o module
  exporta a constante e o service/processor importam ela de volta do module
  (que por sua vez importa o service/processor como providers), vira um ciclo
  de `require` — a constante chega como `undefined` em quem a importa de
  volta, e o BullMQ silenciosamente cai no nome de fila `"default"` em vez do
  nome real (erro só aparece depois, como "`BullQueue_default` não
  encontrado" ao injetar a fila certa).

## PDF e Excel

- **Escolhido `pdfme` em vez de Puppeteer** pro PDF: `pdfme` é JS puro,
  baseado em template (campos com posição/tamanho em mm), não precisa de
  navegador — roda leve dentro do worker da fila. Puppeteer abriria um
  Chromium headless por job (~300MB, processo pesado), que faria sentido se
  precisássemos reaproveitar um HTML/CSS já estilizado, mas pro nosso PDF
  (cliente + tabela de itens + total) o `pdfme` é simples e direto.
- `apps/api/src/pdf/`: geração do PDF do orçamento/ordem de serviço acontece
  **dentro de um job da fila** (reaproveitando o Redis+BullMQ da seção
  anterior), não na hora da requisição — `POST /ordens-servico/:id/pdf`
  enfileira e devolve `{ jobId }` na hora; o worker (`PdfProcessor`) gera o
  PDF com `@pdfme/generator` e salva em `apps/api/storage/pdfs/<id>.pdf`
  (pasta gitignored, criada em runtime); `GET /ordens-servico/:id/pdf` serve
  o arquivo se já existir, ou `404` se o worker ainda não terminou. O
  frontend lida com isso fazendo *polling* da rota GET a cada 1s depois do
  POST (ver `apps/web/src/app/ordens-servico/[id]/page.tsx`).
- **Página do `schemas` do `pdfme` é um array, não um objeto**: cada "campo"
  do template precisa de `{ name, type, position, width, height, ... }` —
  passar um `Record<string, Schema>` (sem `name`, indexado pela chave) dá
  erro de tipo na hora de montar o `Template` (a versão instalada, `6.2.8`,
  já usa esse formato; versões antigas da doc do pdfme por aí mostram o
  formato antigo em objeto).
- **Fonte em negrito não existe por padrão**: a fonte default do `pdfme`
  (`getDefaultFont()`) só registra `"Roboto"` — tentar usar um `fontName`
  tipo `"NotoSerif-Bold"` sem registrar essa fonte explicitamente no
  `generate()` quebra. Pra destacar texto sem complicar, usamos só
  `fontSize` maior em vez de negrito.
- Exportação em Excel (`GET /ordens-servico/relatorios/excel`, com
  `ExcelJS`) é **síncrona**, sem passar pela fila — gerar uma planilha com
  os dados já carregados é rápido o suficiente pra não precisar de job em
  background (diferente do PDF, que a issue pediu explicitamente via fila).

## Observabilidade (Pino + Loki + Grafana)

- Loki (`ordemflow_loki`, porta `3100`) e Grafana (`ordemflow_grafana`, porta
  `3001` no host — `3000` já é a API) sobem junto com `pnpm infra:up`. Config
  do Loki em `loki/loki-config.yaml` (storage local em filesystem, modo
  single-binary — não serve pra produção, só pra estudo). Grafana já vem com
  o datasource do Loki pré-configurado via provisioning
  (`grafana/provisioning/datasources/loki.yaml`), sem precisar cadastrar na
  mão — abrir `http://localhost:3001` e já tem acesso de admin (anônimo, só
  dev: `GF_AUTH_ANONYMOUS_ENABLED`).
- `LoggerModule.forRoot(...)` (pacote `nestjs-pino`) em `AppModule` substitui
  o logger padrão do Nest. `main.ts` usa `bufferLogs: true` +
  `app.useLogger(app.get(Logger))` — sem isso, logs de inicialização de
  outros módulos (que rodam antes da troca de logger) se perderiam ou sairiam
  no formato antigo do Nest.
- Cada log sai **em dois lugares ao mesmo tempo** via `pino.transport`
  (`targets`): `pino-pretty` no terminal (legível, só pra dev) e `pino-loki`
  mandando o mesmo log, em JSON, pro Loki (`LOKI_URL` no `.env`, padrão
  `http://localhost:3100` — é o processo da API rodando no host falando com
  o Loki do Docker, por isso `localhost` e não `loki` como nos containers).
  `pino-http` (dependência do `nestjs-pino`) já loga toda request/response
  HTTP automaticamente, sem precisar escrever middleware de log na mão.
- **Achado um problema de segurança real nesse processo**: sem configurar
  `redact`, o `pino-http` loga o header `Authorization` **inteiro** (o JWT em
  texto puro) em cada request — e isso ia parar no Loki, guardado. Corrigido
  com `pinoHttp.redact: { paths: ['req.headers.authorization',
  'req.headers.cookie'], censor: '[Redacted]' }`. Qualquer novo header
  sensível que aparecer (ex.: outro token, API key) precisa entrar nessa
  lista também — não é automático.
- Consultar logs direto via API do Loki (sem abrir o Grafana), útil pra
  depurar: `curl -G http://localhost:3100/loki/api/v1/query_range
  --data-urlencode 'query={app="ordemflow-api"}' --data-urlencode
  "start=<epoch-nanosegundos>"`.

## Testes (Vitest) e Storybook

- **Vitest em vez de Jest de propósito** — é a stack real da empresa, não o
  que o `@nx/nest`/`@nx/next` geram por padrão (que seria Jest). `apps/api`
  e `apps/web` nunca tiveram `jest.config.ts` de verdade (só sobraram uns
  `.spec.ts` de boilerplate "should be defined", sem teste de regra
  nenhuma — removidos: não valia a pena manter teste que não testa nada,
  dado o escopo que escolhemos — ver próximo tópico). `apps/api-e2e`
  continua em Jest, sem mexer (fora do escopo dessa issue).
- **Escopo escolhido**: testar regra de negócio **pura**, sem mockar o
  Prisma pra cada service — CPF (`libs/shared`), schemas Zod (`libs/shared`),
  mapa de transição de status, `RolesGuard`, `ZodValidationPipe`. Testar
  `ClientesService`/`OrdensServicoService` exigiria mockar o `PrismaService`
  inteiro pra cada método só pra voltar a validar lógica que, na real, mora
  nos schemas e nos guards — decidido deixar esse tipo de teste (integração
  de service) pra depois, se fizer falta.
- **`libs/shared`** (`vitest.config.mts`) é o caso mais simples: TypeScript
  puro, sem decorator, sem navegador — roda direto, sem plugin nenhum.
- **`apps/api`** (`vite.config.mts`) precisa do plugin `unplugin-swc`. O
  NestJS resolve injeção de dependência pelo **tipo** do parâmetro do
  construtor, usando `emitDecoratorMetadata` do TypeScript — o
  transformador padrão do Vite/Vitest (esbuild) **não gera** essa metadata
  (ele só apaga os decorators, sem registrar os tipos). Só o SWC gera. Sem
  o plugin, os testes que só fazem `new Classe(mockManual)` passam
  tranquilos (não dependem de DI nenhuma) e escondem o problema — por isso
  existe um teste dedicado só pra provar que a metadata está sendo gerada
  de verdade (`ordens-servico.service.di.spec.ts`, não é teste de regra de
  negócio, é teste de infraestrutura).
- Pra extrair a regra de transição de status (`ABERTA → ORCADA → ...`) pra
  um teste sem precisar do Prisma, ela saiu do `OrdensServicoService` e virou
  uma função pura (`podeTransicionar`) em
  `apps/api/src/ordens-servico/transicoes-status.ts` — o service só chama
  essa função, não duplica a regra.
- **`apps/web`** (`vite.config.mts`) usa `@vitejs/plugin-react` + `jsdom` +
  Testing Library. **Precisa de `afterEach(cleanup)` manual** no
  `vitest-setup.ts` — sem isso, o DOM de um teste continua de pé no
  próximo (vira `Found multiple elements`), porque a limpeza automática da
  Testing Library depende de detectar um test runner global que, aqui, não
  está configurado como `globals: true`.
- **Sem componente reutilizável, Storybook não tem o que mostrar**: antes
  de configurar o Storybook, veio a extração de 3 componentes de
  `apps/web/src/components/` (`Button`, `StatusBadge`, `FormField`) de
  dentro das páginas de Clientes/Ordens de Serviço, que tinham o mesmo
  Tailwind repetido em cada botão/badge/campo de formulário — reduz
  duplicação e dá um alvo de verdade pro Storybook.
- Storybook configurado na mão (`apps/web/.storybook/`), sem usar o
  `storybook init` interativo — esse workspace não tem `package.json` por
  app (tudo é instalado na raiz via pnpm), e o instalador do Storybook
  assume um projeto com `package.json` próprio pra detectar framework e
  instalar dependência sozinho; mais seguro escrever `main.ts`/`preview.ts`
  direto. Framework `@storybook/nextjs`. **`@storybook/addon-essentials`
  resolveu numa versão bem mais antiga (`8.6.14`) que o `storybook` core
  (`11.0.0`)** — matou o build; removido porque, a partir da v8, essas
  funcionalidades (controls, actions, docs) já vêm embutidas no core, o
  addon separado ficou órfão/desatualizado.
- Rodar: `pnpm nx run shared:test` / `api:test` / `web:test` (cada um via
  `vitest run`, target `nx:run-commands` manual — não usamos o plugin
  `@nx/vite` pronto, escrito à mão igual o resto do projeto). Storybook:
  `pnpm nx run web:storybook` (dev, porta `6006`) ou `web:build-storybook`
  (build estático, bom teste de fumaça sem precisar abrir navegador).

## CI (GitHub Actions)

- `.github/workflows/ci.yml`: roda em todo PR e em push na `main` (job
  `test-and-build`) — `pnpm install --frozen-lockfile`, `pnpm db:generate`
  (gera o client do Prisma, não precisa de banco rodando pra isso), os
  testes Vitest de `shared`/`api`/`web` (Issue #7), o build de `api`/`web`
  e o build estático do Storybook (teste de fumaça).
- **`nx run-many -t test` sozinho pega o `api-e2e` também**, e esse é Jest
  de verdade, contra um Postgres/Keycloak reais via
  `apps/api-e2e/src/support/global-setup.ts` — passa local só porque a
  infra já está rodando no Docker Compose do dev, mas não existe nenhuma
  infra no runner do GitHub. Por isso o step de teste do CI é
  `pnpm nx run-many -t test --projects=shared,api,web`, de propósito sem o
  `api-e2e` (que continua fora do escopo da Issue #7, ver seção Testes).
- **Sem step de lint**: este workspace nunca configurou ESLint (os
  generators do Nx estão com `"linter": "none"`) — não existe regra pra
  rodar ainda. Quando/se ESLint entrar no projeto, isso vira um step novo
  aqui.
- Deploy no Azure (API/Web + storage de PDFs) é a outra metade da Issue
  #8, deixada de propósito como decisão separada — cria recurso que cobra
  de verdade, não dá pra fazer sem antes conferir custo.

## Rodar tudo de uma vez

- `pnpm dev` sobe a infra (`infra:up` — Postgres e Keycloak), a API (`nx serve api`)
  e o Web (`nx dev web`) juntos, via `concurrently`, com saída colorida por
  serviço (`[api]`/`[web]`). `Ctrl+C` encerra API e Web, mas a infra continua
  rodando (não precisa reiniciar toda hora) — para parar ela também, `pnpm infra:down`.
- **O `nx serve api` nem sempre recarrega sozinho** quando a mudança envolve
  pacote novo instalado ou módulo novo (aconteceu com `ioredis`, com as rotas
  de PDF): o `dist/apps/api/main.js` é reescrito, mas o processo Node que já
  estava rodando não reinicia — precisa parar (`Ctrl+C`) e rodar `pnpm dev`
  de novo pra valer. Editar um arquivo já existente recarrega sozinho
  normalmente; arquivo novo ou dependência nova, não confiar — testar e, se
  der 404/comportamento antigo, pedir reinício.
- O Nx carrega o `.env` da raiz automaticamente em qualquer task (`nx serve`,
  `nx dev`, etc.) — não precisa de `--env-file` manual nesses casos.

## Prisma

- `generator client` usa `provider = "prisma-client-js"` (o gerador clássico,
  compilado), **não** `"prisma-client"` (o novo gerador TS do Prisma 7). O novo
  gerador usa `export * as X` e `import.meta.url`, que quebram o build do
  Webpack do NestJS (`Cannot get final name for export`, depois
  `Class extends value undefined`). Não trocar sem resolver isso primeiro.
- O client é gerado em `apps/api/src/generated/prisma`, não em `node_modules`.
  É gitignored — rode `pnpm db:generate` após clonar o repo ou mudar
  `prisma/schema.prisma`.
- Conectar ao banco exige um **driver adapter** explícito (`@prisma/adapter-pg`),
  mesmo com o gerador clássico — não basta mais só a `DATABASE_URL` (mudança do
  Prisma 7, vale para os dois geradores).
- Depois de mudar o schema: `pnpm db:migrate`.
- **Erro intermitente, não reproduzido ainda**: apareceu uma vez em runtime
  `ReferenceError: Must call super constructor in derived class before
  accessing 'this' or returning from derived constructor`, vindo de dentro do
  runtime gerado do Prisma (`generated/prisma/runtime/client.js`, função
  `interpretNode`/`execute` — é o interpretador de query plan do driver
  adapter, clientVersion `7.10.1`). Tentei reproduzir com violação de FK,
  campos `Decimal`, `findMany`/`findUnique` com `include` — nenhum reproduziu;
  todos voltaram erro normal (`PrismaClientKnownRequestError`) ou sucesso. Se
  aparecer de novo, anotar exatamente qual ação/request disparou antes de
  investigar mais.

## Commits

- Em **inglês**, seguindo **Conventional Commits** (`feat:`, `fix:`, `chore:`, etc.).
- Mensagem clara e direta: alguém deve ler e entender rápido, sem se cansar.
  Evite detalhar demais — um resumo do que mudou e, se não for óbvio, por quê.

## GitHub Issues

- Uma issue leve por etapa grande do roteiro (ex.: "Autenticação com Keycloak").
  Não criar issues retroativas para o que já foi feito — isso já fica registrado
  nos commits, aqui no AGENTS.md e na conversa.
- `gh` não está instalado no WSL; usar `gh.exe` (o CLI do Windows, acessível via
  interop do WSL). Precisa de `git config --global --add safe.directory` no
  `.gitconfig` do **Windows** (não no do WSL) apontando para o caminho
  `//wsl.localhost/Ubuntu/...` do projeto — sem isso o `gh.exe` recusa o repo
  por "dubious ownership". Mudar esse config é uma config global do Windows:
  pedir para o usuário rodar, não fazer por conta própria.
- Ao fechar uma issue com um commit/PR, referenciar (`Closes #N`) para fechar
  automaticamente no merge.

## Push

- `git push` do WSL não tem credenciais do GitHub configuradas. Usar
  `git.exe push` (o Git do Windows, que já está autenticado) em vez do
  `git` do Linux.
