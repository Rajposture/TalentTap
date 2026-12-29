import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Dialog';
import { REJECTION_REASONS, type RejectionReason } from '@/domain/models';
import {
  type HoldDecisionInput,
  holdDecisionSchema,
  type RejectDecisionInput,
  rejectDecisionSchema,
} from '@/domain/validation';

/* ==================== Hold Dialog ==================== */
export interface HoldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateLabel: string;
  initialFollowUpDate?: string;
  loading?: boolean;
  onConfirm: (data: { followUpDate?: string; note?: string }) => Promise<void>;
}

export function HoldDialog({
  open,
  onOpenChange,
  candidateLabel,
  initialFollowUpDate,
  loading = false,
  onConfirm,
}: HoldDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<HoldDecisionInput>({
    resolver: zodResolver(holdDecisionSchema),
    defaultValues: {
      followUpDate: initialFollowUpDate ?? '',
      note: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({ followUpDate: initialFollowUpDate ?? '', note: '' });
    }
  }, [open, initialFollowUpDate, reset]);

  const onSubmit = handleSubmit(async (values) => {
    await onConfirm({
      followUpDate: values.followUpDate?.trim() || undefined,
      note: values.note?.trim() || undefined,
    });
    onOpenChange(false);
  });

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Place on hold"
      description={`Pause ${candidateLabel} and optionally set a reminder date for follow-up.`}
      size="sm"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" loading={loading} onClick={() => void onSubmit()}>
            Move to On hold
          </Button>
        </>
      }
    >
      <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink">
            Follow-up date <span className="font-normal text-ink-secondary">(optional)</span>
          </span>
          <input
            type="date"
            {...register('followUpDate')}
            className="h-9 rounded-[8px] border border-border-strong bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
          />
          {errors.followUpDate ? (
            <span className="text-xs text-status-rejected-fg">{errors.followUpDate.message}</span>
          ) : null}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink">
            Context note <span className="font-normal text-ink-secondary">(optional)</span>
          </span>
          <textarea
            rows={3}
            {...register('note')}
            placeholder="e.g. Waiting for hiring manager budget alignment in January."
            className="rounded-[8px] border border-border-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
          />
          {errors.note ? (
            <span className="text-xs text-status-rejected-fg">{errors.note.message}</span>
          ) : null}
        </label>
      </form>
    </ModalDialog>
  );
}

/* ==================== Reject Dialog ==================== */
export interface RejectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateLabel: string;
  isBulk?: boolean;
  bulkCount?: number;
  loading?: boolean;
  onConfirm: (data: { reason: RejectionReason; note?: string }) => Promise<void>;
}

export function RejectDialog({
  open,
  onOpenChange,
  candidateLabel,
  isBulk = false,
  bulkCount = 1,
  loading = false,
  onConfirm,
}: RejectDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RejectDecisionInput>({
    resolver: zodResolver(rejectDecisionSchema),
    defaultValues: {
      reason: undefined,
      note: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({ reason: undefined, note: '' });
    }
  }, [open, reset]);

  const onSubmit = handleSubmit(async (values) => {
    await onConfirm({
      reason: values.reason,
      note: values.note?.trim() || undefined,
    });
    onOpenChange(false);
  });

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isBulk ? `Reject ${bulkCount} candidates` : 'Reject candidate'}
      description={
        isBulk
          ? `Confirm rejecting ${bulkCount} selected candidates. Select a clear reason for the activity log.`
          : `Move ${candidateLabel} to Rejected. A reason is required so team records stay clear and respectful.`
      }
      size="sm"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="dangerSolid" size="sm" loading={loading} onClick={() => void onSubmit()}>
            {isBulk ? `Confirm reject (${bulkCount})` : 'Confirm reject'}
          </Button>
        </>
      }
    >
      <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-xs font-semibold text-ink">
            Reason <span className="text-status-rejected-fg">*</span>
          </legend>
          <div className="flex flex-col gap-1.5">
            {REJECTION_REASONS.map((reason) => (
              <label
                key={reason}
                className="flex cursor-pointer items-center gap-2.5 rounded-[8px] border border-border bg-surface-subtle/60 px-3 py-2 text-[13px] text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle has-[:checked]:border-primary has-[:checked]:bg-primary-soft/60"
              >
                <input
                  type="radio"
                  value={reason}
                  {...register('reason')}
                  className="h-3.5 w-3.5 accent-primary"
                />
                <span>{reason}</span>
              </label>
            ))}
          </div>
          {errors.reason ? (
            <span role="alert" className="text-xs font-medium text-status-rejected-fg">
              {errors.reason.message}
            </span>
          ) : null}
        </fieldset>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink">
            Additional note <span className="font-normal text-ink-secondary">(optional)</span>
          </span>
          <textarea
            rows={2}
            {...register('note')}
            placeholder="Objective context helpful for future openings…"
            className="rounded-[8px] border border-border-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
          />
          {errors.note ? (
            <span className="text-xs text-status-rejected-fg">{errors.note.message}</span>
          ) : null}
        </label>
      </form>
    </ModalDialog>
  );
}
