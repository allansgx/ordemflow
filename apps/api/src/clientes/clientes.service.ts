import { Injectable, NotFoundException } from '@nestjs/common';
import type { AtualizarClienteInput, ClienteInput } from '@ordemflow/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ClientesService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: ClienteInput) {
    return this.prisma.cliente.create({ data });
  }

  findAll() {
    return this.prisma.cliente.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const cliente = await this.prisma.cliente.findUnique({ where: { id } });
    if (!cliente) {
      throw new NotFoundException(`Cliente ${id} não encontrado`);
    }
    return cliente;
  }

  async update(id: string, data: AtualizarClienteInput) {
    await this.findOne(id);
    return this.prisma.cliente.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.cliente.delete({ where: { id } });
  }
}
