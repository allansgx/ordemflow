import { describe, expect, it } from 'vitest';
import { podeTransicionar } from './transicoes-status';

describe('podeTransicionar', () => {
  it('permite o fluxo feliz completo', () => {
    expect(podeTransicionar('ABERTA', 'ORCADA')).toBe(true);
    expect(podeTransicionar('ORCADA', 'APROVADA')).toBe(true);
    expect(podeTransicionar('APROVADA', 'EM_EXECUCAO')).toBe(true);
    expect(podeTransicionar('EM_EXECUCAO', 'CONCLUIDA')).toBe(true);
  });

  it('permite cancelar em qualquer status antes de concluída', () => {
    expect(podeTransicionar('ABERTA', 'CANCELADA')).toBe(true);
    expect(podeTransicionar('ORCADA', 'CANCELADA')).toBe(true);
    expect(podeTransicionar('APROVADA', 'CANCELADA')).toBe(true);
    expect(podeTransicionar('EM_EXECUCAO', 'CANCELADA')).toBe(true);
  });

  it('não deixa pular etapa (ex.: ABERTA direto pra APROVADA)', () => {
    expect(podeTransicionar('ABERTA', 'APROVADA')).toBe(false);
    expect(podeTransicionar('ABERTA', 'EM_EXECUCAO')).toBe(false);
    expect(podeTransicionar('ABERTA', 'CONCLUIDA')).toBe(false);
  });

  it('não deixa voltar status (ex.: ORCADA pra ABERTA)', () => {
    expect(podeTransicionar('ORCADA', 'ABERTA')).toBe(false);
  });

  it('CONCLUIDA e CANCELADA são terminais — nada sai delas', () => {
    expect(podeTransicionar('CONCLUIDA', 'ABERTA')).toBe(false);
    expect(podeTransicionar('CONCLUIDA', 'CANCELADA')).toBe(false);
    expect(podeTransicionar('CANCELADA', 'ABERTA')).toBe(false);
  });
});
