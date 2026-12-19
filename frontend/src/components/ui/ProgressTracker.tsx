import { Check } from 'lucide-react';
import { Badge } from './Badge';
import { cn } from './utils';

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
