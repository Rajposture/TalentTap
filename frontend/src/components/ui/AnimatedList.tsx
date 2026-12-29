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
 * Subtle, high-contrast list entrance adapted from React Bits AnimatedList concept.
 * Keeps cards legible immediately (no washed-out 0-opacity lag) and respects reduced motion.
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
      initial={{ opacity: 0.92, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        type: 'spring',
        stiffness: 560,
        damping: 40,
        delay: Math.min(index * 0.012, 0.06),
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
