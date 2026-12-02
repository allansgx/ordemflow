import { describe, expect, it } from 'vitest';
import { isValidCpf, normalizarCpf } from './cpf';

describe('normalizarCpf', () => {
  it('remove pontuação, mantendo só os dígitos', () => {
    expect(normalizarCpf('111.444.777-35')).toBe('11144477735');
  });
});

describe('isValidCpf', () => {
  it('aceita um CPF válido, com ou sem pontuação', () => {
    expect(isValidCpf('111.444.777-35')).toBe(true);
    expect(isValidCpf('11144477735')).toBe(true);
  });

  it('rejeita dígito verificador errado', () => {
    expect(isValidCpf('111.444.777-36')).toBe(false);
  });

  it('rejeita todos os dígitos iguais (ex.: 111.111.111-11)', () => {
    expect(isValidCpf('111.111.111-11')).toBe(false);
  });

  it('rejeita quando não tem 11 dígitos', () => {
    expect(isValidCpf('123')).toBe(false);
  });
});
