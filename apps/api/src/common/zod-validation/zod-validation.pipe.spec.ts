import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  const schema = z.object({ nome: z.string() });

  it('returns parsed data when valid', () => {
    const pipe = new ZodValidationPipe(schema);
    expect(pipe.transform({ nome: 'Ana' })).toEqual({ nome: 'Ana' });
  });

  it('throws when invalid', () => {
    const pipe = new ZodValidationPipe(schema);
    expect(() => pipe.transform({ nome: 123 })).toThrow();
  });
});
