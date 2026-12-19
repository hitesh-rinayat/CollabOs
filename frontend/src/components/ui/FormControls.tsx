import React from 'react';
import { Check } from 'lucide-react';
import { cn } from './utils';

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
        style={{ colorScheme: 'dark' }}
        className={cn(
          'w-full min-h-[44px] rounded-xl bg-base border px-3.5 py-2.5 text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none',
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
        style={{ colorScheme: 'dark' }}
        className={cn(
          'w-full min-h-[96px] rounded-xl bg-base border px-3.5 py-2.5 text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none',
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
        style={{ colorScheme: 'dark' }}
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
            <option key={val} value={val} className="bg-[#11172A] text-[#F5F6FC]">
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
