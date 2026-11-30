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
  `apps/web/project.json`, target `dev`, `args: ["--port=4200"]`).

## Banco de dados

- Suba com `pnpm db:up` (Postgres via Docker Compose, contêiner `ordemflow_postgres`,
  porta `5434`).
- **Nunca mexa no contêiner `aura_postgres`** — é de outro projeto do usuário,
  não relacionado ao OrdemFlow.

## Rodar tudo de uma vez

- `pnpm dev` sobe o banco (`db:up`), a API (`nx serve api`) e o Web (`nx dev web`)
  juntos, via `concurrently`, com saída colorida por serviço (`[api]`/`[web]`).
  `Ctrl+C` encerra API e Web, mas o Postgres continua rodando (não precisa
  reiniciar toda hora) — para parar ele também, `pnpm db:down`.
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
