'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clienteSchema, type ClienteInput } from '@ordemflow/shared';
import { useForm } from 'react-hook-form';
import { criarCliente, listarClientes } from '../../lib/clientes-api';

export default function ClientesPage() {
  const queryClient = useQueryClient();

  const { data: clientes, isLoading, isError } = useQuery({
    queryKey: ['clientes'],
    queryFn: listarClientes,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ClienteInput>({
    resolver: zodResolver(clienteSchema),
  });

  const criarMutation = useMutation({
    mutationFn: criarCliente,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clientes'] });
      reset();
    },
  });

  function onSubmit(data: ClienteInput) {
    criarMutation.mutate(data);
  }

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 p-8">
      <h1 className="text-2xl font-semibold text-slate-900">Clientes</h1>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4"
      >
        <h2 className="font-medium text-slate-700">Novo cliente</h2>

        <div className="flex flex-col gap-1">
          <input
            {...register('nome')}
            placeholder="Nome"
            className="rounded border border-slate-300 px-3 py-2"
          />
          {errors.nome && (
            <span className="text-sm text-red-600">{errors.nome.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <input
            {...register('email')}
            placeholder="E-mail"
            className="rounded border border-slate-300 px-3 py-2"
          />
          {errors.email && (
            <span className="text-sm text-red-600">{errors.email.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <input
            {...register('telefone')}
            placeholder="Telefone (opcional)"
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
        <h2 className="font-medium text-slate-700">Lista</h2>

        {isLoading && <p className="text-slate-500">Carregando...</p>}
        {isError && (
          <p className="text-red-600">Não foi possível carregar os clientes.</p>
        )}
        {clientes?.length === 0 && (
          <p className="text-slate-500">Nenhum cliente cadastrado ainda.</p>
        )}

        <ul className="flex flex-col gap-2">
          {clientes?.map((cliente) => (
            <li
              key={cliente.id}
              className="rounded border border-slate-200 p-3"
            >
              <p className="font-medium text-slate-900">{cliente.nome}</p>
              <p className="text-sm text-slate-600">{cliente.email}</p>
              {cliente.telefone && (
                <p className="text-sm text-slate-600">{cliente.telefone}</p>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
