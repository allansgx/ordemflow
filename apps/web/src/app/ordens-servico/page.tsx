'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ordemServicoSchema, type OrdemServicoInput } from '@ordemflow/shared';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/button';
import { FormField } from '../../components/form-field';
import { StatusBadge } from '../../components/status-badge';
import { listarClientes } from '../../lib/clientes-api';
import {
  baixarBlob,
  criarOrdemServico,
  exportarExcel,
  listarOrdensServico,
} from '../../lib/ordens-servico-api';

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

        <FormField label="Cliente" error={errors.clienteId?.message}>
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
        </FormField>

        <FormField label="Título" error={errors.titulo?.message}>
          <input
            {...register('titulo')}
            placeholder="Título"
            className="rounded border border-slate-300 px-3 py-2"
          />
        </FormField>

        <FormField label="Descrição">
          <textarea
            {...register('descricao')}
            placeholder="Descrição (opcional)"
            className="rounded border border-slate-300 px-3 py-2"
          />
        </FormField>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Salvando...' : 'Salvar'}
        </Button>

        {criarMutation.isError && (
          <span className="text-sm text-red-600">
            Não foi possível salvar. Confira os dados e tente de novo.
          </span>
        )}
      </form>

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="font-medium text-slate-700">Lista</h2>
          <Button
            variant="outline"
            onClick={() => exportarExcelMutation.mutate()}
            disabled={exportarExcelMutation.isPending}
          >
            {exportarExcelMutation.isPending ? 'Exportando...' : 'Exportar Excel'}
          </Button>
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
                  <StatusBadge status={ordem.status} />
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
