import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import * as fs from 'node:fs';
import {
  atualizarOrdemServicoSchema,
  itemOrcamentoSchema,
  ordemServicoSchema,
  AtualizarOrdemServicoInput,
  ItemOrcamentoInput,
  OrdemServicoInput,
} from '@ordemflow/shared';
import { ZodValidationPipe } from '../common/zod-validation/zod-validation.pipe';
import { PdfService } from '../pdf/pdf.service';
import { OrdensServicoService } from './ordens-servico.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

interface RequestComUsuario {
  user: { userId: string; username: string; roles: string[] };
}

@Controller('ordens-servico')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdensServicoController {
  constructor(
    private readonly ordensServicoService: OrdensServicoService,
    private readonly pdfService: PdfService,
  ) {}

  @Post()
  @Roles('admin', 'tecnico')
  create(@Body(new ZodValidationPipe(ordemServicoSchema)) dto: OrdemServicoInput) {
    return this.ordensServicoService.create(dto);
  }

  @Get()
  findAll() {
    return this.ordensServicoService.findAll();
  }

  @Get('relatorios/excel')
  async relatorioExcel() {
    const buffer = await this.ordensServicoService.relatorioExcel();
    return new StreamableFile(Buffer.from(buffer), {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: 'attachment; filename="ordens-servico.xlsx"',
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ordensServicoService.findOne(id);
  }

  @Patch(':id')
  @Roles('admin', 'tecnico')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(atualizarOrdemServicoSchema)) dto: AtualizarOrdemServicoInput,
  ) {
    return this.ordensServicoService.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.ordensServicoService.remove(id);
  }

  @Post(':id/itens')
  @Roles('admin', 'tecnico')
  adicionarItem(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(itemOrcamentoSchema)) dto: ItemOrcamentoInput,
  ) {
    return this.ordensServicoService.adicionarItem(id, dto);
  }

  @Delete(':id/itens/:itemId')
  @Roles('admin', 'tecnico')
  @HttpCode(204)
  removerItem(@Param('id') id: string, @Param('itemId') itemId: string) {
    return this.ordensServicoService.removerItem(id, itemId);
  }

  @Post(':id/orcar')
  @Roles('admin', 'tecnico')
  orcar(@Param('id') id: string, @Req() request: RequestComUsuario) {
    return this.ordensServicoService.orcar(id, {
      sub: request.user.userId,
      nome: request.user.username,
    });
  }

  @Post(':id/aprovar')
  @Roles('admin', 'cliente')
  aprovar(@Param('id') id: string) {
    return this.ordensServicoService.aprovar(id);
  }

  @Post(':id/iniciar')
  @Roles('admin', 'tecnico')
  iniciar(@Param('id') id: string) {
    return this.ordensServicoService.iniciar(id);
  }

  @Post(':id/concluir')
  @Roles('admin', 'tecnico')
  concluir(@Param('id') id: string) {
    return this.ordensServicoService.concluir(id);
  }

  @Post(':id/cancelar')
  @Roles('admin', 'tecnico')
  cancelar(@Param('id') id: string) {
    return this.ordensServicoService.cancelar(id);
  }

  @Post(':id/pdf')
  async gerarPdf(@Param('id') id: string) {
    await this.ordensServicoService.findOne(id);
    return this.pdfService.solicitarPdf(id);
  }

  @Get(':id/pdf')
  async baixarPdf(@Param('id') id: string) {
    if (!this.pdfService.pdfExiste(id)) {
      throw new NotFoundException('PDF ainda não foi gerado pra essa ordem de serviço');
    }
    return new StreamableFile(fs.createReadStream(this.pdfService.caminhoArquivo(id)), {
      type: 'application/pdf',
      disposition: `attachment; filename="ordem-${id}.pdf"`,
    });
  }
}
