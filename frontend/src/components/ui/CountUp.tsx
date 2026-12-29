import { useMotionValueEvent, useReducedMotion, useSpring } from 'motion/react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export interface CountUpProps {
  value: number;
  className?: string;
  suffix?: string;
}

/**
 * Smooth tabular numeric counter adapted from React Bits CountUp concept.
 * Uses an interruptible spring so rapid filter/decision updates never queue or lag,
 * and snaps immediately when reduced motion is preferred.
 */
export function CountUp({ value, className, suffix = '' }: CountUpProps) {
  const prefersReducedMotion = useReducedMotion();
  const spring = useSpring(value, {
    stiffness: 420,
    damping: 36,
    mass: 0.7,
  });
  const [displayed, setDisplayed] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion) {
      spring.jump(value);
      setDisplayed(value);
      return;
    }
    spring.set(value);
  }, [value, prefersReducedMotion, spring]);

  useMotionValueEvent(spring, 'change', (latest) => {
    const rounded = Math.round(latest);
    setDisplayed((prev) => (prev === rounded ? prev : rounded));
  });

  return (
    <span className={cn('tabular-nums', className)}>
      {prefersReducedMotion ? value : displayed}
      {suffix}
    </span>
  );
}
