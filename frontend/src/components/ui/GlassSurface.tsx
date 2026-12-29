import { type ComponentPropsWithoutRef, type ReactNode, useId } from 'react';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/state/uiStore';

export interface GlassSurfaceProps extends ComponentPropsWithoutRef<'div'> {
  children: ReactNode;
  /** Stronger frost for dense floating menus, toolbars, or drawer headers */
  intensity?: 'standard' | 'strong';
  /** Enable subtle SVG refraction edge filter as progressive enhancement */
  refraction?: boolean;
  /** Render top specular highlight rim */
  rim?: boolean;
}

/**
 * Liquid glass chrome container adapted from React Bits GlassSurface concept
 * (MIT + Commons Clause) and rebuilt with TalentTap design tokens.
 *
 * Layering rule:
 * - Use ONLY for navigation, toolbars, floating bars, menus, and drawer headers.
 * - Never wrap content surfaces (tables, forms, candidate details) or stack glass on glass.
 * - Automatically falls back to solid high-contrast surfaces under reduced transparency
 *   or increased contrast preferences.
 */
export function GlassSurface({
  children,
  className,
  intensity = 'standard',
  refraction = false,
  rim = true,
  ...rest
}: GlassSurfaceProps) {
  const filterId = useId();
  const reducedTransparency = useUiStore((s) => s.reducedTransparency);
  const highContrast = useUiStore((s) => s.highContrast);

  const allowRefraction = refraction && !reducedTransparency && !highContrast;

  return (
    <div
      className={cn(
        intensity === 'strong' ? 'glass-surface glass-surface-strong' : 'glass-surface',
        rim && 'glass-rim',
        className
      )}
      {...rest}
    >
      {allowRefraction ? (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute h-0 w-0 overflow-hidden"
          focusable="false"
        >
          <defs>
            <filter id={filterId} x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.012 0.018"
                numOctaves={1}
                seed={2}
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale={3}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      ) : null}
      {children}
    </div>
  );
}
