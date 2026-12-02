import type { Meta, StoryObj } from '@storybook/nextjs';
import { FormField } from './form-field';

const meta: Meta<typeof FormField> = {
  title: 'Componentes/FormField',
  component: FormField,
  args: {
    label: 'Nome',
    children: (
      <input
        placeholder="Digite o nome"
        className="rounded border border-slate-300 px-3 py-2"
      />
    ),
  },
};

export default meta;
type Story = StoryObj<typeof FormField>;

export const SemErro: Story = {};

export const ComErro: Story = {
  args: {
    label: 'E-mail',
    error: 'E-mail inválido',
    children: (
      <input
        placeholder="Digite o e-mail"
        className="rounded border border-slate-300 px-3 py-2"
      />
    ),
  },
};
