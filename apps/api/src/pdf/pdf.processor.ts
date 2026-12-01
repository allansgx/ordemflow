import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, NotFoundException } from '@nestjs/common';
import { generate } from '@pdfme/generator';
import { BLANK_A4_PDF, type Template } from '@pdfme/common';
import { text } from '@pdfme/schemas';
import { Job } from 'bullmq';
import * as fs from 'node:fs';
import { PrismaService } from '../prisma/prisma.service';
import { FILA_PDF_ORDEM_SERVICO } from './pdf.constants';
import { PASTA_PDFS, PdfService } from './pdf.service';

interface GerarPdfJob {
  ordemServicoId: string;
}

const MARGEM_X = 15;
const LARGURA_PAGINA = 210;
const COLUNAS = {
  descricao: { x: MARGEM_X, largura: 95 },
  quantidade: { x: 110, largura: 20 },
  valorUnitario: { x: 135, largura: 30 },
  subtotal: { x: LARGURA_PAGINA - MARGEM_X - 25, largura: 25 },
};
const ALTURA_LINHA = 7;
const Y_INICIO_ITENS = 75;

function campoTexto(x: number, y: number, largura: number, texto: string, destaque = false) {
  return {
    type: 'text' as const,
    position: { x, y },
    width: largura,
    height: ALTURA_LINHA,
    fontSize: destaque ? 12 : 10,
    content: texto,
  };
}

function formatarMoeda(valor: number) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

@Processor(FILA_PDF_ORDEM_SERVICO)
export class PdfProcessor extends WorkerHost {
  private readonly logger = new Logger(PdfProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly pdfService: PdfService,
  ) {
    super();
  }

  async process(job: Job<GerarPdfJob>) {
    const ordem = await this.prisma.ordemServico.findUnique({
      where: { id: job.data.ordemServicoId },
      include: { itens: true, cliente: true },
    });
    if (!ordem) {
      throw new NotFoundException(`Ordem de serviço ${job.data.ordemServicoId} não encontrada`);
    }

    const schema: Record<string, ReturnType<typeof campoTexto>> = {
      titulo: campoTexto(MARGEM_X, 15, 180, `Ordem de serviço — ${ordem.titulo}`, true),
      cliente: campoTexto(MARGEM_X, 25, 180, `Cliente: ${ordem.cliente.nome}`),
      status: campoTexto(MARGEM_X, 32, 90, `Status: ${ordem.status}`),
      tecnico: campoTexto(
        MARGEM_X + 95,
        32,
        90,
        `Técnico: ${ordem.tecnicoNome ?? '—'}`,
      ),
      descricao: campoTexto(MARGEM_X, 42, 180, ordem.descricao ?? ''),
      cabecalhoDescricao: campoTexto(
        COLUNAS.descricao.x,
        Y_INICIO_ITENS,
        COLUNAS.descricao.largura,
        'Item',
        true,
      ),
      cabecalhoQuantidade: campoTexto(
        COLUNAS.quantidade.x,
        Y_INICIO_ITENS,
        COLUNAS.quantidade.largura,
        'Qtd.',
        true,
      ),
      cabecalhoValorUnitario: campoTexto(
        COLUNAS.valorUnitario.x,
        Y_INICIO_ITENS,
        COLUNAS.valorUnitario.largura,
        'Valor unit.',
        true,
      ),
      cabecalhoSubtotal: campoTexto(
        COLUNAS.subtotal.x,
        Y_INICIO_ITENS,
        COLUNAS.subtotal.largura,
        'Subtotal',
        true,
      ),
    };

    let total = 0;
    ordem.itens.forEach((item, indice) => {
      const quantidade = item.quantidade.toNumber();
      const valorUnitario = item.valorUnitario.toNumber();
      const subtotal = quantidade * valorUnitario;
      total += subtotal;

      const y = Y_INICIO_ITENS + ALTURA_LINHA * (indice + 1);
      schema[`item${indice}Descricao`] = campoTexto(
        COLUNAS.descricao.x,
        y,
        COLUNAS.descricao.largura,
        item.descricao,
      );
      schema[`item${indice}Quantidade`] = campoTexto(
        COLUNAS.quantidade.x,
        y,
        COLUNAS.quantidade.largura,
        String(quantidade),
      );
      schema[`item${indice}ValorUnitario`] = campoTexto(
        COLUNAS.valorUnitario.x,
        y,
        COLUNAS.valorUnitario.largura,
        formatarMoeda(valorUnitario),
      );
      schema[`item${indice}Subtotal`] = campoTexto(
        COLUNAS.subtotal.x,
        y,
        COLUNAS.subtotal.largura,
        formatarMoeda(subtotal),
      );
    });

    const yTotal = Y_INICIO_ITENS + ALTURA_LINHA * (ordem.itens.length + 2);
    schema.total = campoTexto(
      COLUNAS.subtotal.x - 40,
      yTotal,
      65,
      `Total: ${formatarMoeda(total)}`,
      true,
    );

    const pagina = Object.entries(schema).map(([name, campo]) => ({ name, ...campo }));

    const template: Template = {
      basePdf: BLANK_A4_PDF,
      schemas: [pagina],
    };

    const inputs = [
      Object.fromEntries(Object.keys(schema).map((chave) => [chave, schema[chave].content])),
    ];

    const pdf = await generate({ template, inputs, plugins: { text } });

    fs.mkdirSync(PASTA_PDFS, { recursive: true });
    fs.writeFileSync(this.pdfService.caminhoArquivo(ordem.id), pdf);

    this.logger.log(`PDF da ordem de serviço ${ordem.id} gerado.`);
  }
}
