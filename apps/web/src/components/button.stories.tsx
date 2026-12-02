import type { Meta, StoryObj } from '@storybook/nextjs';
import { Button } from './button';

const meta: Meta<typeof Button> = {
  title: 'Componentes/Button',
  component: Button,
  args: {
    children: 'Salvar',
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = {
  args: { variant: 'primary' },
};

export const Outline: Story = {
  args: { variant: 'outline', children: 'Exportar Excel' },
};

export const Danger: Story = {
  args: { variant: 'danger', children: 'Excluir ordem' },
};

export const Desabilitado: Story = {
  args: { variant: 'primary', disabled: true },
};
