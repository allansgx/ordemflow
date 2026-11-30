import { z } from 'zod';

export const STATUS_ORDEM_SERVICO = [
  'ABERTA',
  'ORCADA',
  'APROVADA',
  'EM_EXECUCAO',
  'CONCLUIDA',
  'CANCELADA',
] as const;

export type StatusOrdemServico = (typeof STATUS_ORDEM_SERVICO)[number];

export const itemOrcamentoSchema = z.object({
  descricao: z.string().min(2, 'Descrição deve ter pelo menos 2 caracteres'),
  quantidade: z.coerce.number().positive('Quantidade deve ser maior que zero'),
  valorUnitario: z.coerce.number().nonnegative('Valor unitário não pode ser negativo'),
});

export const ordemServicoSchema = z.object({
  clienteId: z.uuid('Cliente inválido'),
  titulo: z.string().min(2, 'Título deve ter pelo menos 2 caracteres'),
  descricao: z.string().optional(),
});

export const atualizarOrdemServicoSchema = ordemServicoSchema
  .omit({ clienteId: true })
  .partial();

export type ItemOrcamentoInput = z.infer<typeof itemOrcamentoSchema>;
export type OrdemServicoInput = z.infer<typeof ordemServicoSchema>;
export type AtualizarOrdemServicoInput = z.infer<typeof atualizarOrdemServicoSchema>;

export interface ItemOrcamento extends ItemOrcamentoInput {
  id: string;
  ordemServicoId: string;
  createdAt: string;
}

export interface OrdemServico extends OrdemServicoInput {
  id: string;
  status: StatusOrdemServico;
  tecnicoSub: string | null;
  tecnicoNome: string | null;
  itens: ItemOrcamento[];
  createdAt: string;
  updatedAt: string;
}
