# Issue #4 — Fila com Redis + BullMQ

## Pendência / ideia pra depois

- Cache de servidor com Redis (diferente do cache do TanStack Query, que é só
  no navegador de cada usuário — não ajuda quando *outros* usuários pedem a
  mesma coisa). Um cache no lado da API, usando Redis, serviria pra evitar
  bater no Postgres de novo quando várias pessoas pedem a mesma coisa em
  pouco tempo. Decidimos **não implementar agora** — só deixar anotado como
  possível issue futura.

## Suas anotações

(espaço pra você)
