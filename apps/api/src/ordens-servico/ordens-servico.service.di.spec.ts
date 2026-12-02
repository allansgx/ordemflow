import { describe, expect, it } from 'vitest';
import { OrdensServicoService } from './ordens-servico.service';

// Não é teste de regra de negócio — é um teste de infraestrutura. O
// NestJS resolve injeção de dependência por tipo usando
// `emitDecoratorMetadata` do TypeScript; o transformador padrão do Vitest
// (esbuild) não gera isso, só o SWC gera (ver apps/api/vite.config.mts).
// Sem esse teste, uma configuração quebrada nesse ponto passaria batido —
// todo teste que só instancia classe manualmente (`new Foo(mock)`) nem
// percebe, e só quebraria em runtime real, numa rota de verdade.
describe('metadata de decorator (DI por tipo)', () => {
  it('o TypeScript/SWC grava o tipo de cada dependência do construtor', () => {
    const tipos = Reflect.getMetadata('design:paramtypes', OrdensServicoService);
    expect(tipos?.map((tipo: { name: string }) => tipo.name)).toEqual([
      'PrismaService',
      'NotificacoesService',
    ]);
  });
});
