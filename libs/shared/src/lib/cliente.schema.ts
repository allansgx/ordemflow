import { z } from 'zod';

export const clienteSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.email('E-mail inválido'),
  telefone: z.string().optional(),
});

export const atualizarClienteSchema = clienteSchema.partial();

export type ClienteInput = z.infer<typeof clienteSchema>;
export type AtualizarClienteInput = z.infer<typeof atualizarClienteSchema>;
