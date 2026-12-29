import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, Ref } from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium select-none cursor-pointer disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  {
    variants: {
      variant: {
        tactile: 'tactile-control text-ink',
        primary: 'tactile-control-primary text-white',
        subtle:
          'bg-surface-subtle text-ink border border-border hover:bg-surface-inset hover:border-border-strong active:translate-y-[0.5px] transition-colors duration-100',
        ghost:
          'bg-transparent text-ink-secondary border border-transparent hover:bg-surface-inset/80 hover:text-ink active:bg-surface-inset transition-colors duration-100',
        danger:
          'bg-status-rejected-bg text-status-rejected-fg border border-status-rejected-border hover:bg-red-100/80 active:translate-y-[0.5px] transition-colors duration-100',
        dangerSolid:
          'bg-status-rejected-fg text-white border border-red-800 shadow-sm hover:bg-red-800 active:translate-y-[0.5px] transition-colors duration-100',
        shortlist:
          'bg-status-shortlisted-bg text-status-shortlisted-fg border border-status-shortlisted-border hover:bg-emerald-100/80 active:translate-y-[0.5px] transition-colors duration-100',
        hold:
          'bg-status-hold-bg text-status-hold-fg border border-status-hold-border hover:bg-amber-100/80 active:translate-y-[0.5px] transition-colors duration-100',
      },
      size: {
        xs: 'h-7 px-2 text-xs rounded-[6px]',
        sm: 'h-8 px-2.5 text-[13px] rounded-[8px]',
        md: 'h-9 px-3.5 text-sm rounded-[8px]',
        lg: 'h-10 px-4 text-sm rounded-[10px]',
        iconSm: 'h-7 w-7 rounded-[6px]',
        icon: 'h-8 w-8 rounded-[8px]',
      },
    },
    defaultVariants: {
      variant: 'tactile',
      size: 'sm',
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  className,
  variant,
  size,
  loading = false,
  disabled,
  type = 'button',
  children,
  ref,
  ...props
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
