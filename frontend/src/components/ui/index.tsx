import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Info,
  Sparkles,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { MatchResult } from '../../types';

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: ButtonProps) {
  const variants = {
    primary: 'btn-gradient text-white shadow-glow hover:brightness-110 border border-transparent',
    secondary: 'bg-surface-elevated text-ink border border-white/10 hover:border-accent/50',
    ghost: 'bg-transparent text-ink border border-white/15 hover:bg-white/5',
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

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('bg-surface border border-white/10 rounded-2xl p-5 transition-colors', className)}>
      {children}
    </div>
  );
}

export function Input({
  label,
  error,
  hint,
  className,
  id,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; hint?: string }) {
  const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1.5 text-sm">
      {label && (
        <label htmlFor={inputId} className="block font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'w-full min-h-[44px] rounded-xl bg-base border px-3.5 py-2.5 text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none',
          error ? 'border-danger' : 'border-white/15',
          className
        )}
        {...rest}
      />
      {hint && !error && <span className="block text-xs text-muted">{hint}</span>}
      {error && (
        <span role="alert" className="block text-xs text-danger">
          {error}
        </span>
      )}
    </div>
  );
}

export function Textarea({
  label,
  error,
  hint,
  className,
  id,
  ...rest
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string; hint?: string }) {
  const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1.5 text-sm">
      {label && (
        <label htmlFor={inputId} className="block font-medium text-ink">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={cn(
          'w-full min-h-[96px] rounded-xl bg-base border px-3.5 py-2.5 text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none',
          error ? 'border-danger' : 'border-white/15',
          className
        )}
        {...rest}
      />
      {hint && !error && <span className="block text-xs text-muted">{hint}</span>}
      {error && (
        <span role="alert" className="block text-xs text-danger">
          {error}
        </span>
      )}
    </div>
  );
}

export function Select({
  label,
  error,
  options,
  className,
  id,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  error?: string;
  options: Array<{ value: string; label: string } | string>;
}) {
  const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1.5 text-sm">
      {label && (
        <label htmlFor={inputId} className="block font-medium text-ink">
          {label}
        </label>
      )}
      <select
        id={inputId}
        className={cn(
          'w-full min-h-[44px] rounded-xl bg-base border px-3.5 py-2.5 text-ink focus:border-accent focus:outline-none',
          error ? 'border-danger' : 'border-white/15',
          className
        )}
        {...rest}
      >
        {options.map((opt) => {
          const val = typeof opt === 'string' ? opt : opt.value;
          const lbl = typeof opt === 'string' ? opt : opt.label;
          return (
            <option key={val} value={val} className="bg-surface text-ink">
              {lbl}
            </option>
          );
        })}
      </select>
      {error && (
        <span role="alert" className="block text-xs text-danger">
          {error}
        </span>
      )}
    </div>
  );
}

export function MultiSelect({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: Array<{ value: string; label: string } | string>;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const toggle = (val: string) => {
    onChange(value.includes(val) ? value.filter((v) => v !== val) : [...value, val]);
  };
  return (
    <div className="space-y-2 text-sm">
      {label && <span className="block font-medium text-ink">{label}</span>}
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const val = typeof opt === 'string' ? opt : opt.value;
          const lbl = typeof opt === 'string' ? opt : opt.label;
          const active = value.includes(val);
          return (
            <button
              type="button"
              key={val}
              onClick={() => toggle(val)}
              className={cn(
                'min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition',
                active
                  ? 'bg-primary/25 border-primary text-white'
                  : 'bg-base border-white/15 text-muted hover:text-ink'
              )}
            >
              {active && <Check className="inline w-3.5 h-3.5 mr-1" />}
              {lbl}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger';
  className?: string;
}) {
  const tones = {
    neutral: 'bg-white/10 text-ink border-white/10',
    primary: 'bg-primary/20 text-primary-glow border-primary/30',
    accent: 'bg-accent/15 text-accent border-accent/30',
    success: 'bg-success/15 text-success border-success/30',
    warning: 'bg-warning/15 text-warning border-warning/30',
    danger: 'bg-danger/15 text-danger border-danger/30',
  };
  return (
    <span className={cn('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border', tones[tone], className)}>
      {children}
    </span>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger' }> = {
    draft: { label: 'Draft', tone: 'neutral' },
    published: { label: 'Published', tone: 'success' },
    closed: { label: 'Closed', tone: 'danger' },
    applied: { label: 'Applied', tone: 'accent' },
    shortlisted: { label: 'Shortlisted', tone: 'primary' },
    negotiating: { label: 'Negotiating', tone: 'warning' },
    accepted: { label: 'Accepted', tone: 'success' },
    rejected: { label: 'Rejected', tone: 'danger' },
    withdrawn: { label: 'Withdrawn', tone: 'neutral' },
    in_production: { label: 'In Production', tone: 'accent' },
    submitted: { label: 'Submitted', tone: 'primary' },
    revision_requested: { label: 'Revision Requested', tone: 'warning' },
    approved: { label: 'Approved', tone: 'success' },
    completed: { label: 'Completed', tone: 'success' },
    pending: { label: 'Pending', tone: 'warning' },
    declined: { label: 'Declined', tone: 'danger' },
    not_started: { label: 'Not Started', tone: 'neutral' },
    advance_paid: { label: 'Advance Paid', tone: 'accent' },
    partially_paid: { label: 'Partially Paid', tone: 'primary' },
    fully_paid: { label: 'Fully Paid', tone: 'success' },
    overdue: { label: 'Overdue', tone: 'danger' },
  };
  const cfg = map[status] || { label: status.replace(/_/g, ' '), tone: 'neutral' as const };
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

export function SampleDataBadge() {
  return (
    <Badge tone="warning" className="uppercase tracking-wider text-[10px]">
      SAMPLE DATA
    </Badge>
  );
}

export function SelfReportedBadge() {
  return (
    <Badge tone="neutral" className="text-[11px]" >
      Self-reported
    </Badge>
  );
}

export function AiModeBanner({ mode, banner }: { mode?: string; banner?: string }) {
  const isLive = mode === 'live';
  return (
    <div
      className={cn(
        'flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-medium',
        isLive ? 'bg-success/10 border-success/30 text-success' : 'bg-warning/10 border-warning/30 text-warning'
      )}
    >
      <Sparkles className="w-4 h-4 shrink-0" />
      <span>{banner || (isLive ? 'Live AI Mode active' : 'Demo Mode — template-based output, no live AI model')}</span>
    </div>
  );
}

export function ImageWithFallback({
  src,
  alt,
  className,
  width,
  height,
  lazy = true,
}: {
  src: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  lazy?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt || 'Placeholder visual'}
        className={cn(
          'flex flex-col items-center justify-center bg-gradient-to-br from-surface-elevated via-surface to-primary/20 text-muted border border-white/10',
          className
        )}
      >
        <ImageOff className="w-7 h-7 text-accent/70 mb-1" />
        <span className="text-[11px] uppercase tracking-wider text-muted/80">CollabOS Visual</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={lazy ? 'lazy' : 'eager'}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}

export function KpiCard({
  label,
  value,
  prefix = '',
  suffix = '',
  hint,
  icon,
}: {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  hint?: string;
  icon?: React.ReactNode;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || value === 0) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const totalFrames = 18;
    const startVal = 0;
    const step = () => {
      frame += 1;
      const next = Math.round(startVal + ((value - startVal) * frame) / totalFrames);
      setDisplay(next);
      if (frame < totalFrames) requestAnimationFrame(step);
      else setDisplay(value);
    };
    const raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <Card className="hover:border-primary/40 transition-all duration-150">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted truncate">{label}</p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
            {prefix}
            {display.toLocaleString('en-IN')}
            {suffix}
          </p>
          {hint && <p className="text-xs text-muted">{hint}</p>}
        </div>
        {icon && <div className="p-2.5 rounded-xl bg-primary/15 text-accent shrink-0">{icon}</div>}
      </div>
    </Card>
  );
}

export function MatchBadge({ match }: { match?: MatchResult }) {
  const [open, setOpen] = useState(false);
  if (!match) return null;
  const tone = match.score >= 80 ? 'success' : match.score >= 55 ? 'accent' : 'warning';
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1.5 text-left"
        aria-expanded={open}
      >
        <Badge tone={tone}>{match.score}% Campaign Match</Badge>
        <ChevronDown className={cn('w-3.5 h-3.5 text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="p-3 rounded-xl bg-base/80 border border-white/10 text-xs space-y-2">
          <p className="font-semibold text-ink">Deterministic Match Breakdown</p>
          <div className="space-y-1.5">
            {match.breakdown.map((f) => (
              <div key={f.key} className="flex items-center justify-between gap-2">
                <span className="text-muted">
                  {f.label} ({f.normalized_weight}%)
                </span>
                <span
                  className={cn(
                    'font-semibold',
                    f.status === 'met'
                      ? 'text-success'
                      : f.status === 'partial'
                      ? 'text-warning'
                      : f.status === 'excluded'
                      ? 'text-muted'
                      : 'text-danger'
                  )}
                >
                  {f.status === 'excluded' ? 'Excluded' : `+${f.contribution}%`}
                </span>
              </div>
            ))}
          </div>
          {match.missing_requirements.length > 0 && (
            <div className="pt-1 border-t border-white/10 text-warning">
              {match.missing_requirements.map((m, i) => (
                <p key={i}>• {m}</p>
              ))}
            </div>
          )}
          {match.concerns.length > 0 && (
            <div className="pt-1 border-t border-white/10 text-muted">
              {match.concerns.map((c, i) => (
                <p key={i}>Note: {c}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const COLLAB_STAGES = [
  { key: 'accepted', label: 'Accepted' },
  { key: 'in_production', label: 'In Production' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'approved', label: 'Approved' },
  { key: 'published', label: 'Published' },
  { key: 'completed', label: 'Completed' },
];

export function ProgressTracker({ status }: { status: string }) {
  const effectiveStatus = status === 'revision_requested' || status === 'rejected' ? 'submitted' : status;
  const activeIdx = COLLAB_STAGES.findIndex((s) => s.key === effectiveStatus);

  return (
    <div className="bg-surface border border-white/10 rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">Collaboration Lifecycle</span>
        {(status === 'revision_requested' || status === 'rejected') && (
          <Badge tone={status === 'revision_requested' ? 'warning' : 'danger'}>
            {status === 'revision_requested' ? 'Revision Loop Active' : 'Submission Rejected (Resubmit)'}
          </Badge>
        )}
      </div>
      <ol className="flex flex-col md:flex-row md:items-center gap-2 md:gap-1">
        {COLLAB_STAGES.map((stage, idx) => {
          const done = activeIdx > idx || status === 'completed';
          const current = activeIdx === idx && status !== 'completed';
          return (
            <li key={stage.key} className="flex-1 flex items-center gap-2">
              <div
                className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border',
                  done
                    ? 'bg-success/20 border-success text-success'
                    : current
                    ? 'bg-primary/25 border-primary text-white shadow-glow'
                    : 'bg-base border-white/15 text-muted'
                )}
              >
                {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
              </div>
              <span className={cn('text-xs font-medium', current ? 'text-white' : done ? 'text-success' : 'text-muted')}>
                {stage.label}
              </span>
              {idx < COLLAB_STAGES.length - 1 && (
                <div className={cn('hidden md:block flex-1 h-[1px] mx-1', done ? 'bg-success/50' : 'bg-white/10')} />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {steps.map((s, idx) => (
        <div
          key={s}
          className={cn(
            'flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border',
            idx === current
              ? 'bg-primary/20 border-primary text-white'
              : idx < current
              ? 'bg-success/15 border-success/40 text-success'
              : 'bg-surface border-white/10 text-muted'
          )}
        >
          <span>{idx + 1}.</span>
          <span>{s}</span>
        </div>
      ))}
    </div>
  );
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: string; label: string; count?: number }>;
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 border-b border-white/10" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={active === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            'min-h-[40px] px-3.5 py-2 rounded-t-xl text-sm font-semibold whitespace-nowrap transition border-b-2',
            active === t.id
              ? 'border-accent text-white bg-surface/80'
              : 'border-transparent text-muted hover:text-ink'
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[11px] bg-white/10">{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg bg-surface border border-white/15 rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center hover:bg-white/10 text-muted hover:text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="w-full max-w-md bg-surface border-l border-white/15 h-full p-6 overflow-y-auto space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close drawer" className="p-2 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <p className="text-sm text-muted">{message}</p>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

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

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('bg-surface-elevated/80 rounded-xl animate-pulse', className)} />;
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (p: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-4">
      <span className="text-xs text-muted">
        Page {page} of {totalPages} ({total} total)
      </span>
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="w-4 h-4" /> Prev
        </Button>
        <Button variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

export function DataTable<T>({
  columns,
  rows,
  emptyText = 'No records available.',
}: {
  columns: Array<{ key: string; header: string; render: (row: T) => React.ReactNode }>;
  rows: T[];
  emptyText?: string;
}) {
  if (!rows.length) {
    return <p className="text-sm text-muted py-6 text-center">{emptyText}</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm border-collapse">
        <thead>
          <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-muted">
            {columns.map((col) => (
              <th key={col.key} className="py-3 px-3 font-semibold whitespace-nowrap">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-white/[0.02]">
              {columns.map((col) => (
                <td key={col.key} className="py-3 px-3 align-top">
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="space-y-3">
      <div>
        <h3 className="text-base font-bold text-ink">{title}</h3>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </div>
      <div className="h-[260px] w-full">{children}</div>
    </Card>
  );
}

// Toast system
interface ToastItem {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

const ToastContext = createContext<{ push: (message: string, type?: 'success' | 'error' | 'info') => void } | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((x) => x.id !== id));
    }, 4000);
  };

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm w-full px-4 pointer-events-none" aria-live="polite">
        {items.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl text-sm font-medium glass-surface',
              t.type === 'success'
                ? 'border-success/50 text-success'
                : t.type === 'error'
                ? 'border-danger/50 text-danger'
                : 'border-accent/40 text-ink'
            )}
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : t.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Info className="w-4 h-4 shrink-0 text-accent" />
            )}
            <span className="flex-1">{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

export function NotificationBell({ role }: { role: 'brand' | 'creator' }) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api<{ unread_count: number; items: any[] }>('/notifications'),
    refetchInterval: 30_000,
  });

  const unread = q.data?.unread_count ?? 0;
  const items = q.data?.items?.slice(0, 5) ?? [];

  const markRead = async (id: number) => {
    await api(`/notifications/${id}/read`, 'POST');
    qc.invalidateQueries({ queryKey: ['notifications'] });
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notifications"
        onClick={() => setOpen(!open)}
        className="relative min-h-[42px] min-w-[42px] rounded-xl border border-white/10 bg-surface flex items-center justify-center hover:border-accent/50"
      >
        <Bell className="w-4 h-4 text-ink" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 px-1.5 min-w-[18px] h-[18px] rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-surface border border-white/15 rounded-2xl shadow-2xl p-3 z-50 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Notifications</span>
            <Link to={`/${role}/notifications`} onClick={() => setOpen(false)} className="text-xs text-accent hover:underline">
              View all
            </Link>
          </div>
          {items.length === 0 ? (
            <p className="text-xs text-muted py-4 text-center">No notifications yet.</p>
          ) : (
            <div className="space-y-1.5 max-h-72 overflow-y-auto">
              {items.map((n) => (
                <Link
                  key={n.id}
                  to={n.link || `/${role}/notifications`}
                  onClick={() => {
                    if (!n.is_read) markRead(n.id);
                    setOpen(false);
                  }}
                  className={cn(
                    'block p-2.5 rounded-xl border text-xs space-y-0.5 transition',
                    n.is_read ? 'bg-base/40 border-white/5 text-muted' : 'bg-primary/10 border-primary/30 text-ink'
                  )}
                >
                  <p className="font-semibold">{n.title}</p>
                  <p className="line-clamp-2 text-muted">{n.body}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
