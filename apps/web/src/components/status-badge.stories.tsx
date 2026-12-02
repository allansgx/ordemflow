import type { Meta, StoryObj } from '@storybook/nextjs';
import { StatusBadge } from './status-badge';

const meta: Meta<typeof StatusBadge> = {
  title: 'Componentes/StatusBadge',
  component: StatusBadge,
};

export default meta;
type Story = StoryObj<typeof StatusBadge>;

export const Aberta: Story = { args: { status: 'ABERTA' } };
export const Orcada: Story = { args: { status: 'ORCADA' } };
export const Aprovada: Story = { args: { status: 'APROVADA' } };
export const EmExecucao: Story = { args: { status: 'EM_EXECUCAO' } };
export const Concluida: Story = { args: { status: 'CONCLUIDA' } };
export const Cancelada: Story = { args: { status: 'CANCELADA' } };
