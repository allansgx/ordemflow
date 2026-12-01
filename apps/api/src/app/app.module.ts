import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ClientesModule } from '../clientes/clientes.module';
import { AuthModule } from '../auth/auth.module';
import { OrdensServicoModule } from '../ordens-servico/ordens-servico.module';
import { NotificacoesModule } from '../notificacoes/notificacoes.module';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: 'debug',
        // Sem isso o JWT inteiro (Authorization) e o cookie de sessão vão
        // em texto puro pro log — e dali pro Loki, que fica guardado.
        redact: {
          paths: ['req.headers.authorization', 'req.headers.cookie'],
          censor: '[Redacted]',
        },
        transport: {
          // Dois destinos ao mesmo tempo: pino-pretty pro terminal (log
          // legível enquanto desenvolve) e pino-loki mandando o mesmo log,
          // em JSON estruturado, pro Loki — pra ver no Grafana depois.
          targets: [
            { target: 'pino-pretty', options: { colorize: true, singleLine: true } },
            {
              target: 'pino-loki',
              options: {
                host: process.env.LOKI_URL ?? 'http://localhost:3100',
                labels: { app: 'ordemflow-api' },
                batching: true,
                interval: 2,
              },
            },
          ],
        },
      },
    }),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST,
        port: Number(process.env.REDIS_PORT),
      },
    }),
    PrismaModule,
    AuthModule,
    ClientesModule,
    OrdensServicoModule,
    NotificacoesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
