import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ClientesModule } from '../clientes/clientes.module';
import { AuthModule } from '../auth/auth.module';
import { OrdensServicoModule } from '../ordens-servico/ordens-servico.module';

@Module({
  imports: [PrismaModule, AuthModule, ClientesModule, OrdensServicoModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
