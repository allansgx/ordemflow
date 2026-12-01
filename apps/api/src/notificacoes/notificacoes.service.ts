import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { FILA_NOTIFICACOES } from './notificacoes.constants';

export interface OrdemConcluidaJob {
  ordemServicoId: string;
  titulo: string;
  clienteId: string;
}

@Injectable()
export class NotificacoesService {
  constructor(
    @InjectQueue(FILA_NOTIFICACOES) private readonly notificacoesQueue: Queue,
  ) {}

  async notificarConclusao(dados: OrdemConcluidaJob) {
    await this.notificacoesQueue.add('ordem-concluida', dados);
  }
}
