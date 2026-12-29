import { useMotionValueEvent, useReducedMotion, useSpring } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface CountUpProps {
  value: number;
  className?: string;
  suffix?: string;
}

/**
 * Smooth tabular numeric counter adapted from React Bits CountUp concept.
 * Snaps immediately on initial hydration (no gratuitous 0->N animation on load),
 * and springs smoothly ONLY when counts change in response to user actions.
 */
export function CountUp({ value, className, suffix = '' }: CountUpProps) {
  const prefersReducedMotion = useReducedMotion();
  const hasHydratedRef = useRef(value > 0);
  const spring = useSpring(value, {
    stiffness: 460,
    damping: 38,
    mass: 0.65,
  });
  const [displayed, setDisplayed] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion || (!hasHydratedRef.current && value > 0)) {
      hasHydratedRef.current = value > 0;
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
