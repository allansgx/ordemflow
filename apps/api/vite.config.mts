import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// NestJS usa `emitDecoratorMetadata` (o TypeScript grava o tipo de cada
// parâmetro do construtor, pra injeção de dependência funcionar sozinha).
// O transformador padrão do Vite/Vitest (esbuild) não gera isso — só o SWC
// gera, então sem esse plugin os testes até rodam, mas qualquer coisa que
// dependa de DI por tipo quebra silenciosamente.
export default defineConfig({
  plugins: [swc.vite()],
  test: {
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    globals: false,
  },
});
