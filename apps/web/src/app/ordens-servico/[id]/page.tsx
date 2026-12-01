'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  itemOrcamentoSchema,
  type ItemOrcamentoInput,
  type StatusOrdemServico,
} from '@ordemflow/shared';
import type { z } from 'zod';
import { useSession } from 'next-auth/react';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import {
  adicionarItem,
  baixarBlob,
  buscarOrdemServico,
  buscarPdf,
  executarAcaoStatus,
  removerItem,
  removerOrdemServico,
  solicitarPdf,
  type AcaoStatus,
} from '../../../lib/ordens-servico-api';

function esperar(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const STATUS_LABEL: Record<StatusOrdemServico, string> = {
  ABERTA: 'Aberta',
  ORCADA: 'Orçada',
  APROVADA: 'Aprovada',
  EM_EXECUCAO: 'Em execução',
  CONCLUIDA: 'Concluída',
  CANCELADA: 'Cancelada',
};

const ACOES: {
  acao: AcaoStatus;
  label: string;
  de: StatusOrdemServico[];
  roles: string[];
}[] = [
  { acao: 'orcar', label: 'Orçar', de: ['ABERTA'], roles: ['admin', 'tecnico'] },
  { acao: 'aprovar', label: 'Aprovar', de: ['ORCADA'], roles: ['admin', 'cliente'] },
  {
    acao: 'iniciar',
    label: 'Iniciar execução',
    de: ['APROVADA'],
    roles: ['admin', 'tecnico'],
  },
  {
    acao: 'concluir',
    label: 'Concluir',
    de: ['EM_EXECUCAO'],
    roles: ['admin', 'tecnico'],
  },
  {
    acao: 'cancelar',
    label: 'Cancelar',
    de: ['ABERTA', 'ORCADA', 'APROVADA', 'EM_EXECUCAO'],
    roles: ['admin', 'tecnico'],
  },
];

export default function OrdemServicoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const roles = session?.roles ?? [];

  const {
    data: ordem,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['ordens-servico', id],
    queryFn: () => buscarOrdemServico(id),
  });

  const invalidar = () =>
    queryClient.invalidateQueries({ queryKey: ['ordens-servico', id] });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof itemOrcamentoSchema>, unknown, ItemOrcamentoInput>({
    resolver: zodResolver(itemOrcamentoSchema),
  });

  const adicionarItemMutation = useMutation({
    mutationFn: (data: ItemOrcamentoInput) => adicionarItem(id, data),
    onSuccess: () => {
      invalidar();
      reset();
    },
  });

  const removerItemMutation = useMutation({
    mutationFn: (itemId: string) => removerItem(id, itemId),
    onSuccess: invalidar,
  });

  const acaoMutation = useMutation({
    mutationFn: (acao: AcaoStatus) => executarAcaoStatus(id, acao),
    onSuccess: invalidar,
  });

  const removerOrdemMutation = useMutation({
    mutationFn: () => removerOrdemServico(id),
    onSuccess: () => router.push('/ordens-servico'),
  });

  const baixarPdfMutation = useMutation({
    mutationFn: async () => {
      await solicitarPdf(id);
      // O PDF é gerado por um worker da fila, não na hora — fica tentando
      // buscar por até ~15s (o job normalmente processa em ~2s).
      for (let tentativa = 0; tentativa < 15; tentativa++) {
        await esperar(1000);
        const blob = await buscarPdf(id);
        if (blob) return blob;
      }
      throw new Error('Tempo esgotado esperando o PDF ficar pronto');
    },
    onSuccess: (blob) => baixarBlob(blob, `ordem-${id}.pdf`),
  });

  if (isLoading) {
    return <p className="p-8 text-slate-500">Carregando...</p>;
  }

  if (isError || !ordem) {
    return <p className="p-8 text-red-600">Não foi possível carregar a ordem de serviço.</p>;
  }

  const podeExcluir = roles.includes('admin');
  const total = ordem.itens.reduce(
    (soma, item) => soma + Number(item.quantidade) * Number(item.valorUnitario),
    0,
  );

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">{ordem.titulo}</h1>
        <span className="rounded bg-slate-100 px-2 py-0.5 text-sm text-slate-700">
          {STATUS_LABEL[ordem.status]}
        </span>
      </div>

      {ordem.descricao && <p className="text-slate-600">{ordem.descricao}</p>}
      {ordem.tecnicoNome && (
        <p className="text-sm text-slate-600">Técnico responsável: {ordem.tecnicoNome}</p>
      )}

      <section className="flex flex-wrap gap-2">
        {ACOES.filter(
          (item) => item.de.includes(ordem.status) && item.roles.some((r) => roles.includes(r)),
        ).map((item) => (
          <button
            key={item.acao}
            onClick={() => acaoMutation.mutate(item.acao)}
            disabled={acaoMutation.isPending}
            className="rounded bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {item.label}
          </button>
        ))}

        <button
          onClick={() => baixarPdfMutation.mutate()}
          disabled={baixarPdfMutation.isPending}
          className="rounded border border-slate-300 px-4 py-2 text-sm text-slate-700 disabled:opacity-50"
        >
          {baixarPdfMutation.isPending ? 'Gerando PDF...' : 'Baixar PDF'}
        </button>

        {podeExcluir && (
          <button
            onClick={() => removerOrdemMutation.mutate()}
            disabled={removerOrdemMutation.isPending}
            className="rounded border border-red-600 px-4 py-2 text-sm text-red-600 disabled:opacity-50"
          >
            Excluir ordem
          </button>
        )}
      </section>

      {acaoMutation.isError && (
        <p className="text-sm text-red-600">Não foi possível executar essa ação.</p>
      )}
      {baixarPdfMutation.isError && (
        <p className="text-sm text-red-600">Não foi possível gerar o PDF.</p>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="font-medium text-slate-700">Itens do orçamento</h2>

        {ordem.itens.length === 0 && (
          <p className="text-slate-500">Nenhum item adicionado ainda.</p>
        )}

        <ul className="flex flex-col gap-2">
          {ordem.itens.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between rounded border border-slate-200 p-3"
            >
              <div>
                <p className="text-slate-900">{item.descricao}</p>
                <p className="text-sm text-slate-600">
                  {Number(item.quantidade)} x R$ {Number(item.valorUnitario).toFixed(2)}
                </p>
              </div>
              <button
                onClick={() => removerItemMutation.mutate(item.id)}
                disabled={removerItemMutation.isPending}
                className="text-sm text-red-600 underline disabled:opacity-50"
              >
                Remover
              </button>
            </li>
          ))}
        </ul>

        {ordem.itens.length > 0 && (
          <p className="text-right font-medium text-slate-900">
            Total: R$ {total.toFixed(2)}
          </p>
        )}

        <form
          onSubmit={handleSubmit((data) => adicionarItemMutation.mutate(data))}
          className="mt-2 flex flex-col gap-3 rounded-lg border border-slate-200 p-4"
        >
          <h3 className="font-medium text-slate-700">Adicionar item</h3>

          <div className="flex flex-col gap-1">
            <input
              {...register('descricao')}
              placeholder="Descrição"
              className="rounded border border-slate-300 px-3 py-2"
            />
            {errors.descricao && (
              <span className="text-sm text-red-600">{errors.descricao.message}</span>
            )}
          </div>

          <div className="flex gap-3">
            <div className="flex flex-1 flex-col gap-1">
              <input
                {...register('quantidade')}
                placeholder="Quantidade"
                type="number"
                step="any"
                className="rounded border border-slate-300 px-3 py-2"
              />
              {errors.quantidade && (
                <span className="text-sm text-red-600">{errors.quantidade.message}</span>
              )}
            </div>

            <div className="flex flex-1 flex-col gap-1">
              <input
                {...register('valorUnitario')}
                placeholder="Valor unitário"
                type="number"
                step="any"
                className="rounded border border-slate-300 px-3 py-2"
              />
              {errors.valorUnitario && (
                <span className="text-sm text-red-600">{errors.valorUnitario.message}</span>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50"
          >
            {isSubmitting ? 'Adicionando...' : 'Adicionar item'}
          </button>
        </form>
      </section>
    </main>
  );
}
