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

- API (NestJS) e Web (Next.js) usam `3000` por padrão — ainda não resolvido.
  Quando os dois precisarem rodar ao mesmo tempo, decidir e documentar aqui qual
  porta cada um usa (provável: API fica em `3000`, Web muda para `4200`).

## Banco de dados

- Suba com `pnpm db:up` (Postgres via Docker Compose, contêiner `ordemflow_postgres`,
  porta `5434`).
- **Nunca mexa no contêiner `aura_postgres`** — é de outro projeto do usuário,
  não relacionado ao OrdemFlow.

## Prisma

- O client é gerado em `apps/api/src/generated/prisma` (TypeScript puro, Prisma 7),
  não em `node_modules`. É gitignored — rode `pnpm db:generate` após clonar o repo
  ou mudar `prisma/schema.prisma`.
- Conectar ao banco exige um **driver adapter** explícito (`@prisma/adapter-pg`),
  não basta mais só a `DATABASE_URL`.
- Depois de mudar o schema: `pnpm db:migrate`.

## Commits

- Em **inglês**, seguindo **Conventional Commits** (`feat:`, `fix:`, `chore:`, etc.).
- Mensagem clara e direta: alguém deve ler e entender rápido, sem se cansar.
  Evite detalhar demais — um resumo do que mudou e, se não for óbvio, por quê.
