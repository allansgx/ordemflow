import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { FILA_NOTIFICACOES } from './notificacoes.constants';
import type { OrdemConcluidaJob } from './notificacoes.service';

@Processor(FILA_NOTIFICACOES)
export class NotificacoesProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificacoesProcessor.name);

  async process(job: Job<OrdemConcluidaJob>) {
    // Delay proposital — só pra deixar visível que isso roda numa thread/
    // processo separado da requisição HTTP que disparou o job, não inline.
    await new Promise((resolve) => setTimeout(resolve, 2000));

    this.logger.log(
      `Notificação (simulada) enviada ao cliente ${job.data.clienteId}: ` +
        `ordem de serviço "${job.data.titulo}" (${job.data.ordemServicoId}) concluída.`,
    );
  }
}
