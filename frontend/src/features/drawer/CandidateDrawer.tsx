import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  Calendar,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  GitCompareArrows,
  Mail,
  MapPin,
  Pause,
  Phone,
  RefreshCw,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, type PanInfo, useReducedMotion } from 'motion/react';
import { Dialog as RadixDialog } from 'radix-ui';
import { useEffect, useRef, useState, ViewTransition } from 'react';
import { CareerTimeline } from '@/components/career/CareerTimeline';
import { Button } from '@/components/ui/Button';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Activity, EnrichedApplication } from '@/domain/models';
import { formatCtcLpa, formatExperience, formatNoticePeriod } from '@/domain/selectors';
import { formatDurationMonths, formatMonthLabel } from '@/domain/tenure';
import { useMediaQuery } from '@/lib/useMediaQuery';
import {
  cn,
  formatDateTime,
  formatShortDate,
  getInitials,
  maskEmail,
  maskPhone,
} from '@/lib/utils';
import { useUiStore } from '@/state/uiStore';

export interface CandidateDrawerProps {
  item: EnrichedApplication | null;
  activities: Activity[];
  hasPrev: boolean;
  hasNext: boolean;
  currentIndex: number;
  totalCount: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onShortlist: (item: EnrichedApplication) => void;
  onHold: (item: EnrichedApplication) => void;
  onReject: (item: EnrichedApplication) => void;
  onSchedule: (item: EnrichedApplication) => void;
  onSaveNote: (applicationId: string, content: string) => Promise<void>;
}

type NoteSaveState = 'idle' | 'saving' | 'saved' | 'error';

export function CandidateDrawer({
  item,
  activities,
  hasPrev,
  hasNext,
  currentIndex,
  totalCount,
  onClose,
  onPrev,
  onNext,
  onShortlist,
  onHold,
  onReject,
  onSchedule,
  onSaveNote,
}: CandidateDrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const isMobile = useMediaQuery('(max-width: 767px)');
  const hideSensitiveDetails = useUiStore((s) => s.hideSensitiveDetails);
  const compareIds = useUiStore((s) => s.compareIds);
  const toggleCompareId = useUiStore((s) => s.toggleCompareId);

  const [noteText, setNoteText] = useState(item?.note?.content ?? '');
  const [noteStatus, setNoteStatus] = useState<NoteSaveState>('idle');
  const [noteError, setNoteError] = useState<string | null>(null);
  const lastSavedNoteRef = useRef<string>(item?.note?.content ?? '');
  const activeAppIdRef = useRef<string | null>(item?.application.id ?? null);

  // Sync draft note ONLY when switching to a different candidate (not when our own autosave refetches)
  const currentAppId = item?.application.id ?? null;
  const serverNoteContent = item?.note?.content ?? '';
  useEffect(() => {
    if (activeAppIdRef.current !== currentAppId) {
      activeAppIdRef.current = currentAppId;
      setNoteText(serverNoteContent);
      lastSavedNoteRef.current = serverNoteContent;
      setNoteStatus('idle');
      setNoteError(null);
    }
  }, [currentAppId, serverNoteContent]);

  // Debounced autosave
  useEffect(() => {
    if (!item) return;
    if (noteText === lastSavedNoteRef.current) return;

    const appId = item.application.id;
    setNoteStatus('saving');
    setNoteError(null);

    const timer = window.setTimeout(async () => {
      try {
        await onSaveNote(appId, noteText);
        if (activeAppIdRef.current === appId) {
          lastSavedNoteRef.current = noteText;
          setNoteStatus('saved');
        }
      } catch (err) {
        if (activeAppIdRef.current === appId) {
          setNoteStatus('error');
          setNoteError(err instanceof Error ? err.message : 'Note could not be saved. Try again.');
        }
      }
    }, 550);

    return () => window.clearTimeout(timer);
  }, [noteText, item, onSaveNote]);

  const handleRetryNote = async () => {
    if (!item) return;
    setNoteStatus('saving');
    setNoteError(null);
    try {
      await onSaveNote(item.application.id, noteText);
      lastSavedNoteRef.current = noteText;
      setNoteStatus('saved');
    } catch (err) {
      setNoteStatus('error');
      setNoteError(err instanceof Error ? err.message : 'Note could not be saved.');
    }
  };

  const handleMobileDragEnd = (_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 420) {
      onClose();
    }
  };

  const isComparing = item ? compareIds.includes(item.application.id) : false;

  const drawerInner = item ? (
    <div className="flex h-full flex-col overflow-hidden bg-transparent">
      {/* Liquid Glass Sticky Drawer Header */}
      <div className="sticky top-0 z-20 p-3.5 pb-0">
        <GlassSurface intensity="strong" refraction className="rounded-[20px] px-4.5 py-3.5">
          {/* Mobile drag handle */}
          <div className="mb-2 flex justify-center md:hidden" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-border-strong" />
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-sm font-semibold text-ink shadow-2xs"
              >
                {getInitials(item.candidate.fullName)}
              </div>
              <div className="min-w-0">
                <RadixDialog.Title className="truncate text-base font-semibold tracking-tight text-ink">
                  {item.candidate.fullName}
                </RadixDialog.Title>
                <RadixDialog.Description className="truncate text-xs text-ink-secondary">
                  {item.candidate.designation} · {item.candidate.currentCompany}
                </RadixDialog.Description>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <span className="mr-1 hidden text-[11px] font-medium text-ink-secondary tabular-nums sm:inline">
                {currentIndex + 1} / {totalCount}
              </span>
              <Button
                variant="tactile"
                size="iconSm"
                disabled={!hasPrev}
                onClick={onPrev}
                aria-label="Previous candidate"
                title="Previous candidate"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                variant="tactile"
                size="iconSm"
                disabled={!hasNext}
                onClick={onNext}
                aria-label="Next candidate"
                title="Next candidate"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <RadixDialog.Close asChild>
                <Button variant="ghost" size="iconSm" aria-label="Close candidate details">
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </RadixDialog.Close>
            </div>
          </div>

          {/* Decision action row inside header */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/75 pt-2.5">
            <StatusBadge status={item.application.status} size="md" />
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant={item.application.status === 'shortlisted' ? 'subtle' : 'shortlist'}
                size="xs"
                onClick={() => onShortlist(item)}
              >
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
          </div>
        </GlassSurface>
      </div>

      {/* Solid high-contrast scrollable drawer body wrapped in React 19.3 ViewTransition */}
      <div className="thin-scrollbar flex-1 overflow-y-auto px-5 pt-4 pb-8">
        <ViewTransition name="candidate-detail">
          <div key={item.application.id} className="flex flex-col gap-5">
            {/* Context Alerts: Duplicate applicant, Referral, Follow-up, Rejection, or Scheduled Interview */}
            <div className="flex flex-col gap-2">
              {item.duplicateCount > 0 ? (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-[10px] border border-status-hold-border bg-status-hold-bg px-3.5 py-2.5 text-xs text-status-hold-fg"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <span className="font-semibold">Duplicate applicant detected.</span> Also
                    applied to: {item.duplicateJobTitles.join(', ')}. Coordinate decisions across
                    openings.
                  </div>
                </div>
              ) : null}

              {item.application.source === 'TimeTappers Referral' &&
              item.application.referrerName ? (
                <div className="flex items-center gap-2 rounded-[10px] border border-primary-border bg-primary-soft px-3.5 py-2 text-xs text-primary">
                  <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    <span className="font-semibold">TimeTappers referral</span> — referred by{' '}
                    <span className="font-semibold">{item.application.referrerName}</span>
                  </span>
                </div>
              ) : null}

              {item.application.status === 'scheduled' && item.latestInterview ? (
                <div className="rounded-[10px] border border-status-scheduled-border bg-status-scheduled-bg px-3.5 py-2.5 text-xs text-status-scheduled-fg">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {item.latestInterview.round} · {item.latestInterview.date} at{' '}
                      {item.latestInterview.time}
                    </span>
                  </div>
                  <p className="mt-0.5 text-ink-secondary">
                    {item.latestInterview.mode} with {item.latestInterview.interviewer} (
                    {item.latestInterview.timezone})
                  </p>
                </div>
              ) : null}

              {item.application.status === 'on_hold' && item.application.followUpDate ? (
                <div className="flex items-center gap-2 rounded-[10px] border border-status-hold-border bg-status-hold-bg px-3.5 py-2 text-xs text-status-hold-fg">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Follow-up scheduled for{' '}
                    <span className="font-semibold tabular-nums">
                      {formatShortDate(item.application.followUpDate)}
                    </span>
                  </span>
                </div>
              ) : null}

              {item.application.status === 'rejected' && item.application.rejectionReason ? (
                <div className="rounded-[10px] border border-status-rejected-border bg-status-rejected-bg px-3.5 py-2 text-xs text-status-rejected-fg">
                  <span className="font-semibold">Rejection reason:</span>{' '}
                  {item.application.rejectionReason}
                  {item.application.rejectionNote ? ` — ${item.application.rejectionNote}` : ''}
                </div>
              ) : null}
            </div>

            {/* Key Decision Snapshot Grid */}
            <section aria-label="Compensation and availability">
              <h2 className="mb-2 text-xs font-semibold tracking-wide text-ink-secondary uppercase">
                Snapshot
              </h2>
              <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <SpotlightCard tone="subtle" className="rounded-[12px] p-2.5">
                  <dt className="text-[11px] font-medium text-ink-secondary">Experience</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                    {formatExperience(item.candidate.totalExperienceYears)}
                  </dd>
                </SpotlightCard>
                <SpotlightCard tone="subtle" className="rounded-[12px] p-2.5">
                  <dt className="text-[11px] font-medium text-ink-secondary">Current CTC</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                    {hideSensitiveDetails ? 'Hidden' : formatCtcLpa(item.candidate.currentCtcLpa)}
                  </dd>
                </SpotlightCard>
                <SpotlightCard tone="subtle" className="rounded-[12px] p-2.5">
                  <dt className="text-[11px] font-medium text-ink-secondary">Expected CTC</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                    {hideSensitiveDetails ? (
                      'Hidden'
                    ) : (
                      <>
                        {formatCtcLpa(item.candidate.expectedCtcLpa)}
                        {item.hikePercent !== null ? (
                          <span className="ml-1 text-xs font-medium text-primary">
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
                </SpotlightCard>
                <SpotlightCard tone="subtle" className="rounded-[12px] p-2.5">
                  <dt className="text-[11px] font-medium text-ink-secondary">Notice period</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                    {formatNoticePeriod(item.candidate.noticePeriodDays)}
                  </dd>
                </SpotlightCard>
              </dl>
            </section>

            {/* Contact & Links */}
            <section aria-label="Contact and links">
              <div className="crystal-well flex flex-wrap items-center justify-between gap-2 rounded-[16px] p-3.5 text-xs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-ink-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                    <span className="text-ink">{item.candidate.location}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                    <span>
                      {hideSensitiveDetails
                        ? maskEmail(item.candidate.email)
                        : item.candidate.email}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Phone className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                    <span>
                      {hideSensitiveDetails
                        ? maskPhone(item.candidate.phone)
                        : item.candidate.phone}
                    </span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <a
                    href={item.candidate.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-[10px] border border-white/75 bg-white/34 px-2.5 py-1 text-xs font-medium text-ink shadow-2xs backdrop-blur-sm transition-colors hover:border-primary hover:bg-white/60 hover:text-primary"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resume</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  {item.candidate.portfolioUrl ? (
                    <a
                      href={item.candidate.portfolioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-[10px] border border-white/75 bg-white/34 px-2.5 py-1 text-xs font-medium text-ink shadow-2xs backdrop-blur-sm transition-colors hover:border-primary hover:bg-white/60 hover:text-primary"
                    >
                      <span>Portfolio</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : null}
                  <Button
                    variant={isComparing ? 'primary' : 'tactile'}
                    size="xs"
                    onClick={() => toggleCompareId(item.application.id)}
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isComparing ? 'In Compare' : 'Compare'}</span>
                  </Button>
                </div>
              </div>
            </section>

            {/* Reason for Change */}
            <section aria-label="Reason for change">
              <h2 className="mb-1.5 text-xs font-semibold tracking-wide text-ink-secondary uppercase">
                Reason for change
              </h2>
              <p className="crystal-well rounded-[16px] px-4 py-3 text-[13px] leading-relaxed text-ink">
                {item.candidate.reasonForChange}
              </p>
            </section>

            {/* Skills */}
            <section aria-label="Skills">
              <h2 className="mb-1.5 text-xs font-semibold tracking-wide text-ink-secondary uppercase">
                Skills
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {item.candidate.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-white/75 bg-white/34 px-3 py-1 text-xs font-medium text-ink shadow-2xs backdrop-blur-sm"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>

            {/* Signature Expanded Career Timeline & Full Work History */}
            <section aria-label="Career timeline and work history">
              <h2 className="mb-2 text-xs font-semibold tracking-wide text-ink-secondary uppercase">
                Career timeline
              </h2>
              <div className="crystal-well rounded-[18px] p-4">
                <CareerTimeline workHistory={item.candidate.workHistory} variant="expanded" />

                {item.candidate.workHistory.length > 0 ? (
                  <ol className="mt-4 flex flex-col gap-3 border-t border-border/75 pt-3.5">
                    {[...item.candidate.workHistory].reverse().map((role) => (
                      <li key={role.id} className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] border border-white/70 bg-white/38 text-ink-secondary">
                            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-ink">{role.role}</div>
                            <div className="text-xs text-ink-secondary">
                              {role.company}
                              {role.location ? ` · ${role.location}` : ''}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right text-xs tabular-nums">
                          <div className="font-medium text-ink">
                            {formatDurationMonths(role.durationMonths)}
                          </div>
                          <div className="text-[11px] text-ink-secondary">
                            {formatMonthLabel(role.startMonth)} – {formatMonthLabel(role.endMonth)}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : null}
              </div>
            </section>

            {/* Autosaving Recruiter Notes */}
            <section aria-label="Recruiter notes">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="candidate-notes-textarea"
                  className="text-xs font-semibold tracking-wide text-ink-secondary uppercase"
                >
                  Recruiter notes
                </label>
                <div className="flex items-center gap-2 text-xs" aria-live="polite">
                  {noteStatus === 'saving' ? (
                    <span className="text-ink-secondary">Saving…</span>
                  ) : noteStatus === 'saved' ? (
                    <span className="font-medium text-status-shortlisted-fg">Saved</span>
                  ) : noteStatus === 'error' ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-status-rejected-fg">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{noteError ?? 'Failed to save'}</span>
                      <button
                        type="button"
                        onClick={() => void handleRetryNote()}
                        className="inline-flex cursor-pointer items-center gap-1 underline hover:no-underline"
                      >
                        <RefreshCw className="h-3 w-3" aria-hidden="true" />
                        Retry
                      </button>
                    </span>
                  ) : item.note?.updatedAt ? (
                    <span className="text-[11px] text-ink-muted tabular-nums">
                      Updated {formatDateTime(item.note.updatedAt)}
                    </span>
                  ) : null}
                </div>
              </div>
              <textarea
                id="candidate-notes-textarea"
                rows={3}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add structured observations, interview focus areas, or follow-up questions. Notes autosave."
                className="crystal-well w-full rounded-[14px] px-3.5 py-2.5 text-[13px] leading-relaxed text-ink placeholder:text-ink-muted transition-colors focus:border-primary focus:bg-white/60 focus:outline-none"
              />
            </section>

            {/* Activity Timeline */}
            <section aria-label="Activity timeline">
              <h2 className="mb-2 text-xs font-semibold tracking-wide text-ink-secondary uppercase">
                Activity
              </h2>
              {activities.length === 0 ? (
                <p className="text-xs text-ink-secondary">No activity recorded yet.</p>
              ) : (
                <ol className="relative ml-2 flex flex-col gap-3 border-l border-border pl-4">
                  {activities.map((act) => (
                    <li key={act.id} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-surface bg-primary"
                      />
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[13px] font-medium text-ink">{act.summary}</span>
                        <span className="shrink-0 text-[11px] text-ink-muted tabular-nums">
                          {formatDateTime(act.createdAt)}
                        </span>
                      </div>
                      {act.detail ? (
                        <p className="mt-0.5 text-xs text-ink-secondary">{act.detail}</p>
                      ) : null}
                      <p className="mt-0.5 text-[11px] text-ink-muted">by {act.actor}</p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </ViewTransition>
      </div>
    </div>
  ) : null;

  return (
    <RadixDialog.Root open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <AnimatePresence>
        {item ? (
          <RadixDialog.Portal forceMount>
            <RadixDialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
                className="fixed inset-0 z-40 bg-ink/22 backdrop-blur-[1.5px]"
              />
            </RadixDialog.Overlay>

            <RadixDialog.Content
              asChild
              onPointerDownOutside={(e) => {
                const target = e.target as HTMLElement | null;
                if (target?.closest('[data-sonner-toaster]')) {
                  e.preventDefault();
                }
              }}
              onInteractOutside={(e) => {
                const target = e.target as HTMLElement | null;
                if (target?.closest('[data-sonner-toaster]')) {
                  e.preventDefault();
                }
              }}
              onOpenAutoFocus={(e) => {
                // Keep focus clean on the dialog container rather than jumping deep into the scroll body
                e.preventDefault();
                (e.currentTarget as HTMLElement).focus();
              }}
            >
              <motion.div
                tabIndex={-1}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : isMobile
                      ? { opacity: 1, y: 28 }
                      : { opacity: 0.94, x: 24 }
                }
                animate={{ opacity: 1, x: 0, y: 0 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : isMobile
                      ? { opacity: 0.5, y: 36 }
                      : { opacity: 0, x: 24 }
                }
                transition={{
                  type: 'spring',
                  stiffness: 520,
                  damping: 40,
                  mass: 0.78,
                }}
                drag={prefersReducedMotion || !isMobile ? false : 'y'}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.3 }}
                onDragEnd={handleMobileDragEnd}
                className={cn(
                  'glass-surface glass-surface-strong fixed z-50 flex flex-col overflow-hidden focus:outline-none',
                  // Phone: smooth draggable crystal bottom sheet
                  'inset-x-0 bottom-0 h-[92dvh] rounded-t-[28px]',
                  // Desktop/Tablet: sculptural crystal slide-over panel
                  'md:inset-y-3 md:right-3 md:left-auto md:h-auto md:w-[590px] md:max-w-[calc(100vw-24px)] md:rounded-[26px]'
                )}
              >
                {drawerInner}
              </motion.div>
            </RadixDialog.Content>
          </RadixDialog.Portal>
        ) : null}
      </AnimatePresence>
    </RadixDialog.Root>
  );
}
