import { describe, expect, it } from 'vitest';
import { itemOrcamentoSchema, ordemServicoSchema } from './ordem-servico.schema';

describe('ordemServicoSchema', () => {
  it('exige um clienteId no formato UUID', () => {
    const resultado = ordemServicoSchema.safeParse({
      clienteId: 'não-é-uuid',
      titulo: 'Conserto de ar-condicionado',
    });
    expect(resultado.success).toBe(false);
  });

  it('aceita quando os campos obrigatórios estão certos', () => {
    const resultado = ordemServicoSchema.safeParse({
      clienteId: '3c1c3f66-f220-4cb5-aa1f-07594b50bf9e',
      titulo: 'Conserto de ar-condicionado',
    });
    expect(resultado.success).toBe(true);
  });
});

describe('itemOrcamentoSchema', () => {
  it('converte quantidade e valorUnitario de string pra number (coerce)', () => {
    const resultado = itemOrcamentoSchema.parse({
      descricao: 'Peça',
      quantidade: '2',
      valorUnitario: '150.5',
    });
    expect(resultado.quantidade).toBe(2);
    expect(resultado.valorUnitario).toBe(150.5);
  });

  it('rejeita quantidade zero ou negativa', () => {
    const resultado = itemOrcamentoSchema.safeParse({
      descricao: 'Peça',
      quantidade: 0,
      valorUnitario: 10,
    });
    expect(resultado.success).toBe(false);
  });

  it('rejeita valorUnitario negativo', () => {
    const resultado = itemOrcamentoSchema.safeParse({
      descricao: 'Peça',
      quantidade: 1,
      valorUnitario: -5,
    });
    expect(resultado.success).toBe(false);
  });
});
