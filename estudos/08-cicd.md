# Issue #8 — CI/CD: GitHub Actions + deploy no Azure

(Essa issue tem duas partes bem separadas: CI, que fizemos agora — grátis,
sem risco; e deploy no Azure, que fica pra depois — custo real, decisão à
parte.)

## O problema que isso resolve

Até aqui, "os testes passam" só significava "passam na minha máquina,
agora, se eu lembrar de rodar". Nada impedia um PR com teste quebrado (ou
que nem builda) de ser revisado e mergeado — o erro só apareceria depois,
de surpresa. CI (**Continuous Integration**) é só isso: um robô que roda
lint/test/build automaticamente a cada PR, *antes* de alguém gastar tempo
revisando, e também a cada push na `main`, pra garantir que ela nunca fica
quebrada.

## GitHub Actions — a peça por peça

Um arquivo YAML em `.github/workflows/` descreve um **workflow**. O nosso
(`ci.yml`) tem essa estrutura:

```yaml
on:
  pull_request:
  push:
    branches: [main]
```
Isso é o **trigger**: "roda isso quando...". `pull_request` dispara em
toda abertura/atualização de PR; `push: branches: [main]` dispara quando
algo vai direto (ou é mergeado) pra `main`.

```yaml
jobs:
  test-and-build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      ...
```
Um **job** roda numa máquina virtual nova e limpa do GitHub (o **runner**)
— não é a sua máquina, é uma efêmera, descartada no final da run. Dentro,
os **steps** executam em sequência: `uses: actions/checkout@v4` baixa o
código do PR pro runner (sem isso, o runner começa vazio); daí em diante,
`run: <comando>` executa um shell de verdade, igual você rodaria local.

Os steps de verdade são quase uma tradução direta do que já fazemos na
nossa máquina:
```yaml
- run: pnpm install --frozen-lockfile
- run: pnpm db:generate
- run: pnpm nx run-many -t test --projects=shared,api,web
- run: pnpm nx run-many -t build
- run: pnpm nx run web:build-storybook
```
`--frozen-lockfile` é importante aprender: instala exatamente o que está
no `pnpm-lock.yaml`, e **falha** se o lockfile estiver desatualizado em
relação ao `package.json` — no CI você quer isso, nunca quer que ele
"resolva" uma versão nova sozinho e teste algo que você nunca viu local.

## O perrengue real: `api-e2e` não tem onde rodar

A primeira execução do CI **falhou**. O motivo foi um bom exemplo de algo
que só aparece quando sai da sua máquina: `pnpm nx run-many -t test` (sem
restrição) roda o target `test` em **todo** projeto que o tiver — e isso
inclui o `api-e2e`, que é Jest de verdade, testando a API real, com
chamadas HTTP de ponta a ponta contra um Postgres e um Keycloak reais
(configurado num `global-setup.ts` que sobe/confere essa infra antes dos
testes).

Na minha máquina esse teste passou direto, porque a infra (Docker Compose)
já estava rodando de uma sessão de dev anterior. No runner do GitHub não
existe absolutamente nada disso — é uma VM vazia, sem Postgres, sem
Keycloak, sem nada — e o `global-setup.ts` quebrou tentando conectar.

A correção foi restringir o step: `--projects=shared,api,web`, excluindo
o `api-e2e` de propósito (ele já estava fora do escopo da Issue #7, que
decidiu testar regra de negócio pura, sem infra — ver
`estudos/07-testes.md`).

**A lição que vale levar**: "passou na minha máquina" não prova nada sobre
o que o teste realmente precisa pra passar — só prova que, *nessa máquina,
agora, com essa infra de pé*, ele passa. CI expõe isso sem dó, porque
começa de um estado limpo, sem nenhum pressuposto escondido. Se algum dia
quisermos rodar o `api-e2e` no CI de verdade, a solução certa não é "dar
jeito" — é subir a infra necessária dentro do próprio workflow (o GitHub
Actions tem um recurso pra isso, `services:`, que sobe containers tipo
Postgres/Redis só durante o job), não fingir que ela já existe.

## `concurrency` — detalhe pequeno, economia real

```yaml
concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```
Se você empurra um commit novo no mesmo PR enquanto a run anterior ainda
está rodando, essa run antiga é cancelada — sem isso, as duas rodariam até
o fim, gastando o dobro de minutos de runner pra testar um código que já
foi substituído.

## O que ficou de fora, e por quê

- **Lint**: a issue original pede "lint/test/build", mas esse projeto
  nunca configurou ESLint (`nx.json` tem `"linter": "none"` nos
  generators) — não existe regra pra rodar. Em vez de fingir que tem lint
  ou inventar uma config só pro CI, deixei de fora e documentei o motivo
  direto no `ci.yml` (comentário) e no `AGENTS.md`. Se o ESLint entrar no
  projeto um dia, é só mais um step.
- **Deploy no Azure**: metade da issue, de propósito deixada pra uma
  decisão separada — diferente do CI (grátis, só código), criar recursos
  no Azure cobra de verdade (Postgres, Redis, App Service, etc.), e a
  própria issue avisa pra conferir custo antes. Mapeamos as opções
  (App Service vs. Container Apps pra API/Web, Blob Storage pros PDFs,
  etc.) mas nada foi provisionado ainda.

## Fluxo de PR que usamos pra testar isso

Criei uma branch (`ci/github-actions`), abri um PR pra `main`
(`gh.exe pr create`), vi o workflow disparar automaticamente
(`gh.exe pr checks <n>`), corrigi o problema do `api-e2e`, empurrei de
novo na mesma branch — o GitHub re-roda o workflow sozinho a cada push no
PR — e só então dei squash-merge (`gh.exe pr merge --squash --delete-branch`).
**Squash merge** junta todos os commits da branch num só, direto na
`main` — por isso o histórico da `main` não tem os commits "fix: ..." que
existiram só durante a investigação, só o resultado final.

## Suas anotações

(espaço pra você)
