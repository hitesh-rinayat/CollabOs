import React from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from './utils';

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
    neutral: 'bg-white/10 text-ink border-white/15',
    primary: 'bg-primary/20 text-[#C9B8FF] border-primary/40',
    accent: 'bg-accent/15 text-accent border-accent/35',
    success: 'bg-success/15 text-success border-success/35',
    warning: 'bg-warning/15 text-warning border-warning/35',
    danger: 'bg-danger/15 text-danger border-danger/35',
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
    <Badge tone="neutral" className="text-[11px]">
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
        isLive ? 'bg-success/10 border-success/35 text-success' : 'bg-warning/10 border-warning/35 text-warning'
      )}
    >
      <Sparkles className="w-4 h-4 shrink-0" />
      <span>{banner || (isLive ? 'Live AI Mode active' : 'Demo Mode — template-based output, no live AI model')}</span>
    </div>
  );
}
