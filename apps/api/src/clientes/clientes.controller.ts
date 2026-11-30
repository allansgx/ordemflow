import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, UseGuards } from '@nestjs/common';
import { atualizarClienteSchema, clienteSchema, AtualizarClienteInput, ClienteInput } from '@ordemflow/shared';
import { ZodValidationPipe } from '../common/zod-validation/zod-validation.pipe';
import { ClientesService } from './clientes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('clientes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Post()
  @Roles('admin', 'tecnico')
  create(@Body(new ZodValidationPipe(clienteSchema)) dto: ClienteInput) {
    return this.clientesService.create(dto);
  }

  @Get()
  findAll() {
    return this.clientesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.clientesService.findOne(id);
  }

  @Patch(':id')
  @Roles('admin', 'tecnico')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(atualizarClienteSchema)) dto: AtualizarClienteInput,
  ) {
    return this.clientesService.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.clientesService.remove(id);
  }
}
