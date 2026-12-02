import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormField } from './form-field';

describe('FormField', () => {
  it('mostra o label e o campo filho', () => {
    render(
      <FormField label="Nome">
        <input placeholder="Nome" />
      </FormField>,
    );
    expect(screen.getByText('Nome')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Nome')).toBeInTheDocument();
  });

  it('mostra a mensagem de erro quando tem uma', () => {
    render(
      <FormField label="E-mail" error="E-mail inválido">
        <input />
      </FormField>,
    );
    expect(screen.getByText('E-mail inválido')).toBeInTheDocument();
  });

  it('não mostra nada de erro quando não tem', () => {
    render(
      <FormField label="E-mail">
        <input />
      </FormField>,
    );
    expect(screen.queryByText(/inválido/)).not.toBeInTheDocument();
  });
});
