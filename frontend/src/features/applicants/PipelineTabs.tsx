import { motion, useReducedMotion } from 'motion/react';
import { CountUp } from '@/components/ui/CountUp';
import type { PipelineTab } from '@/domain/models';
import { cn } from '@/lib/utils';

const TABS: readonly { id: PipelineTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'shortlisted', label: 'Shortlisted' },
  { id: 'on_hold', label: 'On hold' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'rejected', label: 'Rejected' },
];

export interface PipelineTabsProps {
  activeTab: PipelineTab;
  counts: Record<PipelineTab, number>;
  onChange: (tab: PipelineTab) => void;
}

/**
 * Tactile segmented control with an interruptible spring-sliding active pill
 * and live CountUp totals for each pipeline stage.
 */
export function PipelineTabs({ activeTab, counts, onChange }: PipelineTabsProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="tablist"
      aria-label="Pipeline stage filter"
      className="tactile-track inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-[12px] p-1 thin-scrollbar"
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative z-10 inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[13px] font-medium transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
              isActive ? 'text-ink' : 'text-ink-secondary hover:text-ink'
            )}
          >
            {isActive ? (
              <motion.span
                layoutId="pipeline-active-pill"
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 520, damping: 38, mass: 0.7 }
                }
                className="tactile-control pointer-events-none absolute inset-0 -z-10 rounded-[8px]"
              />
            ) : null}
            <span>{tab.label}</span>
            <CountUp
              value={counts[tab.id]}
              className={cn(
                'rounded-[5px] px-1.5 py-0.5 text-[11px] font-semibold leading-none',
                isActive ? 'bg-primary-soft text-primary' : 'bg-surface/75 text-ink-secondary'
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
