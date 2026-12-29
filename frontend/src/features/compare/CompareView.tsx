import {
  CalendarClock,
  Check,
  GitCompareArrows,
  Pause,
  Plus,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { CareerTimeline } from '@/components/career/CareerTimeline';
import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/Primitives';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { EnrichedApplication } from '@/domain/models';
import { formatCtcLpa, formatExperience, formatNoticePeriod } from '@/domain/selectors';
import { cn, getInitials } from '@/lib/utils';
import { useUiStore } from '@/state/uiStore';

export interface CompareViewProps {
  allItems: EnrichedApplication[];
  onOpenCandidate: (applicationId: string) => void;
  onShortlist: (item: EnrichedApplication) => void;
  onHold: (item: EnrichedApplication) => void;
  onReject: (item: EnrichedApplication) => void;
  onSchedule: (item: EnrichedApplication) => void;
}

/**
 * Lazy-loaded side-by-side comparison for 2 or 3 candidates,
 * highlighting shared skills, compensation vs band, and expanded career timelines.
 */
export function CompareView({
  allItems,
  onOpenCandidate,
  onShortlist,
  onHold,
  onReject,
  onSchedule,
}: CompareViewProps) {
  const compareIds = useUiStore((s) => s.compareIds);
  const toggleCompareId = useUiStore((s) => s.toggleCompareId);
  const removeCompareId = useUiStore((s) => s.removeCompareId);
  const clearCompareIds = useUiStore((s) => s.clearCompareIds);
  const hideSensitiveDetails = useUiStore((s) => s.hideSensitiveDetails);

  const selectedItems = compareIds
    .map((id) => allItems.find((item) => item.application.id === id))
    .filter((item): item is EnrichedApplication => Boolean(item));

  const availableToAdd = allItems.filter((item) => !compareIds.includes(item.application.id));

  // Identify shared skills across compared candidates
  const skillFrequency = new Map<string, number>();
  for (const item of selectedItems) {
    for (const skill of item.candidate.skills) {
      skillFrequency.set(skill, (skillFrequency.get(skill) ?? 0) + 1);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-ink">Compare candidates</h2>
          <p className="text-xs text-ink-secondary">
            Evaluate two or three candidates side by side on tenure, compensation, notice period,
            and skills.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedItems.length < 3 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="primary" size="sm">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add candidate ({selectedItems.length}/3)</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-72 w-64 overflow-y-auto">
                <DropdownMenuLabel>Pick a candidate to compare</DropdownMenuLabel>
                {availableToAdd.slice(0, 20).map((item) => (
                  <DropdownMenuItem
                    key={item.application.id}
                    onSelect={() => toggleCompareId(item.application.id)}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{item.candidate.fullName}</div>
                      <div className="truncate text-[11px] text-ink-secondary">
                        {item.candidate.currentCompany} ·{' '}
                        {formatExperience(item.candidate.totalExperienceYears)}
                      </div>
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}

          {selectedItems.length > 0 ? (
            <Button variant="ghost" size="sm" onClick={clearCompareIds}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </Button>
          ) : null}
        </div>
      </div>

      {selectedItems.length < 2 ? (
        <div className="surface-content flex flex-col items-center justify-center rounded-[14px] px-6 py-14 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-[12px] border border-primary-border bg-primary-soft text-primary">
            <GitCompareArrows className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-ink">
            {selectedItems.length === 0
              ? 'Select 2 or 3 candidates to compare'
              : `1 candidate selected (${selectedItems[0]?.candidate.fullName}) — add 1 more`}
          </h3>
          <p className="mt-1 max-w-md text-xs text-ink-secondary">
            Pick candidates using the Add candidate button above, from any candidate drawer, or by
            selecting 2–3 rows in the Applicants table.
          </p>
          {availableToAdd.length >= 2 && selectedItems.length === 0 ? (
            <Button
              variant="tactile"
              size="sm"
              className="mt-4"
              onClick={() => {
                const first = availableToAdd[0];
                const second = availableToAdd[1];
                if (first) toggleCompareId(first.application.id);
                if (second) toggleCompareId(second.application.id);
              }}
            >
              Compare top 2 candidates
            </Button>
          ) : null}
        </div>
      ) : (
        <div
          className={cn(
            'grid grid-cols-1 gap-4',
            selectedItems.length === 2 ? 'md:grid-cols-2' : 'lg:grid-cols-3'
          )}
        >
          {selectedItems.map((item) => (
            <SpotlightCard
              as="article"
              key={item.application.id}
              className="flex flex-col justify-between gap-4 rounded-[22px] p-5"
            >
              <div className="flex flex-col gap-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenCandidate(item.application.id)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                  >
                    <div
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface-subtle text-xs font-semibold text-ink"
                    >
                      {getInitials(item.candidate.fullName)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-ink hover:text-primary">
                        {item.candidate.fullName}
                      </h3>
                      <p className="truncate text-xs text-ink-secondary">
                        {item.candidate.designation} · {item.candidate.currentCompany}
                      </p>
                    </div>
                  </button>
                  <Button
                    variant="ghost"
                    size="iconSm"
                    onClick={() => removeCompareId(item.application.id)}
                    aria-label={`Remove ${item.candidate.fullName} from compare`}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.application.status} />
                  {item.application.source === 'TimeTappers Referral' &&
                  item.application.referrerName ? (
                    <span className="inline-flex items-center gap-1 rounded-[6px] bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">
                      <UserCheck className="h-3 w-3" aria-hidden="true" />
                      <span>Ref: {item.application.referrerName}</span>
                    </span>
                  ) : (
                    <span className="text-xs text-ink-secondary">{item.application.source}</span>
                  )}
                </div>

                {/* Structured metrics */}
                <dl className="grid grid-cols-2 gap-2.5 border-y border-border/75 py-3 text-xs">
                  <div>
                    <dt className="text-ink-secondary">Experience</dt>
                    <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                      {formatExperience(item.candidate.totalExperienceYears)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Notice period</dt>
                    <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                      {formatNoticePeriod(item.candidate.noticePeriodDays)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Current CTC</dt>
                    <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                      {hideSensitiveDetails ? 'Hidden' : formatCtcLpa(item.candidate.currentCtcLpa)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Expected CTC</dt>
                    <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                      {hideSensitiveDetails ? (
                        'Hidden'
                      ) : (
                        <>
                          {formatCtcLpa(item.candidate.expectedCtcLpa)}
                          {item.hikePercent !== null ? (
                            <span className="ml-1 text-primary">
                              (
                              {item.hikePercent >= 0
                                ? `+${item.hikePercent}%`
                                : `${item.hikePercent}%`}
                              )
                            </span>
                          ) : null}
                        </>
                      )}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-ink-secondary">Location</dt>
                    <dd className="mt-0.5 font-medium text-ink">{item.candidate.location}</dd>
                  </div>
                </dl>

                {/* Signature Career Timeline */}
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-ink-secondary uppercase">
                    Career timeline
                  </div>
                  <CareerTimeline workHistory={item.candidate.workHistory} variant="expanded" />
                </div>

                {/* Skills with overlap highlight */}
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-ink-secondary uppercase">
                    Skills
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {item.candidate.skills.map((skill) => {
                      const shared = (skillFrequency.get(skill) ?? 0) > 1;
                      return (
                        <span
                          key={skill}
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-[11px] font-medium shadow-2xs',
                            shared
                              ? 'border-primary-border bg-primary-soft/85 text-primary'
                              : 'border-white/85 bg-white/65 text-ink'
                          )}
                        >
                          {skill}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Reason for change */}
                <div>
                  <div className="mb-1 text-[11px] font-semibold tracking-wide text-ink-secondary uppercase">
                    Reason for change
                  </div>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {item.candidate.reasonForChange}
                  </p>
                </div>
              </div>

              {/* Direct actions */}
              <div className="grid grid-cols-4 gap-1.5 border-t border-border/75 pt-3">
                <Button variant="shortlist" size="xs" onClick={() => onShortlist(item)}>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Shortlist</span>
                </Button>
                <Button variant="hold" size="xs" onClick={() => onHold(item)}>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hold</span>
                </Button>
                <Button variant="primary" size="xs" onClick={() => onSchedule(item)}>
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Schedule</span>
                </Button>
                <Button variant="danger" size="xs" onClick={() => onReject(item)}>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reject</span>
                </Button>
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}
    </div>
  );
}

export default CompareView;
