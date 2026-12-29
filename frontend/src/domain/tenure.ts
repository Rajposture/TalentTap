import type { WorkHistoryItem } from './models';

export interface TenureSegment {
  item: WorkHistoryItem;
  widthPercent: number;
  label: string;
  durationText: string;
  isCurrent: boolean;
  toneIndex: number;
}

export interface TenureSummary {
  segments: TenureSegment[];
  totalMonths: number;
  averageMonths: number;
  roleCount: number;
  shortLabel: string;
  screenReaderText: string;
}

export function formatDurationMonths(months: number): string {
  if (months <= 0) return 'Under 1 mo';
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (years === 0) return `${remMonths} mo`;
  if (remMonths === 0) return `${years} yr`;
  return `${years} yr ${remMonths} mo`;
}

export function formatMonthLabel(ym: string | null): string {
  if (!ym) return 'Present';
  const parts = ym.split('-');
  const year = parts[0];
  const monthNum = Number(parts[1]);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const monthName = months[monthNum - 1];
  if (!year || !monthName) return ym;
  return `${monthName} ${year}`;
}

export function calculateAverageTenureMonths(history: readonly WorkHistoryItem[]): number {
  if (history.length === 0) return 0;
  const total = history.reduce((sum, item) => sum + Math.max(1, item.durationMonths), 0);
  return Math.round(total / history.length);
}

/**
 * Builds proportional timeline segments for the signature CareerTimeline visual.
 * Ensures every role stays visible (min 6% width) while preserving relative durations.
 */
export function buildTenureSummary(history: readonly WorkHistoryItem[]): TenureSummary {
  if (history.length === 0) {
    return {
      segments: [],
      totalMonths: 0,
      averageMonths: 0,
      roleCount: 0,
      shortLabel: 'Fresher · No prior full-time roles',
      screenReaderText: 'No prior work history recorded (fresher candidate).',
    };
  }

  // Chronological order: oldest left -> current right
  const chronological = [...history].sort((a, b) => a.startMonth.localeCompare(b.startMonth));
  const totalMonths = chronological.reduce(
    (sum, item) => sum + Math.max(1, item.durationMonths),
    0
  );
  const averageMonths = Math.round(totalMonths / chronological.length);

  const rawPercents = chronological.map((item) =>
    Math.max(8, (Math.max(1, item.durationMonths) / totalMonths) * 100)
  );
  const rawSum = rawPercents.reduce((a, b) => a + b, 0);

  const segments: TenureSegment[] = chronological.map((item, idx) => {
    const raw = rawPercents[idx] ?? 10;
    const widthPercent = Number(((raw / rawSum) * 100).toFixed(2));
    const durationText = formatDurationMonths(item.durationMonths);
    return {
      item,
      widthPercent,
      label: `${item.company} — ${item.role}`,
      durationText,
      isCurrent: item.endMonth === null,
      toneIndex: idx % 4,
    };
  });

  const roleWord = chronological.length === 1 ? 'role' : 'roles';
  const shortLabel = `${chronological.length} ${roleWord} · avg ${formatDurationMonths(averageMonths)}`;

  const parts = chronological.map(
    (item) =>
      `${item.role} at ${item.company} (${formatMonthLabel(item.startMonth)} to ${formatMonthLabel(item.endMonth)}, ${formatDurationMonths(item.durationMonths)})`
  );
  const screenReaderText = `Career history across ${chronological.length} ${roleWord}, average tenure ${formatDurationMonths(averageMonths)}: ${parts.join('; ')}.`;

  return {
    segments,
    totalMonths,
    averageMonths,
    roleCount: chronological.length,
    shortLabel,
    screenReaderText,
  };
}
