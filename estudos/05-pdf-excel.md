# Issue #5 — Geração de PDF (pdfme) e Excel (ExcelJS)

## Por que PDF via fila, e Excel não

Gerar o PDF dentro da própria requisição HTTP deixaria o usuário esperando o
tempo de montagem do documento. Como já tínhamos a fila (Issue #4), reaproveitei
o padrão: `POST .../pdf` só enfileira e responde na hora; um worker separado
gera o arquivo depois. O Excel ficou síncrono (gera e já devolve) porque listar
os dados e montar a planilha é rápido o suficiente — fila só vale a pena quando
o trabalho é lento ou pode falhar e precisar repetir.

**Regra prática pra aplicar depois**: a pergunta não é "isso é um arquivo?",
é "isso demora o suficiente (ou falha o suficiente) pra eu não querer travar
a resposta HTTP nisso?".

## pdfme x Puppeteer (por que escolhi pdfme)

- **Puppeteer**: abre um Chromium headless de verdade, renderiza HTML/CSS e
  exporta como PDF. Pesado (processo + memória por job), mas dá controle
  total de layout via CSS — vale a pena se já existe um template visual
  bonito em HTML que eu só quero "imprimir".
- **pdfme**: biblioteca JS pura, você desenha o documento como uma lista de
  campos com posição/tamanho em milímetros (`{ type: 'text', position: {x,y},
  width, height, content }`). Não abre navegador nenhum — muito mais leve,
  ideal pra rodar dentro de um worker de fila sem o peso extra.

Pra um documento simples (texto + tabela), `pdfme` compensa. Se um dia o PDF
precisar de um layout bem elaborado (logo, cores de marca, múltiplas colunas
complexas), Puppeteer volta a fazer sentido.

## Como o pdfme funciona, no fundo

Três peças:
1. **`template`** — `{ basePdf, schemas }`. `basePdf` é o "papel de fundo"
   (usei `BLANK_A4_PDF`, uma folha A4 em branco). `schemas` é um **array de
   páginas**, e cada página é um **array de campos** (não um objeto!) — cada
   campo tem `name`, `type`, `position`, `width`, `height` e o resto depende
   do tipo (`text`, `table`, `image`, etc.).
2. **`inputs`** — array de objetos `{ nomeDoCampo: valor }`, um objeto por
   página/documento a gerar. É aqui que os dados de verdade entram.
3. **`plugins`** — quais tipos de campo (`text`, `table`...) o gerador sabe
   processar; importa só o que for usado.

Como nosso número de itens do orçamento varia, montei os campos
**dinamicamente em JavaScript** (um grupo de 4 campos de texto por item,
calculando a posição Y de cada linha), em vez de usar o plugin de tabela
pronto do pdfme — mais simples de entender num primeiro contato.

## Dois perrengues reais (guardar pra não cair de novo)

- **Fonte em negrito não existe por padrão.** A fonte default do pdfme só
  registra `"Roboto"`. Tentar um `fontName: "qualquer-coisa-Bold"` sem
  registrar essa fonte quebra a geração. Resolvido simplificando: destaque
  visual só com `fontSize` maior, sem negrito.
- **`process.cwd()` não é a pasta do app, é a raiz do monorepo.** Eu salvei
  os PDFs em `path.join(process.cwd(), 'apps/api/storage/pdfs')` assumindo
  que `cwd` seria `apps/api/`, mas o Nx roda a API a partir da raiz do
  workspace — o primeiro teste gerou os arquivos em `/storage/pdfs` na raiz
  do projeto, fora do lugar esperado. **Lição geral**: num monorepo Nx, nunca
  assumir que `process.cwd()` é a pasta do app atual — ou usar caminho
  absoluto construído a partir da raiz (como fiz), ou resolver
  relativo ao próprio arquivo (`__dirname`), nunca relativo ao cwd sem
  conferir.

## Padrão de "job assíncrono visto do frontend"

Como a tela não sabe quando o worker termina, o botão "Baixar PDF" faz
*polling*: dispara o `POST`, e a cada 1 segundo tenta o `GET` (que responde
`404` enquanto o worker não terminou, `200` com o arquivo quando terminar),
até um limite de tentativas. É o mesmo problema que apareceria em qualquer
sistema com fila: quem pediu o trabalho precisa de um jeito de saber quando
ele terminou — aqui resolvido do jeito mais simples possível (polling), mas
em sistemas maiores isso costuma virar webhook, Server-Sent Events ou
WebSocket pra não ficar perguntando toda hora.
