import React, { useState } from 'react';
import { ImageOff, Minus, Plus, Star } from 'lucide-react';
import { resolveImage, orderBadge, titleCase } from '../lib/shop';

export const ProductImage: React.FC<{ src?: string | null; alt: string; className?: string }> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);
  const url = resolveImage(src);
  if (!url || failed) {
    return (
      <div className={`flex items-center justify-center bg-subtle text-muted ${className}`} role="img" aria-label={alt}>
        <ImageOff className="h-6 w-6" strokeWidth={1.5} />
      </div>
    );
  }
  return <img src={url} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`bg-subtle object-cover ${className}`} />;
};

export const Stars: React.FC<{ value: number; size?: string }> = ({ value, size = 'h-4 w-4' }) => (
  <div className="flex items-center gap-0.5" aria-label={`${value.toFixed(1)} out of 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Star key={i} className={`${size} ${i <= Math.round(value) ? 'fill-accent text-accent' : 'text-line-strong'}`} strokeWidth={1.5} />
    ))}
  </div>
);

export const PageHeader: React.FC<{ title: string; description?: string; actions?: React.ReactNode }> = ({ title, description, actions }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{title}</h1>
      {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
    </div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </div>
);

export const EmptyState: React.FC<{ icon: React.ReactNode; title: string; description?: string; action?: React.ReactNode }> = ({ icon, title, description, action }) => (
  <div className="card flex flex-col items-center px-6 py-16 text-center">
    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-subtle text-muted">{icon}</div>
    <h3 className="text-base font-semibold text-fg">{title}</h3>
    {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => (
  <span className={`badge ${orderBadge(status)}`}>{titleCase(status)}</span>
);

export const QuantityStepper: React.FC<{ value: number; onChange: (n: number) => void; min?: number; max?: number }> = ({ value, onChange, min = 1, max = 99 }) => (
  <div className="inline-flex items-center rounded-lg border border-line-strong">
    <button type="button" className="icon-btn h-9 w-9 rounded-r-none" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Decrease quantity">
      <Minus className="h-3.5 w-3.5" />
    </button>
    <span className="w-9 text-center text-sm font-medium tabular-nums">{value}</span>
    <button type="button" className="icon-btn h-9 w-9 rounded-l-none" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Increase quantity">
      <Plus className="h-3.5 w-3.5" />
    </button>
  </div>
);

export const LoadingBlock: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skeleton h-16" />
    ))}
  </div>
);

export const Stat: React.FC<{ label: string; value: React.ReactNode; hint?: string; tone?: 'default' | 'danger' }> = ({ label, value, hint, tone = 'default' }) => (
  <div className="card p-5">
    <p className="text-sm text-muted">{label}</p>
    <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${tone === 'danger' ? 'text-danger' : 'text-fg'}`}>{value}</p>
    {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
  </div>
);
