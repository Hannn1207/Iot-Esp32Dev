import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const baseStyle = 
      'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 ' +
      'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-industrial-bg focus:ring-industrial-blue ' +
      'disabled:opacity-50 disabled:pointer-events-none cursor-pointer';
    
    const variants = {
      primary: 'bg-industrial-blue hover:bg-blue-600 text-white shadow-lg shadow-industrial-blue/15 active:scale-[0.98]',
      secondary: 'bg-industrial-card border border-industrial-border text-industrial-text hover:bg-industrial-border hover:border-industrial-border-light active:scale-[0.98]',
      danger: 'bg-industrial-red hover:bg-red-600 text-white shadow-lg shadow-industrial-red/15 active:scale-[0.98]',
      ghost: 'text-industrial-muted hover:text-industrial-text hover:bg-industrial-card active:scale-[0.98]',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-4 py-2 text-sm',
      lg: 'px-5 py-2.5 text-base',
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyle, variants[variant], sizes[size], className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
export default Button;
