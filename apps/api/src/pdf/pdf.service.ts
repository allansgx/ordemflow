import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { FILA_PDF_ORDEM_SERVICO } from './pdf.constants';

// process.cwd() é a raiz do monorepo (é de lá que o Nx roda a API), não
// apps/api/ — por isso o caminho completo até lá.
export const PASTA_PDFS = path.join(process.cwd(), 'apps', 'api', 'storage', 'pdfs');

@Injectable()
export class PdfService {
  constructor(@InjectQueue(FILA_PDF_ORDEM_SERVICO) private readonly fila: Queue) {}

  async solicitarPdf(ordemServicoId: string) {
    const job = await this.fila.add('gerar-pdf', { ordemServicoId });
    return { jobId: job.id };
  }

  caminhoArquivo(ordemServicoId: string) {
    return path.join(PASTA_PDFS, `${ordemServicoId}.pdf`);
  }

  pdfExiste(ordemServicoId: string) {
    return fs.existsSync(this.caminhoArquivo(ordemServicoId));
  }
}
