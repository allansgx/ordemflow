import { z } from 'zod';
import { isValidCpf, normalizarCpf } from './cpf';

export const clienteSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.email('E-mail inválido'),
  telefone: z.string().optional(),
  cpf: z
    .string()
    .refine(isValidCpf, 'CPF inválido')
    .transform(normalizarCpf)
    .optional(),
});

export const atualizarClienteSchema = clienteSchema.partial();

export type ClienteInput = z.infer<typeof clienteSchema>;
export type AtualizarClienteInput = z.infer<typeof atualizarClienteSchema>;

// A entidade como ela volta da API (datas chegam como string ISO via JSON).
export interface Cliente extends ClienteInput {
  id: string;
  createdAt: string;
  updatedAt: string;
}
