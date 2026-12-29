import { type ComponentPropsWithoutRef, type PointerEvent, type ReactNode, useId } from 'react';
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
  /** Enable subtle warm champagne-gold pointer sheen */
  spotlight?: boolean;
}

function updateGlassSpotlight(e: PointerEvent<HTMLDivElement>) {
  if (e.pointerType === 'touch') return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  el.style.setProperty('--spotlight-opacity', '1');
}

function clearGlassSpotlight(e: PointerEvent<HTMLDivElement>) {
  e.currentTarget.style.setProperty('--spotlight-opacity', '0');
}

/**
 * Apple-style liquid glass chrome container adapted from React Bits GlassSurface concept
 * (MIT + Commons Clause) and rebuilt with TalentTap Navy + Platinum + Ice Blue tokens.
 *
 * Layering rule:
 * - Use ONLY for navigation, toolbars, floating bars, menus, command palette, and drawer headers.
 * - Never stack glass on glass and never use per table row.
 * - Automatically falls back to solid high-contrast surfaces under reduced transparency
 *   or increased contrast preferences.
 */
export function GlassSurface({
  children,
  className,
  intensity = 'standard',
  refraction = false,
  rim = true,
  spotlight = true,
  onPointerMove,
  onPointerLeave,
  ...rest
}: GlassSurfaceProps) {
  const filterId = useId();
  const reducedTransparency = useUiStore((s) => s.reducedTransparency);
  const highContrast = useUiStore((s) => s.highContrast);

  const allowRefraction = refraction && !reducedTransparency && !highContrast;
  const allowSpotlight = spotlight && !highContrast;

  return (
    <div
      onPointerMove={
        allowSpotlight
          ? (e) => {
              updateGlassSpotlight(e);
              onPointerMove?.(e);
            }
          : onPointerMove
      }
      onPointerLeave={
        allowSpotlight
          ? (e) => {
              clearGlassSpotlight(e);
              onPointerLeave?.(e);
            }
          : onPointerLeave
      }
      className={cn(
        intensity === 'strong' ? 'glass-surface glass-surface-strong' : 'glass-surface',
        rim && 'glass-rim',
        allowSpotlight && 'glass-gold-hover',
        className
      )}
      {...rest}
    >
      {allowRefraction ? (
        <svg
          data-glass-filter="true"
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
