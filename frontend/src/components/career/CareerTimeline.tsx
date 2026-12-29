import { Briefcase } from 'lucide-react';
import { Tooltip as RadixTooltip } from 'radix-ui';
import { useState } from 'react';
import type { WorkHistoryItem } from '@/domain/models';
import { buildTenureSummary, formatMonthLabel, type TenureSegment } from '@/domain/tenure';
import { cn } from '@/lib/utils';

export interface CareerTimelineProps {
  workHistory: readonly WorkHistoryItem[];
  variant?: 'compact' | 'expanded';
  className?: string;
}

const SEGMENT_TONES = [
  'bg-[#B5C6DA] hover:bg-[#9CB4D0]',
  'bg-[#7E9BBD] hover:bg-[#6688B0]',
  'bg-[#4E74A0] hover:bg-[#3F638E]',
  'bg-[#2C5582] hover:bg-[#244A75]',
] as const;

function SegmentBar({
  segment,
  isExpanded,
  activeId,
  onSelect,
}: {
  segment: TenureSegment;
  isExpanded: boolean;
  activeId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const isSelected = activeId === segment.item.id;
  const toneClass = segment.isCurrent
    ? 'bg-[#14243A] hover:bg-[#244A75]'
    : (SEGMENT_TONES[segment.toneIndex] ?? SEGMENT_TONES[0]);

  return (
    <RadixTooltip.Root
      open={isSelected ? true : undefined}
      onOpenChange={(open) => {
        if (!open && isSelected) onSelect(null);
      }}
    >
      <RadixTooltip.Trigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(isSelected ? null : segment.item.id);
          }}
          style={{ width: `${segment.widthPercent}%` }}
          aria-label={`${segment.item.role} at ${segment.item.company}, ${formatMonthLabel(segment.item.startMonth)} to ${formatMonthLabel(segment.item.endMonth)}, ${segment.durationText}`}
          className={cn(
            'relative block shrink-0 cursor-pointer rounded-[3px] transition-all duration-100 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
            isExpanded ? 'h-3.5' : 'h-2',
            toneClass,
            isSelected && 'ring-2 ring-primary/40 ring-offset-1'
          )}
        />
      </RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side="top"
          sideOffset={6}
          className="z-50 max-w-64 rounded-[10px] border border-border bg-surface px-3 py-2 text-xs text-ink shadow-lg"
        >
          <div className="font-semibold text-ink">{segment.item.company}</div>
          <div className="mt-0.5 text-ink-secondary">{segment.item.role}</div>
          <div className="mt-1 flex items-center justify-between gap-3 border-t border-border/70 pt-1 text-[11px] tabular-nums text-ink-secondary">
            <span>
              {formatMonthLabel(segment.item.startMonth)} –{' '}
              {formatMonthLabel(segment.item.endMonth)}
            </span>
            <span className="font-medium text-ink">{segment.durationText}</span>
          </div>
          <RadixTooltip.Arrow className="fill-surface stroke-border" />
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}

/**
 * TalentTap signature visual: proportional career timeline showing each job
 * sized by duration so tenure patterns and transitions are clear at a glance.
 * Includes full screen-reader text equivalent and keyboard/touch inspection.
 */
export function CareerTimeline({
  workHistory,
  variant = 'compact',
  className,
}: CareerTimelineProps) {
  const summary = buildTenureSummary(workHistory);
  const [activeSegmentId, setActiveSegmentId] = useState<string | null>(null);

  if (summary.segments.length === 0) {
    return (
      <div className={cn('flex flex-col gap-1', className)}>
        <div
          className={cn(
            'flex items-center gap-1.5 rounded-[4px] border border-dashed border-border-strong bg-surface-subtle px-2 text-ink-secondary',
            variant === 'compact' ? 'h-5 text-[11px]' : 'h-8 text-xs'
          )}
        >
          <Briefcase className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">Fresher · No prior roles</span>
        </div>
        <span className="sr-only">{summary.screenReaderText}</span>
      </div>
    );
  }

  const isExpanded = variant === 'expanded';
  const activeSegment = summary.segments.find((s) => s.item.id === activeSegmentId) ?? null;

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <RadixTooltip.Provider delayDuration={120}>
        <fieldset
          className={cn(
            'm-0 flex w-full items-center gap-[3px] border-0 p-0',
            isExpanded ? 'min-w-[180px]' : 'min-w-[116px] max-w-[168px]'
          )}
        >
          <legend className="sr-only">Career tenure timeline</legend>
          {summary.segments.map((segment) => (
            <SegmentBar
              key={segment.item.id}
              segment={segment}
              isExpanded={isExpanded}
              activeId={activeSegmentId}
              onSelect={setActiveSegmentId}
            />
          ))}
        </fieldset>
      </RadixTooltip.Provider>

      <div className="flex items-center justify-between gap-2 text-[11px] leading-tight text-ink-secondary tabular-nums">
        <span className="truncate">{summary.shortLabel}</span>
        {isExpanded ? <span className="shrink-0 text-ink-muted">Oldest → Current</span> : null}
      </div>

      {isExpanded && activeSegment ? (
        <div className="mt-1 rounded-[8px] border border-border bg-surface-subtle px-2.5 py-1.5 text-xs">
          <div className="font-medium text-ink">{activeSegment.item.company}</div>
          <div className="text-ink-secondary">
            {activeSegment.item.role} · {formatMonthLabel(activeSegment.item.startMonth)} –{' '}
            {formatMonthLabel(activeSegment.item.endMonth)} ({activeSegment.durationText})
          </div>
        </div>
      ) : null}

      <span className="sr-only">{summary.screenReaderText}</span>
    </div>
  );
}
