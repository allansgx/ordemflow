'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ordemServicoSchema, type OrdemServicoInput } from '@ordemflow/shared';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { listarClientes } from '../../lib/clientes-api';
import {
  baixarBlob,
  criarOrdemServico,
  exportarExcel,
  listarOrdensServico,
} from '../../lib/ordens-servico-api';

const STATUS_LABEL: Record<string, string> = {
  ABERTA: 'Aberta',
  ORCADA: 'Orçada',
  APROVADA: 'Aprovada',
  EM_EXECUCAO: 'Em execução',
  CONCLUIDA: 'Concluída',
  CANCELADA: 'Cancelada',
};

export default function OrdensServicoPage() {
  const queryClient = useQueryClient();

  const { data: ordens, isLoading, isError } = useQuery({
    queryKey: ['ordens-servico'],
    queryFn: listarOrdensServico,
  });

  const { data: clientes } = useQuery({
    queryKey: ['clientes'],
    queryFn: listarClientes,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<OrdemServicoInput>({
    resolver: zodResolver(ordemServicoSchema),
  });

  const criarMutation = useMutation({
    mutationFn: criarOrdemServico,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ordens-servico'] });
      reset();
    },
  });

  function onSubmit(data: OrdemServicoInput) {
    criarMutation.mutate(data);
  }

  const exportarExcelMutation = useMutation({
    mutationFn: exportarExcel,
    onSuccess: (blob) => baixarBlob(blob, 'ordens-servico.xlsx'),
  });

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 p-8">
      <h1 className="text-2xl font-semibold text-slate-900">Ordens de serviço</h1>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4"
      >
        <h2 className="font-medium text-slate-700">Nova ordem de serviço</h2>

        <div className="flex flex-col gap-1">
          <select
            {...register('clienteId')}
            defaultValue=""
            className="rounded border border-slate-300 px-3 py-2"
          >
            <option value="" disabled>
              Selecione o cliente
            </option>
            {clientes?.map((cliente) => (
              <option key={cliente.id} value={cliente.id}>
                {cliente.nome}
              </option>
            ))}
          </select>
          {errors.clienteId && (
            <span className="text-sm text-red-600">{errors.clienteId.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <input
            {...register('titulo')}
            placeholder="Título"
            className="rounded border border-slate-300 px-3 py-2"
          />
          {errors.titulo && (
            <span className="text-sm text-red-600">{errors.titulo.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <textarea
            {...register('descricao')}
            placeholder="Descrição (opcional)"
            className="rounded border border-slate-300 px-3 py-2"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50"
        >
          {isSubmitting ? 'Salvando...' : 'Salvar'}
        </button>

        {criarMutation.isError && (
          <span className="text-sm text-red-600">
            Não foi possível salvar. Confira os dados e tente de novo.
          </span>
        )}
      </form>

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="font-medium text-slate-700">Lista</h2>
          <button
            onClick={() => exportarExcelMutation.mutate()}
            disabled={exportarExcelMutation.isPending}
            className="rounded border border-slate-300 px-3 py-1 text-sm text-slate-700 disabled:opacity-50"
          >
            {exportarExcelMutation.isPending ? 'Exportando...' : 'Exportar Excel'}
          </button>
        </div>

        {isLoading && <p className="text-slate-500">Carregando...</p>}
        {isError && (
          <p className="text-red-600">Não foi possível carregar as ordens de serviço.</p>
        )}
        {ordens?.length === 0 && (
          <p className="text-slate-500">Nenhuma ordem de serviço cadastrada ainda.</p>
        )}

        <ul className="flex flex-col gap-2">
          {ordens?.map((ordem) => (
            <li key={ordem.id}>
              <Link
                href={`/ordens-servico/${ordem.id}`}
                className="block rounded border border-slate-200 p-3 hover:bg-slate-50"
              >
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-900">{ordem.titulo}</p>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                    {STATUS_LABEL[ordem.status] ?? ordem.status}
                  </span>
                </div>
                {ordem.tecnicoNome && (
                  <p className="text-sm text-slate-600">Técnico: {ordem.tecnicoNome}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
