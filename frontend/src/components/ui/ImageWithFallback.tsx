import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from './utils';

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
        <span className="text-[11px] uppercase tracking-wider text-muted">CollabOS Visual</span>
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
