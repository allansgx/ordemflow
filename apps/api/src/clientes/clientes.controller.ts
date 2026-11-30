import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode } from '@nestjs/common';
import { atualizarClienteSchema, clienteSchema, AtualizarClienteInput, ClienteInput } from '@ordemflow/shared';
import { ZodValidationPipe } from '../common/zod-validation/zod-validation.pipe';
import { ClientesService } from './clientes.service';

@Controller('clientes')
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Post()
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
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(atualizarClienteSchema)) dto: AtualizarClienteInput,
  ) {
    return this.clientesService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.clientesService.remove(id);
  }
}
