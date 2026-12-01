import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { FILA_PDF_ORDEM_SERVICO } from './pdf.constants';
import { PdfProcessor } from './pdf.processor';
import { PdfService } from './pdf.service';

@Module({
  imports: [BullModule.registerQueue({ name: FILA_PDF_ORDEM_SERVICO })],
  providers: [PdfService, PdfProcessor],
  exports: [PdfService],
})
export class PdfModule {}
