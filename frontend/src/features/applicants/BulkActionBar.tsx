import { Check, GitCompareArrows, Pause, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Button } from '@/components/ui/Button';
import { GlassSurface } from '@/components/ui/GlassSurface';

export interface BulkActionBarProps {
  selectedCount: number;
  loading?: boolean;
  onShortlistSelected: () => void;
  onHoldSelected: () => void;
  onRejectSelected: () => void;
  onCompareSelected: () => void;
  onClearSelection: () => void;
}

/**
 * Floating liquid-glass bulk action bar rising smoothly when table rows are selected.
 */
export function BulkActionBar({
  selectedCount,
  loading = false,
  onShortlistSelected,
  onHoldSelected,
  onRejectSelected,
  onCompareSelected,
  onClearSelection,
}: BulkActionBarProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {selectedCount > 0 ? (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 520, damping: 38 }}
          className="fixed right-4 bottom-20 left-4 z-40 mx-auto flex max-w-2xl justify-center lg:bottom-5"
        >
          <GlassSurface
            intensity="strong"
            refraction
            role="region"
            aria-label="Bulk candidate actions"
            className="flex flex-wrap items-center justify-center gap-2 rounded-[14px] px-3.5 py-2.5"
          >
            <span className="mr-1 text-xs font-semibold text-ink tabular-nums">
              {selectedCount} selected
            </span>

            <Button variant="shortlist" size="xs" disabled={loading} onClick={onShortlistSelected}>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Shortlist</span>
            </Button>

            <Button variant="hold" size="xs" disabled={loading} onClick={onHoldSelected}>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hold</span>
            </Button>

            <Button variant="danger" size="xs" disabled={loading} onClick={onRejectSelected}>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reject…</span>
            </Button>

            {selectedCount >= 2 && selectedCount <= 3 ? (
              <Button variant="primary" size="xs" onClick={onCompareSelected}>
                <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Compare ({selectedCount})</span>
              </Button>
            ) : null}

            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Clear selection"
              className="ml-1 cursor-pointer rounded-[6px] px-2 py-1 text-xs font-medium text-ink-secondary hover:bg-surface-inset hover:text-ink"
            >
              Clear
            </button>
          </GlassSurface>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
