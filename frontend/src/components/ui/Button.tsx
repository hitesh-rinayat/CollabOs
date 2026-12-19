import React from 'react';
import { cn } from './utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: ButtonProps) {
  const variants = {
    primary: 'btn-gradient text-white shadow-glow hover:brightness-110 border border-transparent',
    secondary: 'bg-surface-elevated text-ink border border-white/15 hover:border-accent/60 hover:bg-surface-elevated/90',
    ghost: 'bg-transparent text-ink border border-white/15 hover:bg-white/5 hover:border-white/25',
    danger: 'bg-danger/90 text-white border border-danger hover:bg-danger',
  };
  const sizes = {
    sm: 'min-h-[38px] px-3 py-1.5 text-sm',
    md: 'min-h-[44px] px-4 py-2 text-sm',
    lg: 'min-h-[48px] px-6 py-3 text-base',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
