import React from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

interface StatusCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: React.ReactNode;
  statusText?: string;
  statusVariant?: 'success' | 'warning' | 'danger' | 'info' | 'default';
  description?: string;
  className?: string;
}

export default function StatusCard({
  title,
  value,
  unit = '',
  icon,
  statusText,
  statusVariant = 'default',
  description,
  className,
}: StatusCardProps) {
  return (
    <Card className={cn('relative overflow-hidden border-industrial-border/80 bg-industrial-card/45', className)}>
      <CardContent className="p-5 flex flex-col justify-between h-full min-h-[140px]">
        {/* Card Header Row */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-industrial-muted uppercase tracking-wider">{title}</span>
          <div className="text-industrial-muted/80 bg-industrial-bg/40 p-2 rounded-lg border border-industrial-border">
            {icon}
          </div>
        </div>

        {/* Card Middle Reading Row */}
        <div className="my-2.5 flex items-baseline gap-1.5">
          <span className="text-3xl font-extrabold tracking-tight text-industrial-text">{value}</span>
          {unit && <span className="text-sm font-semibold text-industrial-muted">{unit}</span>}
        </div>

        {/* Card Footer Status Row */}
        <div className="flex items-center justify-between gap-2 mt-auto">
          {description ? (
            <span className="text-[11px] text-industrial-muted font-medium truncate">{description}</span>
          ) : (
            <span />
          )}
          {statusText && (
            <Badge variant={statusVariant} className="text-[10px] py-0 px-2 font-bold uppercase">
              {statusText}
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
