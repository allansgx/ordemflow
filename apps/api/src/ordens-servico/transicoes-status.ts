import type { StatusOrdemServico } from '@ordemflow/shared';

// Regra de negócio pura: de qual status pode ir pra qual. Separado do
// service pra poder testar sem precisar mockar o Prisma.
export const TRANSICOES: Record<StatusOrdemServico, StatusOrdemServico[]> = {
  ABERTA: ['ORCADA', 'CANCELADA'],
  ORCADA: ['APROVADA', 'CANCELADA'],
  APROVADA: ['EM_EXECUCAO', 'CANCELADA'],
  EM_EXECUCAO: ['CONCLUIDA', 'CANCELADA'],
  CONCLUIDA: [],
  CANCELADA: [],
};

export function podeTransicionar(
  atual: StatusOrdemServico,
  destino: StatusOrdemServico,
): boolean {
  return TRANSICOES[atual].includes(destino);
}
