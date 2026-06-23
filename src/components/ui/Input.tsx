import React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-md border border-industrial-border bg-industrial-bg/50 px-3 py-2 text-sm text-industrial-text ring-offset-industrial-bg placeholder:text-industrial-muted focus:outline-none focus:ring-2 focus:ring-industrial-blue focus:border-industrial-border-light disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
export default Input;
