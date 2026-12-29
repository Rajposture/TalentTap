import { CalendarCheck2, CheckCircle2, CircleDot, PauseCircle, XCircle } from 'lucide-react';
import { type ApplicationStatus, STATUS_META } from '@/domain/models';
import { cn } from '@/lib/utils';

const STATUS_STYLE: Record<
  ApplicationStatus,
  {
    badge: string;
    icon: typeof CircleDot;
  }
> = {
  new: {
    badge: 'bg-status-new-bg text-status-new-fg border-status-new-border',
    icon: CircleDot,
  },
  shortlisted: {
    badge: 'bg-status-shortlisted-bg text-status-shortlisted-fg border-status-shortlisted-border',
    icon: CheckCircle2,
  },
  on_hold: {
    badge: 'bg-status-hold-bg text-status-hold-fg border-status-hold-border',
    icon: PauseCircle,
  },
  scheduled: {
    badge: 'bg-status-scheduled-bg text-status-scheduled-fg border-status-scheduled-border',
    icon: CalendarCheck2,
  },
  rejected: {
    badge: 'bg-status-rejected-bg text-status-rejected-fg border-status-rejected-border',
    icon: XCircle,
  },
};

export interface StatusBadgeProps {
  status: ApplicationStatus;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Always communicates status via color + Lucide icon + text label (WCAG AA compliant).
 */
export function StatusBadge({ status, size = 'sm', className }: StatusBadgeProps) {
  const { badge, icon: Icon } = STATUS_STYLE[status];
  const meta = STATUS_META[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-sm',
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-[13px]',
        badge,
        className
      )}
    >
      <Icon
        className={cn('shrink-0', size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4')}
        aria-hidden="true"
      />
      <span>{meta.label}</span>
    </span>
  );
}
