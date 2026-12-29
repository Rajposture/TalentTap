export type ApplicationStatus = 'new' | 'shortlisted' | 'on_hold' | 'scheduled' | 'rejected';

export type PipelineTab = 'all' | ApplicationStatus;

export type ApplicationSource =
  'TimeTappers Referral' | 'Direct' | 'LinkedIn' | 'Live Session' | 'Profile Review' | 'CSV Import';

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

export type SortField =
  'appliedAt' | 'fullName' | 'experience' | 'currentCtc' | 'averageTenure' | 'status';

export type SortDirection = 'asc' | 'desc';

export interface WorkHistoryItem {
  id: string;
  company: string;
  role: string;
  startMonth: string;
  endMonth: string | null;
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
  currentCtcLpa: number | null;
  expectedCtcLpa: number | null;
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
  date: string;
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
  'applied' | 'status_changed' | 'interview_scheduled' | 'note_saved' | 'imported';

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

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  new: 'New',
  shortlisted: 'Shortlisted',
  on_hold: 'On hold',
  scheduled: 'Scheduled',
  rejected: 'Rejected',
};
