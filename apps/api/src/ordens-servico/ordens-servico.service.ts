import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  AtualizarOrdemServicoInput,
  ItemOrcamentoInput,
  OrdemServicoInput,
  StatusOrdemServico,
} from '@ordemflow/shared';
import ExcelJS from 'exceljs';
import { PrismaService } from '../prisma/prisma.service';
import { NotificacoesService } from '../notificacoes/notificacoes.service';

const TRANSICOES: Record<StatusOrdemServico, StatusOrdemServico[]> = {
  ABERTA: ['ORCADA', 'CANCELADA'],
  ORCADA: ['APROVADA', 'CANCELADA'],
  APROVADA: ['EM_EXECUCAO', 'CANCELADA'],
  EM_EXECUCAO: ['CONCLUIDA', 'CANCELADA'],
  CONCLUIDA: [],
  CANCELADA: [],
};

@Injectable()
export class OrdensServicoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificacoes: NotificacoesService,
  ) {}

  create(data: OrdemServicoInput) {
    return this.prisma.ordemServico.create({ data, include: { itens: true } });
  }

  findAll() {
    return this.prisma.ordemServico.findMany({
      include: { itens: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const ordem = await this.prisma.ordemServico.findUnique({
      where: { id },
      include: { itens: true },
    });
    if (!ordem) {
      throw new NotFoundException(`Ordem de serviço ${id} não encontrada`);
    }
    return ordem;
  }

  async update(id: string, data: AtualizarOrdemServicoInput) {
    await this.findOne(id);
    return this.prisma.ordemServico.update({
      where: { id },
      data,
      include: { itens: true },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.ordemServico.delete({ where: { id } });
  }

  async adicionarItem(ordemId: string, data: ItemOrcamentoInput) {
    await this.findOne(ordemId);
    return this.prisma.itemOrcamento.create({
      data: { ...data, ordemServicoId: ordemId },
    });
  }

  async removerItem(ordemId: string, itemId: string) {
    await this.findOne(ordemId);
    const item = await this.prisma.itemOrcamento.findUnique({ where: { id: itemId } });
    if (!item || item.ordemServicoId !== ordemId) {
      throw new NotFoundException(`Item ${itemId} não encontrado nessa ordem de serviço`);
    }
    await this.prisma.itemOrcamento.delete({ where: { id: itemId } });
  }

  private async transicionar(
    id: string,
    destino: StatusOrdemServico,
    extra?: Record<string, unknown>,
  ) {
    const ordem = await this.findOne(id);
    const permitidos = TRANSICOES[ordem.status as StatusOrdemServico];
    if (!permitidos.includes(destino)) {
      throw new BadRequestException(
        `Não é possível mudar o status de ${ordem.status} para ${destino}`,
      );
    }
    return this.prisma.ordemServico.update({
      where: { id },
      data: { status: destino, ...extra },
      include: { itens: true },
    });
  }

  orcar(id: string, tecnico: { sub: string; nome: string }) {
    return this.transicionar(id, 'ORCADA', {
      tecnicoSub: tecnico.sub,
      tecnicoNome: tecnico.nome,
    });
  }

  aprovar(id: string) {
    return this.transicionar(id, 'APROVADA');
  }

  iniciar(id: string) {
    return this.transicionar(id, 'EM_EXECUCAO');
  }

  async concluir(id: string) {
    const ordem = await this.transicionar(id, 'CONCLUIDA');
    await this.notificacoes.notificarConclusao({
      ordemServicoId: ordem.id,
      titulo: ordem.titulo,
      clienteId: ordem.clienteId,
    });
    return ordem;
  }

  cancelar(id: string) {
    return this.transicionar(id, 'CANCELADA');
  }

  async relatorioExcel() {
    const ordens = await this.prisma.ordemServico.findMany({
      include: { itens: true, cliente: true },
      orderBy: { createdAt: 'desc' },
    });

    const workbook = new ExcelJS.Workbook();
    const planilha = workbook.addWorksheet('Ordens de serviço');
    planilha.columns = [
      { header: 'Título', key: 'titulo', width: 30 },
      { header: 'Cliente', key: 'cliente', width: 25 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Técnico', key: 'tecnico', width: 20 },
      { header: 'Total', key: 'total', width: 15, style: { numFmt: '"R$" #,##0.00' } },
      { header: 'Criada em', key: 'criadaEm', width: 20 },
    ];
    planilha.getRow(1).font = { bold: true };

    for (const ordem of ordens) {
      const total = ordem.itens.reduce(
        (soma, item) => soma + item.quantidade.toNumber() * item.valorUnitario.toNumber(),
        0,
      );
      planilha.addRow({
        titulo: ordem.titulo,
        cliente: ordem.cliente.nome,
        status: ordem.status,
        tecnico: ordem.tecnicoNome ?? '—',
        total,
        criadaEm: ordem.createdAt.toLocaleDateString('pt-BR'),
      });
    }

    return workbook.xlsx.writeBuffer();
  }
}
