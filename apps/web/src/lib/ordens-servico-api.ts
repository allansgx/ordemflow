import type {
  AtualizarOrdemServicoInput,
  ItemOrcamentoInput,
  OrdemServico,
  OrdemServicoInput,
} from '@ordemflow/shared';
import { apiClient } from './api-client';

export async function listarOrdensServico(): Promise<OrdemServico[]> {
  const { data } = await apiClient.get<OrdemServico[]>('/ordens-servico');
  return data;
}

export async function buscarOrdemServico(id: string): Promise<OrdemServico> {
  const { data } = await apiClient.get<OrdemServico>(`/ordens-servico/${id}`);
  return data;
}

export async function criarOrdemServico(
  input: OrdemServicoInput,
): Promise<OrdemServico> {
  const { data } = await apiClient.post<OrdemServico>('/ordens-servico', input);
  return data;
}

export async function atualizarOrdemServico(
  id: string,
  input: AtualizarOrdemServicoInput,
): Promise<OrdemServico> {
  const { data } = await apiClient.patch<OrdemServico>(
    `/ordens-servico/${id}`,
    input,
  );
  return data;
}

export async function removerOrdemServico(id: string): Promise<void> {
  await apiClient.delete(`/ordens-servico/${id}`);
}

export async function adicionarItem(
  ordemId: string,
  input: ItemOrcamentoInput,
): Promise<OrdemServico> {
  const { data } = await apiClient.post<OrdemServico>(
    `/ordens-servico/${ordemId}/itens`,
    input,
  );
  return data;
}

export async function removerItem(
  ordemId: string,
  itemId: string,
): Promise<void> {
  await apiClient.delete(`/ordens-servico/${ordemId}/itens/${itemId}`);
}

export const ACOES_STATUS = ['orcar', 'aprovar', 'iniciar', 'concluir', 'cancelar'] as const;
export type AcaoStatus = (typeof ACOES_STATUS)[number];

export async function executarAcaoStatus(
  ordemId: string,
  acao: AcaoStatus,
): Promise<OrdemServico> {
  const { data } = await apiClient.post<OrdemServico>(
    `/ordens-servico/${ordemId}/${acao}`,
  );
  return data;
}

export async function solicitarPdf(ordemId: string): Promise<{ jobId: string }> {
  const { data } = await apiClient.post<{ jobId: string }>(`/ordens-servico/${ordemId}/pdf`);
  return data;
}

// null enquanto o job da fila ainda não terminou (404) — não é erro, é "ainda não".
export async function buscarPdf(ordemId: string): Promise<Blob | null> {
  try {
    const { data } = await apiClient.get(`/ordens-servico/${ordemId}/pdf`, {
      responseType: 'blob',
    });
    return data;
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status;
    if (status === 404) return null;
    throw err;
  }
}

export async function exportarExcel(): Promise<Blob> {
  const { data } = await apiClient.get('/ordens-servico/relatorios/excel', {
    responseType: 'blob',
  });
  return data;
}

export function baixarBlob(blob: Blob, nomeArquivo: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  link.click();
  URL.revokeObjectURL(url);
}
