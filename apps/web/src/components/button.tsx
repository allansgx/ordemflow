import type { ButtonHTMLAttributes } from 'react';

const VARIANTES = {
  primary: 'bg-slate-900 text-white border border-slate-900',
  outline: 'border border-slate-300 text-slate-700',
  danger: 'border border-red-600 text-red-600',
} as const;

export type ButtonVariant = keyof typeof VARIANTES;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <button
      className={`rounded px-4 py-2 text-sm disabled:opacity-50 ${VARIANTES[variant]} ${className}`}
      {...props}
    />
  );
}
