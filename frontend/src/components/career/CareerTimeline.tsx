import { Sparkles } from 'lucide-react';
import { Tooltip as RadixTooltip } from 'radix-ui';
import { useState } from 'react';
import type { WorkHistoryItem } from '@/domain/models';
import { buildTenureSummary, formatMonthLabel, type TenureSegment } from '@/domain/tenure';
import { cn, getInitials } from '@/lib/utils';

export interface CareerTimelineProps {
  workHistory: readonly WorkHistoryItem[];
  variant?: 'compact' | 'expanded';
  className?: string;
}

/**
 * Cozy water-crystal capsule tones from earliest stint (soft sky-mist glass)
 * to most recent prior stint (serene sapphire glass), while the current role
 * shimmers with a warm sapphire-to-champagne liquid rim and beacon pearl.
 */
const CAPSULE_STYLES = [
  'border-white/80 bg-gradient-to-r from-[#A5C4E8]/75 via-[#BBD5F2]/65 to-[#8FB3DE]/78 text-[#102642]',
  'border-white/80 bg-gradient-to-r from-[#7AA4D6]/82 via-[#92B8E4]/72 to-[#6491C8]/84 text-[#0D213B]',
  'border-white/75 bg-gradient-to-r from-[#4E80B8]/86 via-[#6796CB]/78 to-[#3D6FA8]/88 text-white',
  'border-white/70 bg-gradient-to-r from-[#2D5C92]/90 via-[#4274AB]/84 to-[#224A7A]/92 text-white',
] as const;

function JourneyNode({
  segment,
  isExpanded,
  isLast,
  activeId,
  onSelect,
}: {
  segment: TenureSegment;
  isExpanded: boolean;
  isLast: boolean;
  activeId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const isSelected = activeId === segment.item.id;
  const capsuleClass = segment.isCurrent
    ? 'border-[#F3D89A]/85 bg-gradient-to-r from-[#224975]/92 via-[#2F6198]/88 to-[#275182]/94 text-white shadow-[0_3px_10px_-3px_rgba(24,58,98,0.45),inset_0_1px_0_rgba(255,255,255,0.45)]'
    : cn(
        CAPSULE_STYLES[segment.toneIndex] ?? CAPSULE_STYLES[0],
        'shadow-[0_2px_8px_-3px_rgba(16,42,76,0.28),inset_0_1px_0_rgba(255,255,255,0.72)]'
      );

  const showCompanyChip = isExpanded && segment.widthPercent >= 22;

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
            'group/node relative flex shrink-0 cursor-pointer items-center justify-between overflow-hidden rounded-full border backdrop-blur-md transition-all duration-200 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
            isExpanded
              ? 'h-6.5 px-2 hover:-translate-y-0.5 hover:brightness-105'
              : 'h-3 px-1 hover:scale-y-125 hover:brightness-105',
            capsuleClass,
            isSelected && 'z-10 ring-2 ring-[#D4A12A]/60 ring-offset-1 ring-offset-transparent'
          )}
        >
          {/* Specular water-droplet sheen along upper edge */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-1 top-[1px] h-[42%] rounded-full bg-gradient-to-b from-white/55 to-transparent"
          />

          {/* Leading milestone pearl */}
          <span
            aria-hidden="true"
            className={cn(
              'relative z-10 shrink-0 rounded-full',
              isExpanded ? 'h-1.5 w-1.5' : 'h-1 w-1',
              segment.isCurrent ? 'bg-[#F5CE74]' : 'bg-white/85'
            )}
          />

          {/* Optional cozy monogram/company hint inside expanded segments */}
          {showCompanyChip ? (
            <span className="relative z-10 mx-1 truncate text-[10px] font-semibold tracking-tight">
              {segment.widthPercent >= 36
                ? segment.item.company
                : getInitials(segment.item.company)}
            </span>
          ) : null}

          {/* Trailing glowing pearl beacon on current role */}
          {isLast && segment.isCurrent ? (
            <span
              aria-hidden="true"
              className={cn(
                'relative z-10 shrink-0 rounded-full bg-[#FFE39A] shadow-[0_0_6px_1px_rgba(245,196,81,0.9)]',
                isExpanded ? 'h-2 w-2' : 'h-1.5 w-1.5'
              )}
            />
          ) : (
            <span aria-hidden="true" className="w-0.5 shrink-0" />
          )}
        </button>
      </RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side="top"
          sideOffset={8}
          className="glass-surface glass-surface-strong z-50 max-w-64 rounded-[16px] px-3.5 py-2.5 text-xs text-ink"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-ink">{segment.item.company}</span>
            {segment.isCurrent ? (
              <span className="rounded-full border border-[#EAD39C]/80 bg-gold-soft/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#8A6108]">
                Current
              </span>
            ) : null}
          </div>
          <div className="mt-0.5 text-ink-secondary">{segment.item.role}</div>
          <div className="mt-1.5 flex items-center justify-between gap-3 border-t border-white/55 pt-1.5 text-[11px] tabular-nums text-ink-secondary">
            <span>
              {formatMonthLabel(segment.item.startMonth)} –{' '}
              {formatMonthLabel(segment.item.endMonth)}
            </span>
            <span className="font-semibold text-ink">{segment.durationText}</span>
          </div>
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}

/**
 * TalentTap signature visual: a proportional Liquid Pearl-Thread Career Journey.
 * Replaces rigid bars with sculpted water-crystal capsules linked on a delicate
 * frosted glass filament, with a glowing champagne-pearl beacon on the current role.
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
            'crystal-well inline-flex items-center gap-1.5 rounded-full px-2.5 text-ink-secondary',
            variant === 'compact' ? 'h-6 text-[11px]' : 'h-8 px-3 text-xs'
          )}
        >
          <Sparkles className="h-3 w-3 shrink-0 text-[#B88920]" aria-hidden="true" />
          <span className="truncate font-medium">Fresher · Starting journey</span>
        </div>
        <span className="sr-only">{summary.screenReaderText}</span>
      </div>
    );
  }

  const isExpanded = variant === 'expanded';
  const activeSegment = summary.segments.find((s) => s.item.id === activeSegmentId) ?? null;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <RadixTooltip.Provider delayDuration={110}>
        <fieldset
          className={cn(
            'relative m-0 flex w-full items-center gap-1 border-0 p-0',
            isExpanded ? 'min-w-[190px] py-1' : 'min-w-[122px] max-w-[172px] py-0.5'
          )}
        >
          <legend className="sr-only">Career tenure journey</legend>
          {/* Delicate luminous filament connecting career stints */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-1 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-gradient-to-r from-white/55 via-[#8EB2DC]/55 to-[#E5BE62]/65"
          />
          {summary.segments.map((segment, idx) => (
            <JourneyNode
              key={segment.item.id}
              segment={segment}
              isExpanded={isExpanded}
              isLast={idx === summary.segments.length - 1}
              activeId={activeSegmentId}
              onSelect={setActiveSegmentId}
            />
          ))}
        </fieldset>
      </RadixTooltip.Provider>

      <div className="flex items-center justify-between gap-2 text-[11px] leading-tight text-ink-secondary tabular-nums">
        <span className="truncate">{summary.shortLabel}</span>
        {isExpanded ? <span className="shrink-0 text-ink-muted">Earliest → Current</span> : null}
      </div>

      {isExpanded && activeSegment ? (
        <div className="crystal-well mt-0.5 rounded-[14px] px-3 py-2 text-xs">
          <div className="font-semibold text-ink">{activeSegment.item.company}</div>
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
