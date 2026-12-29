import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface AnimatedListProps {
  children: ReactNode;
  className?: string;
}

export interface AnimatedListItemProps {
  children: ReactNode;
  index: number;
  className?: string;
}

/**
 * Calm staggered list container adapted from React Bits AnimatedList concept.
 * Springs are crisp, subtle, and immediately disabled under prefers-reduced-motion.
 */
export function AnimatedList({ children, className }: AnimatedListProps) {
  return <div className={cn('flex flex-col', className)}>{children}</div>;
}

export function AnimatedListItem({ children, index, className }: AnimatedListItemProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        type: 'spring',
        stiffness: 500,
        damping: 38,
        delay: Math.min(index * 0.025, 0.15),
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
