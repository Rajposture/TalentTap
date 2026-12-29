import { differenceInHours, format, parseISO, subDays } from 'date-fns';
import {
  APPLICATION_STATUS_ORDER,
  type ApplicationSource,
  type ApplicationStatus,
  type EnrichedApplication,
  type Interview,
  type PipelineTab,
  type SortDirection,
  type SortField,
  type WorkspaceDataset,
} from './models';
import { calculateAverageTenureMonths } from './tenure';

export interface FilterCriteria {
  jobId: string;
  status: PipelineTab;
  search: string;
  locations: string[];
  sources: ApplicationSource[];
  minExp: number | null;
  maxExp: number | null;
  maxNoticeDays: number | null;
  sortBy: SortField;
  sortDir: SortDirection;
}

export const DEFAULT_FILTERS: FilterCriteria = {
  jobId: 'job-frontend-senior',
  status: 'all',
  search: '',
  locations: [],
  sources: [],
  minExp: null,
  maxExp: null,
  maxNoticeDays: null,
  sortBy: 'appliedAt',
  sortDir: 'desc',
};

export function calculateHikePercent(
  currentCtcLpa: number | null,
  expectedCtcLpa: number | null
): number | null {
  if (currentCtcLpa === null || expectedCtcLpa === null) return null;
  if (currentCtcLpa <= 0) return null;
  return Math.round(((expectedCtcLpa - currentCtcLpa) / currentCtcLpa) * 100);
}

export function formatCtcLpa(ctc: number | null): string {
  if (ctc === null) return 'Not disclosed';
  if (ctc === 0) return '₹0 LPA';
  const formatted = Number.isInteger(ctc) ? String(ctc) : ctc.toFixed(1);
  return `₹${formatted} LPA`;
}

export function formatExperience(years: number): string {
  if (years <= 0) return 'Fresher';
  if (years < 1) return `${Math.round(years * 12)} mo`;
  const formatted = Number.isInteger(years) ? String(years) : years.toFixed(1);
  return `${formatted} yrs`;
}

export function formatNoticePeriod(days: number): string {
  if (days <= 0) return 'Immediate';
  if (days === 15) return '15 days';
  if (days === 30) return '30 days';
  if (days === 45) return '45 days';
  if (days === 60) return '60 days';
  if (days === 90) return '90 days';
  return `${days} days`;
}

export function enrichApplications(dataset: WorkspaceDataset): EnrichedApplication[] {
  const candidateMap = new Map(dataset.candidates.map((c) => [c.id, c]));
  const jobMap = new Map(dataset.jobs.map((j) => [j.id, j]));
  const noteMap = new Map(dataset.notes.map((n) => [n.applicationId, n]));

  // Group interviews by applicationId keeping the most recent scheduled one
  const latestInterviewMap = new Map<string, Interview>();
  for (const interview of dataset.interviews) {
    const existing = latestInterviewMap.get(interview.applicationId);
    if (!existing || interview.createdAt > existing.createdAt) {
      latestInterviewMap.set(interview.applicationId, interview);
    }
  }

  // Detect duplicate applicants by normalized email or normalized phone across applications
  const emailToApps = new Map<string, string[]>();
  const phoneToApps = new Map<string, string[]>();
  const appIdToJobTitle = new Map<string, string>();

  for (const app of dataset.applications) {
    const cand = candidateMap.get(app.candidateId);
    const job = jobMap.get(app.jobId);
    if (!cand || !job) continue;
    appIdToJobTitle.set(app.id, job.title);

    const normEmail = cand.email.trim().toLowerCase();
    const normPhone = cand.phone.replace(/\D/g, '').slice(-10);

    if (normEmail) {
      const list = emailToApps.get(normEmail) ?? [];
      list.push(app.id);
      emailToApps.set(normEmail, list);
    }
    if (normPhone.length >= 8) {
      const list = phoneToApps.get(normPhone) ?? [];
      list.push(app.id);
      phoneToApps.set(normPhone, list);
    }
  }

  const enriched: EnrichedApplication[] = [];
  for (const app of dataset.applications) {
    const candidate = candidateMap.get(app.candidateId);
    const job = jobMap.get(app.jobId);
    if (!candidate || !job) continue;

    const normEmail = candidate.email.trim().toLowerCase();
    const normPhone = candidate.phone.replace(/\D/g, '').slice(-10);
    const matchingAppIds = new Set<string>();
    for (const id of emailToApps.get(normEmail) ?? []) {
      if (id !== app.id) matchingAppIds.add(id);
    }
    for (const id of phoneToApps.get(normPhone) ?? []) {
      if (id !== app.id) matchingAppIds.add(id);
    }

    const duplicateJobTitles = Array.from(matchingAppIds)
      .map((id) => appIdToJobTitle.get(id))
      .filter((t): t is string => Boolean(t));

    enriched.push({
      application: app,
      candidate,
      job,
      latestInterview: latestInterviewMap.get(app.id) ?? null,
      note: noteMap.get(app.id) ?? null,
      duplicateCount: matchingAppIds.size,
      duplicateJobTitles,
      averageTenureMonths: calculateAverageTenureMonths(candidate.workHistory),
      hikePercent: calculateHikePercent(candidate.currentCtcLpa, candidate.expectedCtcLpa),
    });
  }

  return enriched;
}

export function computePipelineCounts(
  items: readonly EnrichedApplication[],
  jobId: string
): Record<PipelineTab, number> {
  const counts: Record<PipelineTab, number> = {
    all: 0,
    new: 0,
    shortlisted: 0,
    on_hold: 0,
    scheduled: 0,
    rejected: 0,
  };

  for (const item of items) {
    if (jobId !== 'all' && item.application.jobId !== jobId) continue;
    counts.all += 1;
    counts[item.application.status] += 1;
  }

  return counts;
}

export function getAvailableLocations(
  items: readonly EnrichedApplication[],
  jobId: string
): string[] {
  const set = new Set<string>();
  for (const item of items) {
    if (jobId !== 'all' && item.application.jobId !== jobId) continue;
    set.add(item.candidate.location);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function getAvailableSources(
  items: readonly EnrichedApplication[],
  jobId: string
): ApplicationSource[] {
  const set = new Set<ApplicationSource>();
  for (const item of items) {
    if (jobId !== 'all' && item.application.jobId !== jobId) continue;
    set.add(item.application.source);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

const STATUS_SORT_RANK: Record<ApplicationStatus, number> = {
  new: 0,
  shortlisted: 1,
  scheduled: 2,
  on_hold: 3,
  rejected: 4,
};

export function filterAndSortApplications(
  items: readonly EnrichedApplication[],
  criteria: FilterCriteria
): EnrichedApplication[] {
  const query = criteria.search.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (criteria.jobId !== 'all' && item.application.jobId !== criteria.jobId) {
      return false;
    }
    if (criteria.status !== 'all' && item.application.status !== criteria.status) {
      return false;
    }
    if (criteria.locations.length > 0 && !criteria.locations.includes(item.candidate.location)) {
      return false;
    }
    if (criteria.sources.length > 0 && !criteria.sources.includes(item.application.source)) {
      return false;
    }
    if (criteria.minExp !== null && item.candidate.totalExperienceYears < criteria.minExp) {
      return false;
    }
    if (criteria.maxExp !== null && item.candidate.totalExperienceYears > criteria.maxExp) {
      return false;
    }
    if (
      criteria.maxNoticeDays !== null &&
      item.candidate.noticePeriodDays > criteria.maxNoticeDays
    ) {
      return false;
    }

    if (query.length > 0) {
      const haystack = [
        item.candidate.fullName,
        item.candidate.currentCompany,
        item.candidate.designation,
        item.candidate.location,
        item.candidate.reasonForChange,
        item.candidate.email,
        item.application.source,
        item.application.referrerName ?? '',
        ...item.candidate.skills,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  const dir = criteria.sortDir === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    let cmp = 0;
    switch (criteria.sortBy) {
      case 'fullName':
        cmp = a.candidate.fullName.localeCompare(b.candidate.fullName);
        break;
      case 'experience':
        cmp = a.candidate.totalExperienceYears - b.candidate.totalExperienceYears;
        break;
      case 'currentCtc': {
        const valA = a.candidate.currentCtcLpa ?? -1;
        const valB = b.candidate.currentCtcLpa ?? -1;
        cmp = valA - valB;
        break;
      }
      case 'averageTenure':
        cmp = a.averageTenureMonths - b.averageTenureMonths;
        break;
      case 'status':
        cmp = STATUS_SORT_RANK[a.application.status] - STATUS_SORT_RANK[b.application.status];
        break;
      default:
        cmp = a.application.appliedAt.localeCompare(b.application.appliedAt);
        break;
    }
    if (cmp !== 0) return cmp * dir;
    return a.application.id.localeCompare(b.application.id);
  });
}

export interface InterviewClash {
  interview: Interview;
  candidateName: string;
  jobTitle: string;
}

function parseTimeToMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  const h = Number(parts[0] ?? 0);
  const m = Number(parts[1] ?? 0);
  return h * 60 + m;
}

/**
 * Checks whether an interviewer already has an overlapping interview on the same date.
 */
export function findInterviewClashes(
  dataset: WorkspaceDataset,
  candidateInput: {
    interviewer: string;
    date: string;
    time: string;
    durationMinutes: number;
    excludeApplicationId?: string;
  }
): InterviewClash[] {
  const startA = parseTimeToMinutes(candidateInput.time);
  const endA = startA + candidateInput.durationMinutes;

  const candidateMap = new Map(dataset.candidates.map((c) => [c.id, c]));
  const jobMap = new Map(dataset.jobs.map((j) => [j.id, j]));

  const clashes: InterviewClash[] = [];
  for (const existing of dataset.interviews) {
    if (
      candidateInput.excludeApplicationId &&
      existing.applicationId === candidateInput.excludeApplicationId
    ) {
      continue;
    }
    if (existing.interviewer !== candidateInput.interviewer) continue;
    if (existing.date !== candidateInput.date) continue;

    const startB = parseTimeToMinutes(existing.time);
    const endB = startB + existing.durationMinutes;

    const overlaps = startA < endB && startB < endA;
    if (overlaps) {
      clashes.push({
        interview: existing,
        candidateName: candidateMap.get(existing.candidateId)?.fullName ?? 'Candidate',
        jobTitle: jobMap.get(existing.jobId)?.title ?? 'Opening',
      });
    }
  }
  return clashes;
}

export interface FunnelDatum {
  stage: ApplicationStatus;
  label: string;
  count: number;
  percent: number;
}

export interface SourceDatum {
  source: ApplicationSource;
  total: number;
  progressed: number;
  conversionRate: number;
}

export interface StageTimeDatum {
  stage: ApplicationStatus;
  label: string;
  avgDays: number;
  count: number;
}

export interface ActivityVelocityDatum {
  dateKey: string;
  label: string;
  applied: number;
  progressed: number;
  referrals: number;
}

export function computeInsights(
  items: readonly EnrichedApplication[],
  jobId: string,
  referenceNowIso = '2026-12-29T15:30:00+05:30'
): {
  total: number;
  progressedRate: number;
  referralShare: number;
  scheduledCount: number;
  avgDecisionDays: number;
  funnel: FunnelDatum[];
  sources: SourceDatum[];
  stageTime: StageTimeDatum[];
  velocity: ActivityVelocityDatum[];
} {
  const scoped = jobId === 'all' ? items : items.filter((item) => item.application.jobId === jobId);
  const total = scoped.length;
  const now = parseISO(referenceNowIso);

  const byStatus = new Map<ApplicationStatus, EnrichedApplication[]>();
  for (const s of APPLICATION_STATUS_ORDER) {
    byStatus.set(s, []);
  }
  for (const item of scoped) {
    byStatus.get(item.application.status)?.push(item);
  }

  const stageLabels: Record<ApplicationStatus, string> = {
    new: 'New',
    shortlisted: 'Shortlisted',
    on_hold: 'On hold',
    scheduled: 'Scheduled',
    rejected: 'Rejected',
  };

  const funnel: FunnelDatum[] = APPLICATION_STATUS_ORDER.map((stage) => {
    const count = byStatus.get(stage)?.length ?? 0;
    return {
      stage,
      label: stageLabels[stage],
      count,
      percent: total === 0 ? 0 : Math.round((count / total) * 100),
    };
  });

  const sourceGroups = new Map<ApplicationSource, { total: number; progressed: number }>();
  let referralCount = 0;
  let progressedTotal = 0;

  for (const item of scoped) {
    const src = item.application.source;
    const entry = sourceGroups.get(src) ?? { total: 0, progressed: 0 };
    entry.total += 1;
    const isProgressed =
      item.application.status === 'shortlisted' || item.application.status === 'scheduled';
    if (isProgressed) {
      entry.progressed += 1;
      progressedTotal += 1;
    }
    if (src === 'TimeTappers Referral') {
      referralCount += 1;
    }
    sourceGroups.set(src, entry);
  }

  const sources: SourceDatum[] = Array.from(sourceGroups.entries())
    .map(([source, stat]) => ({
      source,
      total: stat.total,
      progressed: stat.progressed,
      conversionRate: stat.total === 0 ? 0 : Math.round((stat.progressed / stat.total) * 100),
    }))
    .sort((a, b) => b.total - a.total);

  const stageTime: StageTimeDatum[] = APPLICATION_STATUS_ORDER.map((stage) => {
    const list = byStatus.get(stage) ?? [];
    if (list.length === 0) {
      return { stage, label: stageLabels[stage], avgDays: 0, count: 0 };
    }
    const totalHours = list.reduce((sum, item) => {
      const changedAt = parseISO(item.application.stageChangedAt);
      const hours = Math.max(2, Math.abs(differenceInHours(now, changedAt)));
      return sum + hours;
    }, 0);
    const avgDays = Number((totalHours / list.length / 24).toFixed(1));
    return { stage, label: stageLabels[stage], avgDays, count: list.length };
  });

  // Build 14-day daily application & progression spline velocity curve from real timestamps
  const velocityMap = new Map<string, ActivityVelocityDatum>();
  const velocityOrder: string[] = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const day = subDays(now, offset);
    const dateKey = format(day, 'yyyy-MM-dd');
    velocityOrder.push(dateKey);
    velocityMap.set(dateKey, {
      dateKey,
      label: format(day, 'dd MMM'),
      applied: 0,
      progressed: 0,
      referrals: 0,
    });
  }

  for (const item of scoped) {
    const appliedKey = format(parseISO(item.application.appliedAt), 'yyyy-MM-dd');
    const appliedBucket = velocityMap.get(appliedKey);
    if (appliedBucket) {
      appliedBucket.applied += 1;
      if (item.application.source === 'TimeTappers Referral') {
        appliedBucket.referrals += 1;
      }
    }

    if (item.application.status === 'shortlisted' || item.application.status === 'scheduled') {
      const stageKey = format(parseISO(item.application.stageChangedAt), 'yyyy-MM-dd');
      const stageBucket = velocityMap.get(stageKey);
      if (stageBucket) {
        stageBucket.progressed += 1;
      }
    }
  }

  const velocity = velocityOrder
    .map((k) => velocityMap.get(k))
    .filter((d): d is ActivityVelocityDatum => Boolean(d));

  const nonZeroStages = stageTime.filter((s) => s.count > 0);
  const avgDecisionDays =
    nonZeroStages.length === 0
      ? 0
      : Number(
          (nonZeroStages.reduce((sum, s) => sum + s.avgDays, 0) / nonZeroStages.length).toFixed(1)
        );

  return {
    total,
    progressedRate: total === 0 ? 0 : Math.round((progressedTotal / total) * 100),
    referralShare: total === 0 ? 0 : Math.round((referralCount / total) * 100),
    scheduledCount: byStatus.get('scheduled')?.length ?? 0,
    avgDecisionDays,
    funnel,
    sources,
    stageTime,
    velocity,
  };
}
