import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { RolesGuard } from './roles.guard';

function criarContexto(roles: string[]): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ user: { roles } }),
    }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('libera quando a rota não exige nenhuma role', () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(undefined) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(criarContexto(['cliente']))).toBe(true);
  });

  it('libera quando o usuário tem uma das roles exigidas', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['admin', 'tecnico']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(criarContexto(['tecnico']))).toBe(true);
  });

  it('bloqueia quando o usuário não tem nenhuma das roles exigidas', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['admin']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(criarContexto(['cliente']))).toBe(false);
  });
});
