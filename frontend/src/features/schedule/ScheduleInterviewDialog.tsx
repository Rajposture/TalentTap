import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CalendarCheck2, Info } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Dialog';
import {
  type EnrichedApplication,
  INTERVIEW_MODES,
  INTERVIEW_ROUNDS,
  INTERVIEWERS,
  TIMEZONES,
  type WorkspaceDataset,
} from '@/domain/models';
import { findInterviewClashes } from '@/domain/selectors';
import { type ScheduleInterviewInput, scheduleInterviewSchema } from '@/domain/validation';

export interface ScheduleInterviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: EnrichedApplication | null;
  dataset: WorkspaceDataset;
  loading?: boolean;
  onConfirm: (payload: {
    applicationId: string;
    date: string;
    time: string;
    durationMinutes: number;
    timezone: string;
    round: ScheduleInterviewInput['round'];
    mode: ScheduleInterviewInput['mode'];
    interviewer: string;
    messagePreview: string;
  }) => Promise<void>;
}

const DEFAULT_TIMEZONE = TIMEZONES[0];

export function ScheduleInterviewDialog({
  open,
  onOpenChange,
  item,
  dataset,
  loading = false,
  onConfirm,
}: ScheduleInterviewDialogProps) {
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<ScheduleInterviewInput>({
    resolver: zodResolver(scheduleInterviewSchema),
    defaultValues: {
      date: '2026-12-30',
      time: '11:00',
      durationMinutes: 45,
      timezone: DEFAULT_TIMEZONE,
      round: 'Technical Round',
      mode: 'Google Meet',
      interviewer: INTERVIEWERS[1],
      customNote: '',
    },
  });

  useEffect(() => {
    if (open && item) {
      const defaultInterviewer =
        item.job.department === 'Design'
          ? INTERVIEWERS[0]
          : item.job.department === 'Product'
            ? INTERVIEWERS[2]
            : INTERVIEWERS[1];
      const defaultRound =
        item.job.department === 'Design'
          ? 'Portfolio / Design Review'
          : item.job.department === 'Product'
            ? 'Hiring Manager'
            : 'Technical Round';

      reset({
        date: '2026-12-30',
        time: '11:00',
        durationMinutes: 45,
        timezone: DEFAULT_TIMEZONE,
        round: defaultRound,
        mode: 'Google Meet',
        interviewer: defaultInterviewer,
        customNote: '',
      });
    }
  }, [open, item, reset]);

  const date = watch('date');
  const time = watch('time');
  const durationMinutes = watch('durationMinutes');
  const timezone = watch('timezone');
  const round = watch('round');
  const mode = watch('mode');
  const interviewer = watch('interviewer');
  const customNote = watch('customNote');

  const clashes = useMemo(() => {
    if (!item || !date || !time || !interviewer) return [];
    return findInterviewClashes(dataset, {
      interviewer,
      date,
      time,
      durationMinutes: Number(durationMinutes) || 45,
      excludeApplicationId: item.application.id,
    });
  }, [dataset, item, interviewer, date, time, durationMinutes]);

  const messagePreview = useMemo(() => {
    if (!item) return '';
    const firstName = item.candidate.fullName.split(' ')[0] ?? item.candidate.fullName;
    const base = `Hi ${firstName}, we would like to schedule your ${round} (${durationMinutes} min) for ${item.job.title} on ${date} at ${time} (${timezone}) via ${mode} with ${interviewer}.`;
    return customNote?.trim() ? `${base}\n\nNote: ${customNote.trim()}` : base;
  }, [item, round, durationMinutes, date, time, timezone, mode, interviewer, customNote]);

  const onSubmit = handleSubmit(async (values) => {
    if (!item) return;
    await onConfirm({
      applicationId: item.application.id,
      date: values.date,
      time: values.time,
      durationMinutes: values.durationMinutes,
      timezone: values.timezone,
      round: values.round,
      mode: values.mode,
      interviewer: values.interviewer,
      messagePreview,
    });
    onOpenChange(false);
  });

  if (!item) return null;

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Schedule interview"
      description={`${item.candidate.fullName} · ${item.job.title}. Status moves to Scheduled only after saving.`}
      size="lg"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" loading={loading} onClick={() => void onSubmit()}>
            <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
            <span>Save interview &amp; mark Scheduled</span>
          </Button>
        </>
      }
    >
      <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4">
        {/* Honest non-sending notice */}
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-[14px] border border-primary-border/90 bg-primary-soft/80 px-3.5 py-3 text-xs text-primary backdrop-blur-sm"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <span className="font-semibold">No invite is sent.</span> Saving records the interview
            in TalentTap and updates the candidate&apos;s stage to Scheduled, without sending an
            email or calendar invite.
          </div>
        </div>

        {/* Date, Time, Duration, Timezone */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">Date</span>
            <input
              type="date"
              {...register('date')}
              className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink tabular-nums transition-colors focus:border-primary focus:bg-white/92 focus:outline-none"
            />
            {errors.date ? (
              <span className="text-xs text-status-rejected-fg">{errors.date.message}</span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">Start time</span>
            <input
              type="time"
              {...register('time')}
              className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink tabular-nums transition-colors focus:border-primary focus:bg-white/92 focus:outline-none"
            />
            {errors.time ? (
              <span className="text-xs text-status-rejected-fg">{errors.time.message}</span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">Duration</span>
            <select
              {...register('durationMinutes', { valueAsNumber: true })}
              className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink transition-colors focus:border-primary focus:bg-white/92 focus:outline-none"
            >
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>60 minutes</option>
              <option value={90}>90 minutes</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">Time zone</span>
            <select
              {...register('timezone')}
              className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink transition-colors focus:border-primary focus:bg-white/92 focus:outline-none"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">Interviewer</span>
            <select
              {...register('interviewer')}
              className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink transition-colors focus:border-primary focus:bg-white/92 focus:outline-none"
            >
              {INTERVIEWERS.map((person) => (
                <option key={person} value={person}>
                  {person}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Live Clash Detection Warning */}
        {clashes.length > 0 ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[14px] border border-status-hold-border bg-status-hold-bg/85 px-3.5 py-3 text-xs text-status-hold-fg backdrop-blur-sm"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold">Schedule clash detected</div>
              <ul className="mt-1 flex flex-col gap-0.5">
                {clashes.map((c) => (
                  <li key={c.interview.id}>
                    {c.interview.interviewer} is already booked with{' '}
                    <span className="font-medium">{c.candidateName}</span> ({c.interview.round}) on{' '}
                    {c.interview.date} at {c.interview.time} ({c.interview.durationMinutes} min).
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">Round</span>
            <select
              {...register('round')}
              className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink transition-colors focus:border-primary focus:bg-white/92 focus:outline-none"
            >
              {INTERVIEW_ROUNDS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">Mode</span>
            <select
              {...register('mode')}
              className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink transition-colors focus:border-primary focus:bg-white/92 focus:outline-none"
            >
              {INTERVIEW_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink">
            Note for candidate <span className="font-normal text-ink-secondary">(optional)</span>
          </span>
          <input
            type="text"
            {...register('customNote')}
            placeholder="e.g. Please keep one recent UI project ready to walk through."
            className="crystal-well h-10 rounded-[12px] px-3.5 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-primary focus:bg-white/92 focus:outline-none"
          />
        </label>

        {/* Message preview */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-ink">Candidate message preview</span>
            <span className="text-ink-muted">Preview only</span>
          </div>
          <div className="crystal-well whitespace-pre-line rounded-[14px] px-4 py-3 text-xs leading-relaxed text-ink">
            {messagePreview}
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
