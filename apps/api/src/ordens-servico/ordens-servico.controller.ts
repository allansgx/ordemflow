import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  atualizarOrdemServicoSchema,
  itemOrcamentoSchema,
  ordemServicoSchema,
  AtualizarOrdemServicoInput,
  ItemOrcamentoInput,
  OrdemServicoInput,
} from '@ordemflow/shared';
import { ZodValidationPipe } from '../common/zod-validation/zod-validation.pipe';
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
  constructor(private readonly ordensServicoService: OrdensServicoService) {}

  @Post()
  @Roles('admin', 'tecnico')
  create(@Body(new ZodValidationPipe(ordemServicoSchema)) dto: OrdemServicoInput) {
    return this.ordensServicoService.create(dto);
  }

  @Get()
  findAll() {
    return this.ordensServicoService.findAll();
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
}
