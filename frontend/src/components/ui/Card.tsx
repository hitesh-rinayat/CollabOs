import React from 'react';
import { cn } from './utils';

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('bg-surface text-ink border border-white/10 rounded-2xl p-5 transition-colors hover:border-accent/40 hover:bg-surface-elevated', className)}>
      {children}
    </div>
  );
}
