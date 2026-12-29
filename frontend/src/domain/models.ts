export type ApplicationStatus =
  | 'new'
  | 'shortlisted'
  | 'on_hold'
  | 'scheduled'
  | 'rejected';

export type PipelineTab = 'all' | ApplicationStatus;

export type ApplicationSource =
  | 'TimeTappers Referral'
  | 'Direct'
  | 'LinkedIn'
  | 'Live Session'
  | 'Profile Review'
  | 'CSV Import';

export type InterviewMode = 'Google Meet' | 'Zoom' | 'Phone' | 'In person';

export type InterviewRound =
  | 'Recruiter Screen'
  | 'Hiring Manager'
  | 'Portfolio / Design Review'
  | 'Technical Round'
  | 'Final Panel';

export type RejectionReason =
  | 'Role mismatch'
  | 'Experience level mismatch'
  | 'Compensation outside budget'
  | 'Notice period too long'
  | 'Location / work mode mismatch'
  | 'Withdrew application'
  | 'Position filled';

export type TableDensity = 'compact' | 'comfortable';

export interface WorkHistoryItem {
  id: string;
  company: string;
  role: string;
  /** YYYY-MM format */
  startMonth: string;
  /** YYYY-MM format or null if current role */
  endMonth: string | null;
  /** Precomputed or derived duration in months */
  durationMonths: number;
  location?: string;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  workMode: 'Hybrid' | 'Remote' | 'On-site';
  minCtcLpa: number;
  maxCtcLpa: number;
  hiringManager: string;
  openedAt: string;
}

export interface Candidate {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  totalExperienceYears: number;
  currentCompany: string;
  designation: string;
  /** INR LPA. null = not disclosed, 0 = fresher / currently unpaid */
  currentCtcLpa: number | null;
  /** INR LPA. null = open / not disclosed */
  expectedCtcLpa: number | null;
  /** Notice period in days (0 = immediate) */
  noticePeriodDays: number;
  reasonForChange: string;
  skills: string[];
  resumeUrl: string;
  portfolioUrl?: string;
  workHistory: WorkHistoryItem[];
}

export interface Application {
  id: string;
  jobId: string;
  candidateId: string;
  status: ApplicationStatus;
  source: ApplicationSource;
  referrerName?: string;
  appliedAt: string;
  stageChangedAt: string;
  followUpDate?: string;
  rejectionReason?: RejectionReason;
  rejectionNote?: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  candidateId: string;
  jobId: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm (24h) */
  time: string;
  durationMinutes: number;
  timezone: string;
  round: InterviewRound;
  mode: InterviewMode;
  interviewer: string;
  messagePreview: string;
  createdAt: string;
}

export interface Note {
  id: string;
  applicationId: string;
  content: string;
  updatedAt: string;
  author: string;
}

export type ActivityType =
  | 'applied'
  | 'status_changed'
  | 'interview_scheduled'
  | 'note_saved'
  | 'imported';

export interface Activity {
  id: string;
  applicationId: string;
  type: ActivityType;
  summary: string;
  detail?: string;
  actor: string;
  createdAt: string;
  fromStatus?: ApplicationStatus;
  toStatus?: ApplicationStatus;
}

export interface SavedView {
  id: string;
  name: string;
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

export type SortField =
  | 'appliedAt'
  | 'fullName'
  | 'experience'
  | 'currentCtc'
  | 'averageTenure'
  | 'status';

export type SortDirection = 'asc' | 'desc';

/** Enriched read model joining Application + Candidate + Job + Interview + Duplicate metadata */
export interface EnrichedApplication {
  application: Application;
  candidate: Candidate;
  job: Job;
  latestInterview: Interview | null;
  note: Note | null;
  duplicateCount: number;
  duplicateJobTitles: string[];
  averageTenureMonths: number;
  hikePercent: number | null;
}

export interface WorkspaceDataset {
  schemaVersion: number;
  jobs: Job[];
  candidates: Candidate[];
  applications: Application[];
  interviews: Interview[];
  notes: Note[];
  activities: Activity[];
  savedViews: SavedView[];
}

export const APPLICATION_STATUS_ORDER: readonly ApplicationStatus[] = [
  'new',
  'shortlisted',
  'on_hold',
  'scheduled',
  'rejected',
] as const;

export const STATUS_META: Record<
  ApplicationStatus,
  {
    label: string;
    actionLabel: string;
    description: string;
  }
> = {
  new: {
    label: 'New',
    actionLabel: 'Move to New',
    description: 'Awaiting initial review',
  },
  shortlisted: {
    label: 'Shortlisted',
    actionLabel: 'Shortlist',
    description: 'Selected for next stage',
  },
  on_hold: {
    label: 'On hold',
    actionLabel: 'Hold',
    description: 'Paused for follow-up',
  },
  scheduled: {
    label: 'Scheduled',
    actionLabel: 'Schedule',
    description: 'Interview booked',
  },
  rejected: {
    label: 'Rejected',
    actionLabel: 'Reject',
    description: 'Not moving forward',
  },
};

export const REJECTION_REASONS: readonly RejectionReason[] = [
  'Role mismatch',
  'Experience level mismatch',
  'Compensation outside budget',
  'Notice period too long',
  'Location / work mode mismatch',
  'Withdrew application',
  'Position filled',
] as const;

export const INTERVIEW_ROUNDS: readonly InterviewRound[] = [
  'Recruiter Screen',
  'Hiring Manager',
  'Portfolio / Design Review',
  'Technical Round',
  'Final Panel',
] as const;

export const INTERVIEW_MODES: readonly InterviewMode[] = [
  'Google Meet',
  'Zoom',
  'Phone',
  'In person',
] as const;

export const INTERVIEWERS: readonly string[] = [
  'Ananya Deshmukh (Design Lead)',
  'Rohan Kulkarni (Engineering Manager)',
  'Meera Nair (Head of Product)',
  'Vikramaditya Rao (Staff Frontend Engineer)',
  'Priya Subramanian (Talent Partner)',
] as const;

export const TIMEZONES: readonly string[] = [
  'Asia/Kolkata (IST, UTC+5:30)',
  'Asia/Singapore (SGT, UTC+8:00)',
  'Europe/London (GMT, UTC+0:00)',
  'America/New_York (EST, UTC-5:00)',
  'America/Los_Angeles (PST, UTC-8:00)',
] as const;
