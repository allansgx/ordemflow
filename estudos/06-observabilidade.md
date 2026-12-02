# Issue #6 — Observabilidade: Pino + Loki

## O problema que isso resolve

Em produção não tem terminal aberto olhando a aplicação rodar. Quando algo
quebra, o log é a única pista de "o que aconteceu" depois do fato — sem
precisar reproduzir o bug ao vivo.

## Pino — biblioteca de log, só isso

Não é mais que uma lib JS que escreve log **rápido** e em **JSON
estruturado**, em vez de texto solto tipo `console.log`. A diferença:
```
GET /clientes 200 - 15ms                         ← texto solto, só humano lê
{"req":{"url":"/clientes"},"res":{"statusCode":200}}  ← JSON, máquina consulta
```
Com JSON dá pra perguntar depois "me mostra só onde `statusCode` foi 500" sem
vasculhar linha por linha. No projeto, trocou o logger padrão do Nest
(`nestjs-pino`), e o `pino-http` (que vem junto) já loga toda
requisição/resposta HTTP sozinho, sem eu escrever middleware nenhum.

## Loki — banco de log, não "mais um Postgres"

Tecnicamente guarda dado e consulta depois, mas é de uma categoria diferente
do Postgres:

| | Postgres | Loki |
|---|---|---|
| Guarda | Dado de negócio (Cliente, OrdemServico) | Linhas de log |
| Precisa estar sempre certo? | Sim | Não — perder um log raro não quebra nada |
| Como busca | SQL, `JOIN`, índice em qualquer coluna | Por rótulo (`app=...`) + tempo; texto dentro disso |
| Relação entre registros | Forte (FK) | Nenhuma, cada log é solto |

A sacada de desempenho do Loki: ele **não indexa o texto inteiro** pra busca
(caro). Indexa só rótulos pequenos (`app="ordemflow-api"`), e dentro de um
rótulo faz busca de texto. Rápido de achar "a gaveta certa", mais lento
dentro da gaveta — troca consciente, não serve pra todo tipo de busca.

## Grafana — a tela, não o armazenamento

Grafana não guarda nada sozinho, só se conecta a uma fonte (aqui, o Loki) e
visualiza. Configuramos o datasource via arquivo
(`grafana/provisioning/datasources/loki.yaml`) em vez de cadastrar na mão —
abre já funcionando.

Jeito de usar: menu lateral → **Explore** (ícone de bússola) → escolhe Loki →
consulta:
```
{app="ordemflow-api"}
```
Filtrar por texto dentro disso: `{app="ordemflow-api"} |= "clientes"`.

### Gráfico rápido sem ferramenta nova

Dá pra transformar log em gráfico com LogQL, sem precisar de Prometheus:
```
count_over_time({app="ordemflow-api"}[1m])
```
Isso conta quantos logs (ex.: requests) aconteceram por minuto — já dá um
gráfico de linha no Explore, trocando pro modo "Graph". Pra métricas de
verdade (latência p95, taxa de erro, com precisão e mais leveza), o caminho
profissional é Prometheus + uma lib tipo `prom-client` no NestJS — isso é
outra peça no stack, não só configuração do que já existe. Fica como ideia
pra issue futura, não implementado agora.

## Perrengue de segurança real encontrado

Sem configurar `redact`, o `pino-http` logava o header `Authorization`
**inteiro** — o JWT em texto puro — em cada request, indo parar guardado no
Loki. Corrigido com:
```ts
redact: {
  paths: ['req.headers.authorization', 'req.headers.cookie'],
  censor: '[Redacted]',
}
```
Lição: logging automático (`pino-http`, e qualquer coisa parecida) loga
**tudo** por padrão, inclusive o que não devia. Checar isso é parte de
configurar a ferramenta, não um detalhe opcional.

## Suas anotações

(espaço pra você)
