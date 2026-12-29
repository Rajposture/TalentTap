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
          'bg-white/55 text-ink border border-white/80 ring-1 ring-primary/10 backdrop-blur-md shadow-xs hover:bg-white/80 active:translate-y-[0.5px] transition-all duration-120',
        ghost:
          'bg-transparent text-ink-secondary border border-transparent hover:bg-white/55 hover:text-ink active:bg-white/75 transition-all duration-120',
        danger:
          'bg-status-rejected-bg text-status-rejected-fg border border-status-rejected-border shadow-xs hover:bg-red-100/90 active:translate-y-[0.5px] transition-all duration-120',
        dangerSolid:
          'bg-status-rejected-fg text-white border border-red-900 shadow-md hover:bg-red-800 active:translate-y-[0.5px] transition-all duration-120',
        shortlist:
          'bg-status-shortlisted-bg text-status-shortlisted-fg border border-status-shortlisted-border shadow-xs hover:bg-emerald-100/90 active:translate-y-[0.5px] transition-all duration-120',
        hold: 'bg-status-hold-bg text-status-hold-fg border border-status-hold-border shadow-xs hover:bg-amber-100/90 active:translate-y-[0.5px] transition-all duration-120',
      },
      size: {
        xs: 'h-7 px-2.5 text-xs rounded-[10px]',
        sm: 'h-8 px-3 text-[13px] rounded-[11px]',
        md: 'h-9 px-4 text-sm rounded-[12px]',
        lg: 'h-10 px-4.5 text-sm rounded-[14px]',
        iconSm: 'h-7 w-7 rounded-[10px]',
        icon: 'h-8 w-8 rounded-[11px]',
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
