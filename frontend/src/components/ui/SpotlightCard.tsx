import type { ComponentPropsWithoutRef, PointerEvent, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface SpotlightCardProps extends ComponentPropsWithoutRef<'div'> {
  children: ReactNode;
  as?: 'div' | 'section' | 'article';
  /** Use solid white surface (default) or subtle tinted surface */
  tone?: 'solid' | 'subtle';
}

function handlePointerMove(e: PointerEvent<HTMLElement>) {
  if (e.pointerType === 'touch') return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  el.style.setProperty('--spotlight-opacity', '1');
}

function handlePointerLeave(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--spotlight-opacity', '0');
}

/**
 * Executive card container with a subtle warm champagne-gold pointer spotlight sheen.
 * Updates CSS custom properties directly on the DOM node for zero React re-renders.
 */
export function SpotlightCard({
  children,
  as = 'div',
  tone = 'solid',
  className,
  onPointerMove,
  onPointerLeave,
  ...rest
}: SpotlightCardProps) {
  const Component = as;
  return (
    <Component
      onPointerMove={(e) => {
        handlePointerMove(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        handlePointerLeave(e);
        onPointerLeave?.(e);
      }}
      className={cn(
        'gold-spotlight',
        tone === 'solid'
          ? 'surface-content'
          : 'border border-border bg-surface-subtle/85 shadow-2xs',
        className
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}
