import { AlertTriangle, CalendarClock, Check, MapPin, Pause, UserCheck, X } from 'lucide-react';
import { motion, type PanInfo, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { CareerTimeline } from '@/components/career/CareerTimeline';
import { AnimatedList, AnimatedListItem } from '@/components/ui/AnimatedList';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { EnrichedApplication } from '@/domain/models';
import { formatCtcLpa, formatExperience, formatNoticePeriod } from '@/domain/selectors';
import { getInitials } from '@/lib/utils';
import { useUiStore } from '@/state/uiStore';

export interface MobileCandidateListProps {
  items: EnrichedApplication[];
  onOpenCandidate: (applicationId: string) => void;
  onShortlist: (item: EnrichedApplication) => void;
  onHold: (item: EnrichedApplication) => void;
  onReject: (item: EnrichedApplication) => void;
  onSchedule: (item: EnrichedApplication) => void;
}

function SwipeableCandidateCard({
  item,
  index,
  onOpenCandidate,
  onShortlist,
  onHold,
  onReject,
  onSchedule,
}: {
  item: EnrichedApplication;
  index: number;
  onOpenCandidate: (applicationId: string) => void;
  onShortlist: (item: EnrichedApplication) => void;
  onHold: (item: EnrichedApplication) => void;
  onReject: (item: EnrichedApplication) => void;
  onSchedule: (item: EnrichedApplication) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const hideSensitiveDetails = useUiStore((s) => s.hideSensitiveDetails);
  const dragX = useMotionValue(0);
  const shortlistOpacity = useTransform(dragX, [0, 18, 72], [0, 0.35, 1]);
  const holdOpacity = useTransform(dragX, [-72, -18, 0], [1, 0.35, 0]);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > 84) {
      onShortlist(item);
    } else if (info.offset.x < -84) {
      onHold(item);
    }
  };

  return (
    <AnimatedListItem index={index} className="relative overflow-hidden rounded-[20px]">
      {/* Swipe hint backdrop — invisible at rest so translucent crystal cards stay crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-between rounded-[20px] px-5 text-xs font-semibold"
      >
        <motion.div
          style={{ opacity: shortlistOpacity }}
          className="flex items-center gap-1.5 text-status-shortlisted-fg"
        >
          <Check className="h-4 w-4" />
          <span>Shortlist</span>
        </motion.div>
        <motion.div
          style={{ opacity: holdOpacity }}
          className="flex items-center gap-1.5 text-status-hold-fg"
        >
          <span>Hold</span>
          <Pause className="h-4 w-4" />
        </motion.div>
      </div>

      <motion.article
        style={{ x: dragX }}
        drag={prefersReducedMotion ? false : 'x'}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.28}
        onDragEnd={handleDragEnd}
        className="surface-content gold-spotlight relative rounded-[20px] p-4"
      >
        <button
          type="button"
          onClick={() => onOpenCandidate(item.application.id)}
          className="block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-subtle text-xs font-semibold text-ink"
              >
                {getInitials(item.candidate.fullName)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate text-sm font-semibold text-ink">
                    {item.candidate.fullName}
                  </h3>
                  {item.duplicateCount > 0 ? (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-[5px] border border-status-hold-border bg-status-hold-bg px-1 py-0.5 text-[10px] font-semibold text-status-hold-fg">
                      <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Dup</span>
                    </span>
                  ) : null}
                </div>
                <p className="truncate text-xs text-ink-secondary">
                  {item.candidate.designation} · {item.candidate.currentCompany}
                </p>
              </div>
            </div>
            <StatusBadge status={item.application.status} />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary tabular-nums">
            <span className="font-medium text-ink">
              {formatExperience(item.candidate.totalExperienceYears)}
            </span>
            <span>
              {hideSensitiveDetails ? 'CTC hidden' : formatCtcLpa(item.candidate.currentCtcLpa)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {item.candidate.location}
            </span>
            <span>{formatNoticePeriod(item.candidate.noticePeriodDays)}</span>
          </div>

          {item.application.source === 'TimeTappers Referral' && item.application.referrerName ? (
            <div className="mt-2 inline-flex items-center gap-1 rounded-[5px] bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">
              <UserCheck className="h-3 w-3" aria-hidden="true" />
              <span>Referred by {item.application.referrerName}</span>
            </div>
          ) : null}

          <div className="mt-3">
            <CareerTimeline workHistory={item.candidate.workHistory} variant="compact" />
          </div>
        </button>

        {/* Always-reachable tactile action buttons (keyboard & touch alternative to swipe) */}
        <div className="mt-3 grid grid-cols-4 gap-1 border-t border-border/75 pt-2.5">
          <Button
            variant="shortlist"
            size="xs"
            className="gap-1 px-1 text-[11px]"
            onClick={() => onShortlist(item)}
            aria-label={`Shortlist ${item.candidate.fullName}`}
          >
            <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Shortlist</span>
          </Button>
          <Button
            variant="hold"
            size="xs"
            className="gap-1 px-1 text-[11px]"
            onClick={() => onHold(item)}
            aria-label={`Hold ${item.candidate.fullName}`}
          >
            <Pause className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Hold</span>
          </Button>
          <Button
            variant="tactile"
            size="xs"
            className="gap-1 px-1 text-[11px]"
            onClick={() => onSchedule(item)}
            aria-label={`Schedule interview for ${item.candidate.fullName}`}
          >
            <CalendarClock className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
            <span>Schedule</span>
          </Button>
          <Button
            variant="danger"
            size="xs"
            className="gap-1 px-1 text-[11px]"
            onClick={() => onReject(item)}
            aria-label={`Reject ${item.candidate.fullName}`}
          >
            <X className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Reject</span>
          </Button>
        </div>
      </motion.article>
    </AnimatedListItem>
  );
}

export function MobileCandidateList({
  items,
  onOpenCandidate,
  onShortlist,
  onHold,
  onReject,
  onSchedule,
}: MobileCandidateListProps) {
  return (
    <div className="flex flex-col gap-2.5 pb-20">
      <p className="px-0.5 text-[11px] text-ink-secondary">
        Tip: swipe right to Shortlist, left to Hold, or use the action buttons below each card.
      </p>
      <AnimatedList className="gap-2.5">
        {items.map((item, idx) => (
          <SwipeableCandidateCard
            key={item.application.id}
            item={item}
            index={idx}
            onOpenCandidate={onOpenCandidate}
            onShortlist={onShortlist}
            onHold={onHold}
            onReject={onReject}
            onSchedule={onSchedule}
          />
        ))}
      </AnimatedList>
    </div>
  );
}
