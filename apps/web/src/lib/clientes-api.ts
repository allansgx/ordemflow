import type { Cliente, ClienteInput } from '@ordemflow/shared';
import { apiClient } from './api-client';

export async function listarClientes(): Promise<Cliente[]> {
  const { data } = await apiClient.get<Cliente[]>('/clientes');
  return data;
}

export async function criarCliente(input: ClienteInput): Promise<Cliente> {
  const { data } = await apiClient.post<Cliente>('/clientes', input);
  return data;
}
