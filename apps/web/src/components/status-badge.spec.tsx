import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  it('traduz o status pro rótulo em português', () => {
    render(<StatusBadge status="EM_EXECUCAO" />);
    expect(screen.getByText('Em execução')).toBeInTheDocument();
  });

  it.each([
    ['ABERTA', 'Aberta'],
    ['ORCADA', 'Orçada'],
    ['APROVADA', 'Aprovada'],
    ['CONCLUIDA', 'Concluída'],
    ['CANCELADA', 'Cancelada'],
  ] as const)('%s vira "%s"', (status, label) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
