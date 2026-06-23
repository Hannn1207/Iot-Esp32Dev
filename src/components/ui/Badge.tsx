import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variantClasses = {
    default: 'bg-industrial-border text-industrial-text border-industrial-border-light',
    success: 'bg-industrial-green-dim text-industrial-green border-industrial-green/30 glow-green',
    warning: 'bg-industrial-amber-dim text-industrial-amber border-industrial-amber/30 glow-amber',
    danger: 'bg-industrial-red-dim text-industrial-red border-industrial-red/30 glow-red',
    info: 'bg-industrial-blue-dim text-industrial-blue border-industrial-blue/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider transition-all duration-300',
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
