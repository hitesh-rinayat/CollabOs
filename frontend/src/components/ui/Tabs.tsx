import { cn } from './utils';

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
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[11px] bg-white/10 text-ink">{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
