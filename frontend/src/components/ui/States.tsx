import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';
import { cn } from './utils';

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="text-center py-12 px-6 flex flex-col items-center space-y-4">
      <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true" className="opacity-85">
        <rect x="10" y="14" width="52" height="44" rx="12" fill="#17203A" stroke="#35C8E8" strokeOpacity="0.4" strokeWidth="1.5" />
        <path d="M22 30H50M22 39H40" stroke="#7657FF" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="54" cy="18" r="7" fill="#7657FF" fillOpacity="0.25" stroke="#9B6DFF" strokeWidth="1.5" />
      </svg>
      <div className="space-y-1 max-w-md">
        <h3 className="text-lg font-bold text-ink">{title}</h3>
        <p className="text-sm text-muted">{description}</p>
      </div>
      {action}
    </Card>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="text-center py-10 px-6 flex flex-col items-center space-y-3 border-danger/30 bg-danger/5">
      <AlertCircle className="w-8 h-8 text-danger" />
      <div className="space-y-1 max-w-md">
        <h3 className="text-base font-bold text-ink">Unable to load data</h3>
        <p className="text-sm text-danger">{message || 'An unexpected error occurred while talking to the server.'}</p>
      </div>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          <RefreshCw className="w-3.5 h-3.5" /> Try Again
        </Button>
      )}
    </Card>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('bg-surface-elevated/80 rounded-xl animate-pulse', className)} />;
}
