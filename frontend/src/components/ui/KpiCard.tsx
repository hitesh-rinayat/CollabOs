import React, { useEffect, useState } from 'react';
import { Card } from './Card';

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
