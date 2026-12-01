import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { FILA_NOTIFICACOES } from './notificacoes.constants';
import { NotificacoesProcessor } from './notificacoes.processor';
import { NotificacoesService } from './notificacoes.service';

@Module({
  imports: [BullModule.registerQueue({ name: FILA_NOTIFICACOES })],
  providers: [NotificacoesService, NotificacoesProcessor],
  exports: [NotificacoesService],
})
export class NotificacoesModule {}
