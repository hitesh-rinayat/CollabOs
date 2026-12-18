import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { MatchResult } from '../../types';
import { Badge } from './Badge';
import { cn } from './utils';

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
        <div className="p-3 rounded-xl bg-base/90 border border-white/10 text-xs space-y-2">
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
