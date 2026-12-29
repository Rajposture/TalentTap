import type {
  Activity,
  Application,
  ApplicationSource,
  ApplicationStatus,
  Candidate,
  Interview,
  InterviewMode,
  InterviewRound,
  Job,
  Note,
  RejectionReason,
  SavedView,
  WorkspaceDataset,
} from '@/domain/models';

export interface StatusTransitionPayload {
  applicationId: string;
  toStatus: ApplicationStatus;
  followUpDate?: string;
  rejectionReason?: RejectionReason;
  rejectionNote?: string;
  actor?: string;
}

export interface BulkStatusPayload {
  applicationIds: string[];
  toStatus: ApplicationStatus;
  rejectionReason?: RejectionReason;
  rejectionNote?: string;
  followUpDate?: string;
  actor?: string;
}

export interface ScheduleInterviewPayload {
  applicationId: string;
  date: string;
  time: string;
  durationMinutes: number;
  timezone: string;
  round: InterviewRound;
  mode: InterviewMode;
  interviewer: string;
  messagePreview: string;
  actor?: string;
}

export interface ImportCandidateEntry {
  candidate: Omit<Candidate, 'id'>;
  source: ApplicationSource;
  referrerName?: string;
}

export interface PublicApplicationPayload {
  jobId: string;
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
  resumeUrl?: string;
  portfolioUrl?: string;
  referrerName?: string;
}

export interface PublicApplicationResult {
  applicationId: string;
  candidateId: string;
  jobId: string;
  jobTitle: string;
  status: ApplicationStatus;
}

export interface StatusTransitionResult {
  previousApplication: Application;
  updatedApplication: Application;
  activity: Activity;
}

export interface BulkStatusResult {
  previousApplications: Application[];
  updatedApplications: Application[];
}

export interface ScheduleInterviewResult {
  previousApplication: Application;
  updatedApplication: Application;
  interview: Interview;
  activity: Activity;
}

export class RepositoryError extends Error {
  readonly code:
    | 'STORAGE_UNAVAILABLE'
    | 'STORAGE_QUOTA'
    | 'NOT_FOUND'
    | 'CORRUPT_DATA'
    | 'NETWORK'
    | 'UNAUTHORIZED';

  constructor(code: RepositoryError['code'], message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'RepositoryError';
    this.code = code;
  }
}

/**
 * Data access contract for TalentTap.
 * Currently implemented via LocalStorageRepository; designed to be swapped for
 * an Express + MongoDB REST client with zero UI changes.
 */
export interface RecruiterRepository {
  getJobs(): Promise<Job[]>;
  getDataset(): Promise<WorkspaceDataset>;
  getActivities(applicationId: string): Promise<Activity[]>;
  updateApplicationStatus(payload: StatusTransitionPayload): Promise<StatusTransitionResult>;
  bulkUpdateApplicationStatus(payload: BulkStatusPayload): Promise<BulkStatusResult>;
  restoreApplications(snapshots: Application[], summary: string): Promise<void>;
  scheduleInterview(payload: ScheduleInterviewPayload): Promise<ScheduleInterviewResult>;
  saveNote(applicationId: string, content: string, author?: string): Promise<Note>;
  importCandidates(jobId: string, entries: ImportCandidateEntry[]): Promise<number>;
  submitPublicApplication(payload: PublicApplicationPayload): Promise<PublicApplicationResult>;
  saveView(view: Omit<SavedView, 'id'>): Promise<SavedView>;
  deleteView(viewId: string): Promise<void>;
  resetSampleData(): Promise<WorkspaceDataset>;
}
