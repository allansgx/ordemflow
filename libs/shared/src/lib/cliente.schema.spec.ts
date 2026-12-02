import { describe, expect, it } from 'vitest';
import { clienteSchema } from './cliente.schema';

describe('clienteSchema', () => {
  it('aceita um cliente sem CPF (campo opcional)', () => {
    const resultado = clienteSchema.safeParse({
      nome: 'Ana Souza',
      email: 'ana@example.com',
    });
    expect(resultado.success).toBe(true);
  });

  it('normaliza o CPF (remove pontuação) quando válido', () => {
    const resultado = clienteSchema.parse({
      nome: 'Ana Souza',
      email: 'ana@example.com',
      cpf: '111.444.777-35',
    });
    expect(resultado.cpf).toBe('11144477735');
  });

  it('rejeita CPF inválido', () => {
    const resultado = clienteSchema.safeParse({
      nome: 'Ana Souza',
      email: 'ana@example.com',
      cpf: '111.111.111-11',
    });
    expect(resultado.success).toBe(false);
  });

  it('rejeita e-mail mal formado', () => {
    const resultado = clienteSchema.safeParse({
      nome: 'Ana Souza',
      email: 'não-é-email',
    });
    expect(resultado.success).toBe(false);
  });
});
