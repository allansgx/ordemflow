import type { StatusOrdemServico } from '@ordemflow/shared';

const STATUS_LABEL: Record<StatusOrdemServico, string> = {
  ABERTA: 'Aberta',
  ORCADA: 'Orçada',
  APROVADA: 'Aprovada',
  EM_EXECUCAO: 'Em execução',
  CONCLUIDA: 'Concluída',
  CANCELADA: 'Cancelada',
};

export function StatusBadge({ status }: { status: StatusOrdemServico }) {
  return (
    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}
