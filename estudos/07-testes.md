# Issue #7 — Testes com Vitest e Storybook

## O problema que isso resolve

`apps/api` e `apps/web` nunca tiveram testes de verdade. O Nx tinha gerado
uns `.spec.ts` de boilerplate (tipo `it('should be defined', ...)`), que
passam sempre e não travam nada se a regra de negócio quebrar — pior que não
ter teste, porque dão a falsa sensação de cobertura. Essa issue trocou isso
por testes que realmente travam se algo errado acontecer, e configurou o
Storybook pra ter um catálogo visual dos componentes do Web.

## Vitest, não Jest — e por quê isso importa

O `@nx/nest`/`@nx/next` geram Jest por padrão, mas a stack real da empresa
usa **Vitest**. A diferença prática pro dia a dia é pequena (API de teste é
quase idêntica: `describe`, `it`, `expect`), a diferença grande é por baixo
dos panos:

| | Jest | Vitest |
|---|---|---|
| Transforma TS/JSX | Babel (ou `ts-jest`) | esbuild (super rápido) |
| Roda em | processo Node separado | o mesmo motor do Vite (watch mode instantâneo) |
| Configuração | `jest.config.ts` | `vite.config.mts` com bloco `test: {...}` |

Rodar: `pnpm nx run shared:test`, `api:test`, `web:test` — cada um é um
target `nx:run-commands` escrito à mão chamando `vitest run`, não o plugin
`@nx/vite` pronto (consistente com o resto do projeto, que também evita
plugin automático do Nx onde dá pra entender o que está rolando).

## Três configs, três necessidades diferentes

### `libs/shared/vitest.config.mts` — o caso simples
```ts
export default defineConfig({
  test: { environment: 'node', include: ['src/**/*.spec.ts'] },
});
```
TypeScript puro (CPF, schemas Zod), sem decorator, sem navegador. Não
precisa de nenhum plugin — roda igual qualquer teste de função.

### `apps/api/vite.config.mts` — precisa do SWC
```ts
plugins: [swc.vite()],
```
Esse foi o perrengue técnico mais importante da issue. O NestJS resolve
injeção de dependência (DI) pelo **tipo declarado no construtor**:

```ts
constructor(
  private prisma: PrismaService,
  private notificacoes: NotificacoesService,
) {}
```

Pra isso funcionar sem configuração manual, o TypeScript precisa gravar
"esse parâmetro é do tipo `PrismaService`" em metadados que o Nest lê em
runtime (`emitDecoratorMetadata`). O esbuild (transformador padrão do
Vite/Vitest) **remove os decorators mas não gera essa metadata** — só o SWC
gera. Sem o plugin, os testes que fazem `new Servico(mockManual)` passam
tranquilos (não dependem de DI, você está passando a dependência na mão),
e esconderiam o problema até ele aparecer de verdade numa rota real.

Por isso existe [ordens-servico.service.di.spec.ts](../apps/api/src/ordens-servico/ordens-servico.service.di.spec.ts),
que não testa regra de negócio nenhuma — testa a própria infraestrutura:
```ts
const tipos = Reflect.getMetadata('design:paramtypes', OrdensServicoService);
expect(tipos?.map((t) => t.name)).toEqual(['PrismaService', 'NotificacoesService']);
```
Se alguém um dia tirar o plugin SWC do config achando que "não faz
diferença", esse teste é o único que avisa.

### `apps/web/vite.config.mts` — navegador simulado
```ts
plugins: [react()],
test: { environment: 'jsdom', setupFiles: ['./vitest-setup.ts'] },
```
`jsdom` simula um DOM de navegador dentro do Node (não existe navegador de
verdade rodando o teste). Junto com Testing Library, isso deixa renderizar
um componente React e interagir com ele (clicar, digitar) sem abrir
Chrome nenhum.

`vitest-setup.ts` tem uma pegadinha:
```ts
afterEach(() => cleanup());
```
Sem isso, o DOM renderizado por um teste **continua de pé** no próximo
teste do mesmo arquivo — o Testing Library limpa sozinho só se detectar um
test runner "global" (`globals: true` no config), que esse projeto não usa.
Sintoma sem o `cleanup()`: erro `Found multiple elements with role "button"`
— é literalmente o botão do teste anterior ainda lá.

## O que foi escolhido testar (e o que não foi)

Regra de negócio **pura**, sem mockar o Prisma service por service:

- **CPF e schemas Zod** (`libs/shared`) — validação que não depende de nada
  externo.
- **Transição de status da ordem de serviço** — a regra "`ABERTA` pode ir
  pra `ORCADA` ou `CANCELADA`, mas não pode pular pra `APROVADA`" morava
  dentro do `OrdensServicoService`, misturada com chamadas ao Prisma. Saiu
  pra uma função pura em
  [transicoes-status.ts](../apps/api/src/ordens-servico/transicoes-status.ts):
  ```ts
  export function podeTransicionar(atual, destino): boolean {
    return TRANSICOES[atual].includes(destino);
  }
  ```
  Isso é o padrão mais importante da issue: **regra de negócio que depende
  só dos seus próprios dados de entrada não devia estar enterrada dentro de
  uma classe que também fala com banco** — separada assim, testa em
  microssegundos, sem mock nenhum, e o service só chama a função (não
  duplica a regra).
- **`RolesGuard`** — testado passando um `Reflector` falso
  (`{ getAllAndOverride: vi.fn()... }`) e um `ExecutionContext` falso
  fabricado na mão (função `criarContexto`), sem precisar subir o Nest
  inteiro.
- **`ZodValidationPipe`** — mesma ideia, lógica pura de validar/rejeitar.

O que ficou de fora **por decisão consciente**: testar
`ClientesService`/`OrdensServicoService` chamando o Prisma de verdade
(mockado por completo) método a método. Isso exigiria recriar, no mock,
toda a lógica que o teste quer verificar — testaria mais o mock do que o
código. Decidido deixar pra depois, "se fizer falta" (ex.: um teste de
integração de verdade, contra um Postgres de teste).

## Storybook — catálogo visual dos componentes

Storybook não é um test runner: é uma página isolada que renderiza **um
componente por vez**, numa URL própria, sem precisar logar na aplicação,
clicar até achar a tela certa, nem ter dado nenhum no banco. Cada combinação
de props interessante vira uma "story":

```tsx
// button.stories.tsx
export const Primary: Story = { args: { variant: 'primary' } };
export const Danger: Story = { args: { variant: 'danger', children: 'Excluir ordem' } };
export const Desabilitado: Story = { args: { variant: 'primary', disabled: true } };
```

Rodar: `pnpm nx run web:storybook` (dev, porta `6006`, abre no navegador e
lista as stories num menu lateral) ou `web:build-storybook` (gera um site
estático — serve como teste de fumaça: se o build quebrar, alguma coisa no
componente ou no config está errada, sem precisar abrir navegador).

### Por que precisou extrair componentes primeiro

Antes da issue, o Tailwind de botão/badge/campo de formulário estava
repetido dentro de cada página (`clientes/page.tsx`,
`ordens-servico/page.tsx`, `ordens-servico/[id]/page.tsx`) — inclusive um
`STATUS_LABEL` (mapa de status pra texto em português) duplicado em dois
lugares. Sem componente isolado, não tem o que mostrar no Storybook — cada
"botão" era só um `<button className="...">` qualquer, não uma coisa com
identidade própria. Então primeiro saíram 3 componentes de
`apps/web/src/components/`:

- [`Button`](../apps/web/src/components/button.tsx) — variantes
  `primary`/`outline`/`danger` via um mapa de classes Tailwind.
- [`StatusBadge`](../apps/web/src/components/status-badge.tsx) — centraliza
  o `STATUS_LABEL` que estava duplicado.
- [`FormField`](../apps/web/src/components/form-field.tsx) — label + campo +
  erro, um wrapper comum.

Cada um ganhou teste (`.spec.tsx`, com Testing Library) **e** story
(`.stories.tsx`) — são coisas diferentes: o teste garante que o componente
se comporta certo (ex.: `Button` não chama `onClick` quando `disabled`); a
story só existe pra visualizar, sem asserção nenhuma.

### Perrengue de configuração do Storybook

Configurado na mão (`apps/web/.storybook/main.ts` e `preview.ts`), sem usar
o instalador interativo (`storybook init`) — ele espera um `package.json`
por app pra detectar framework e instalar dependência sozinho, e esse
workspace não tem isso (tudo é instalado na raiz via pnpm, regra do
`AGENTS.md`).

`@storybook/addon-essentials` foi tentado e removido: resolveu numa versão
bem mais antiga (`8.6.14`) que o `storybook` core (`11.0.0`) instalado,
quebrando o build. A partir da v8 do Storybook, os recursos que esse addon
dava (controls, actions, docs) já vêm embutidos no core — o addon separado
ficou órfão. Lição: ao adicionar um addon, checar se ele ainda é necessário
na versão major instalada, não só copiar de tutorial antigo.

## Suas anotações

(espaço pra você)
