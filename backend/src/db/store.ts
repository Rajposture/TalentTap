import crypto from 'node:crypto';
import { createSeedDataset, DATASET_SCHEMA_VERSION } from '../data/seedData.js';
import {
  type Activity,
  type Application,
  type ApplicationSource,
  type ApplicationStatus,
  type Candidate,
  type Interview,
  type InterviewMode,
  type InterviewRound,
  type Note,
  type RejectionReason,
  type SavedView,
  STATUS_LABELS,
  type WorkspaceDataset,
} from '../domain/models.js';
import {
  ActivityModel,
  ApplicationModel,
  CandidateModel,
  InterviewModel,
  JobModel,
  NoteModel,
  SavedViewModel,
} from './mongooseModels.js';

export interface StatusUpdateInput {
  applicationId: string;
  toStatus: ApplicationStatus;
  followUpDate?: string;
  rejectionReason?: RejectionReason;
  rejectionNote?: string;
  actor?: string;
}

export interface BulkStatusInput {
  applicationIds: string[];
  toStatus: ApplicationStatus;
  followUpDate?: string;
  rejectionReason?: RejectionReason;
  rejectionNote?: string;
  actor?: string;
}

export interface ScheduleInterviewInput {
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

export interface ImportEntryInput {
  candidate: Omit<Candidate, 'id'>;
  source: ApplicationSource;
  referrerName?: string;
}

export interface PublicApplicationInput {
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

function buildInitialWorkHistory(input: PublicApplicationInput): Candidate['workHistory'] {
  if (input.totalExperienceYears <= 0) return [];
  const totalMonths = Math.max(1, Math.round(input.totalExperienceYears * 12));
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - totalMonths, 1);
  const startMonth = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
  return [
    {
      id: createId('wh'),
      company: input.currentCompany,
      role: input.designation,
      startMonth,
      endMonth: null,
      durationMonths: totalMonths,
      location: input.location,
    },
  ];
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export interface BackendStore {
  readonly mode: 'mongodb' | 'memory';
  ensureSeeded(): Promise<void>;
  getJobs(): Promise<WorkspaceDataset['jobs']>;
  getDataset(): Promise<WorkspaceDataset>;
  getActivities(applicationId: string): Promise<Activity[]>;
  updateApplicationStatus(input: StatusUpdateInput): Promise<{
    previousApplication: Application;
    updatedApplication: Application;
    activity: Activity;
  }>;
  bulkUpdateApplicationStatus(input: BulkStatusInput): Promise<{
    previousApplications: Application[];
    updatedApplications: Application[];
  }>;
  restoreApplications(snapshots: Application[], summary: string): Promise<void>;
  scheduleInterview(input: ScheduleInterviewInput): Promise<{
    previousApplication: Application;
    updatedApplication: Application;
    interview: Interview;
    activity: Activity;
  }>;
  saveNote(applicationId: string, content: string, author?: string): Promise<Note>;
  importCandidates(jobId: string, entries: ImportEntryInput[]): Promise<number>;
  submitPublicApplication(input: PublicApplicationInput): Promise<PublicApplicationResult>;
  saveView(view: Omit<SavedView, 'id'>): Promise<SavedView>;
  deleteView(viewId: string): Promise<void>;
  resetSampleData(): Promise<WorkspaceDataset>;
}

function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function stripMongoId<T extends object>(doc: T & { _id?: unknown }): T {
  const clone = { ...doc };
  delete clone._id;
  return clone;
}

export class MemoryBackendStore implements BackendStore {
  readonly mode = 'memory' as const;
  private dataset: WorkspaceDataset;

  constructor(initial?: WorkspaceDataset) {
    this.dataset = structuredClone(initial ?? createSeedDataset());
  }

  async ensureSeeded(): Promise<void> {
    if (this.dataset.jobs.length === 0) {
      this.dataset = createSeedDataset();
    }
  }

  async getJobs(): Promise<WorkspaceDataset['jobs']> {
    return structuredClone(this.dataset.jobs);
  }

  async getDataset(): Promise<WorkspaceDataset> {
    return structuredClone(this.dataset);
  }

  async getActivities(applicationId: string): Promise<Activity[]> {
    return structuredClone(
      this.dataset.activities
        .filter((a) => a.applicationId === applicationId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    );
  }

  async updateApplicationStatus(input: StatusUpdateInput) {
    const index = this.dataset.applications.findIndex((a) => a.id === input.applicationId);
    const existing = this.dataset.applications[index];
    if (index === -1 || !existing) {
      throw new NotFoundError('Application not found.');
    }

    const previousApplication = structuredClone(existing);
    const nowIso = new Date().toISOString();
    const updatedApplication: Application = {
      ...existing,
      status: input.toStatus,
      stageChangedAt: nowIso,
      followUpDate: input.toStatus === 'on_hold' ? input.followUpDate || undefined : undefined,
      rejectionReason: input.toStatus === 'rejected' ? input.rejectionReason : undefined,
      rejectionNote: input.toStatus === 'rejected' ? input.rejectionNote || undefined : undefined,
    };

    this.dataset.applications[index] = updatedApplication;

    const detailParts: string[] = [];
    if (input.toStatus === 'rejected' && input.rejectionReason) {
      detailParts.push(`Reason: ${input.rejectionReason}`);
    }
    if (input.toStatus === 'on_hold' && input.followUpDate) {
      detailParts.push(`Follow-up: ${input.followUpDate}`);
    }
    if (input.rejectionNote) detailParts.push(input.rejectionNote);

    const activity: Activity = {
      id: createId('act'),
      applicationId: existing.id,
      type: 'status_changed',
      summary: `Moved to ${STATUS_LABELS[input.toStatus]}`,
      detail: detailParts.length > 0 ? detailParts.join(' · ') : undefined,
      actor: input.actor ?? 'Priya Subramanian',
      createdAt: nowIso,
      fromStatus: existing.status,
      toStatus: input.toStatus,
    };
    this.dataset.activities.unshift(activity);

    return {
      previousApplication,
      updatedApplication: structuredClone(updatedApplication),
      activity: structuredClone(activity),
    };
  }

  async bulkUpdateApplicationStatus(input: BulkStatusInput) {
    const idSet = new Set(input.applicationIds);
    const nowIso = new Date().toISOString();
    const previousApplications: Application[] = [];
    const updatedApplications: Application[] = [];

    this.dataset.applications = this.dataset.applications.map((app) => {
      if (!idSet.has(app.id)) return app;
      previousApplications.push(structuredClone(app));
      const updated: Application = {
        ...app,
        status: input.toStatus,
        stageChangedAt: nowIso,
        followUpDate: input.toStatus === 'on_hold' ? input.followUpDate || undefined : undefined,
        rejectionReason: input.toStatus === 'rejected' ? input.rejectionReason : undefined,
        rejectionNote: input.toStatus === 'rejected' ? input.rejectionNote || undefined : undefined,
      };
      updatedApplications.push(structuredClone(updated));

      this.dataset.activities.unshift({
        id: createId('act'),
        applicationId: app.id,
        type: 'status_changed',
        summary: `Moved to ${STATUS_LABELS[input.toStatus]} (bulk action)`,
        detail: input.rejectionReason ? `Reason: ${input.rejectionReason}` : undefined,
        actor: input.actor ?? 'Priya Subramanian',
        createdAt: nowIso,
        fromStatus: app.status,
        toStatus: input.toStatus,
      });
      return updated;
    });

    return { previousApplications, updatedApplications };
  }

  async restoreApplications(snapshots: Application[], summary: string): Promise<void> {
    const snapMap = new Map(snapshots.map((s) => [s.id, s]));
    const nowIso = new Date().toISOString();

    this.dataset.applications = this.dataset.applications.map((app) => {
      const snap = snapMap.get(app.id);
      if (!snap) return app;
      this.dataset.activities.unshift({
        id: createId('act'),
        applicationId: app.id,
        type: 'status_changed',
        summary,
        actor: 'Priya Subramanian',
        createdAt: nowIso,
        fromStatus: app.status,
        toStatus: snap.status,
      });
      return structuredClone(snap);
    });
  }

  async scheduleInterview(input: ScheduleInterviewInput) {
    const index = this.dataset.applications.findIndex((a) => a.id === input.applicationId);
    const existing = this.dataset.applications[index];
    if (index === -1 || !existing) {
      throw new NotFoundError('Application not found.');
    }

    const previousApplication = structuredClone(existing);
    const nowIso = new Date().toISOString();

    const interview: Interview = {
      id: createId('int'),
      applicationId: existing.id,
      candidateId: existing.candidateId,
      jobId: existing.jobId,
      date: input.date,
      time: input.time,
      durationMinutes: input.durationMinutes,
      timezone: input.timezone,
      round: input.round,
      mode: input.mode,
      interviewer: input.interviewer,
      messagePreview: input.messagePreview,
      createdAt: nowIso,
    };

    const updatedApplication: Application = {
      ...existing,
      status: 'scheduled',
      stageChangedAt: nowIso,
      followUpDate: undefined,
      rejectionReason: undefined,
      rejectionNote: undefined,
    };

    this.dataset.interviews.unshift(interview);
    this.dataset.applications[index] = updatedApplication;

    const activity: Activity = {
      id: createId('act'),
      applicationId: existing.id,
      type: 'interview_scheduled',
      summary: `Scheduled ${input.round}`,
      detail: `${input.date} at ${input.time} (${input.mode}) with ${input.interviewer}`,
      actor: input.actor ?? 'Priya Subramanian',
      createdAt: nowIso,
      fromStatus: existing.status,
      toStatus: 'scheduled',
    };
    this.dataset.activities.unshift(activity);

    return {
      previousApplication,
      updatedApplication: structuredClone(updatedApplication),
      interview: structuredClone(interview),
      activity: structuredClone(activity),
    };
  }

  async saveNote(
    applicationId: string,
    content: string,
    author = 'Priya Subramanian'
  ): Promise<Note> {
    const exists = this.dataset.applications.some((a) => a.id === applicationId);
    if (!exists) {
      throw new NotFoundError('Application not found.');
    }

    const nowIso = new Date().toISOString();
    const index = this.dataset.notes.findIndex((n) => n.applicationId === applicationId);
    const note: Note = {
      id: index >= 0 ? (this.dataset.notes[index]?.id ?? createId('note')) : createId('note'),
      applicationId,
      content,
      updatedAt: nowIso,
      author,
    };

    if (index >= 0) {
      this.dataset.notes[index] = note;
    } else {
      this.dataset.notes.unshift(note);
    }

    return structuredClone(note);
  }

  async importCandidates(jobId: string, entries: ImportEntryInput[]): Promise<number> {
    const jobExists = this.dataset.jobs.some((j) => j.id === jobId);
    if (!jobExists) {
      throw new NotFoundError('Job opening not found.');
    }

    const nowIso = new Date().toISOString();
    for (const entry of entries) {
      const candidateId = createId('cand-imp');
      const applicationId = `app-${candidateId}`;
      this.dataset.candidates.unshift({ ...entry.candidate, id: candidateId });
      this.dataset.applications.unshift({
        id: applicationId,
        jobId,
        candidateId,
        status: 'new',
        source: entry.source,
        referrerName: entry.referrerName,
        appliedAt: nowIso,
        stageChangedAt: nowIso,
      });
      this.dataset.activities.unshift({
        id: createId('act'),
        applicationId,
        type: 'imported',
        summary: 'Imported from CSV',
        actor: 'Priya Subramanian',
        createdAt: nowIso,
      });
    }
    return entries.length;
  }

  async submitPublicApplication(input: PublicApplicationInput): Promise<PublicApplicationResult> {
    const job = this.dataset.jobs.find((j) => j.id === input.jobId);
    if (!job) {
      throw new NotFoundError('Selected job opening was not found.');
    }

    const nowIso = new Date().toISOString();
    const candidateId = createId('cand-app');
    const applicationId = `app-${candidateId}`;
    const trimmedReferrer = input.referrerName?.trim() || undefined;
    const source: ApplicationSource = trimmedReferrer ? 'TimeTappers Referral' : 'Direct';

    const candidate: Candidate = {
      id: candidateId,
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      location: input.location.trim(),
      totalExperienceYears: input.totalExperienceYears,
      currentCompany: input.currentCompany.trim(),
      designation: input.designation.trim(),
      currentCtcLpa: input.currentCtcLpa,
      expectedCtcLpa: input.expectedCtcLpa,
      noticePeriodDays: input.noticePeriodDays,
      reasonForChange: input.reasonForChange.trim(),
      skills: input.skills,
      resumeUrl: input.resumeUrl?.trim() || `https://resume.talenttap.in/${candidateId}.pdf`,
      portfolioUrl: input.portfolioUrl?.trim() || undefined,
      workHistory: buildInitialWorkHistory(input),
    };

    const application: Application = {
      id: applicationId,
      jobId: job.id,
      candidateId,
      status: 'new',
      source,
      referrerName: trimmedReferrer,
      appliedAt: nowIso,
      stageChangedAt: nowIso,
    };

    const activity: Activity = {
      id: createId('act'),
      applicationId,
      type: 'applied',
      summary: 'Applied via TalentTap portal',
      detail: trimmedReferrer ? `Referred by ${trimmedReferrer}` : `Opening: ${job.title}`,
      actor: candidate.fullName,
      createdAt: nowIso,
    };

    this.dataset.candidates.unshift(candidate);
    this.dataset.applications.unshift(application);
    this.dataset.activities.unshift(activity);

    return {
      applicationId,
      candidateId,
      jobId: job.id,
      jobTitle: job.title,
      status: 'new',
    };
  }

  async saveView(view: Omit<SavedView, 'id'>): Promise<SavedView> {
    const saved: SavedView = { ...view, id: createId('view') };
    this.dataset.savedViews.push(saved);
    return structuredClone(saved);
  }

  async deleteView(viewId: string): Promise<void> {
    this.dataset.savedViews = this.dataset.savedViews.filter((v) => v.id !== viewId);
  }

  async resetSampleData(): Promise<WorkspaceDataset> {
    this.dataset = createSeedDataset();
    return structuredClone(this.dataset);
  }
}

export class MongoBackendStore implements BackendStore {
  readonly mode = 'mongodb' as const;

  async ensureSeeded(): Promise<void> {
    const jobCount = await JobModel.countDocuments();
    if (jobCount === 0) {
      await this.resetSampleData();
    }
  }

  async getJobs(): Promise<WorkspaceDataset['jobs']> {
    const jobs = await JobModel.find().lean();
    return jobs.map(stripMongoId);
  }

  async getDataset(): Promise<WorkspaceDataset> {
    const [jobs, candidates, applications, interviews, notes, activities, savedViews] =
      await Promise.all([
        JobModel.find().lean(),
        CandidateModel.find().lean(),
        ApplicationModel.find().sort({ appliedAt: -1 }).lean(),
        InterviewModel.find().sort({ createdAt: -1 }).lean(),
        NoteModel.find().lean(),
        ActivityModel.find().sort({ createdAt: -1 }).lean(),
        SavedViewModel.find().lean(),
      ]);

    return {
      schemaVersion: DATASET_SCHEMA_VERSION,
      jobs: jobs.map(stripMongoId),
      candidates: candidates.map(stripMongoId),
      applications: applications.map(stripMongoId),
      interviews: interviews.map(stripMongoId),
      notes: notes.map(stripMongoId),
      activities: activities.map(stripMongoId),
      savedViews: savedViews.map(stripMongoId),
    };
  }

  async getActivities(applicationId: string): Promise<Activity[]> {
    const rows = await ActivityModel.find({ applicationId }).sort({ createdAt: -1 }).lean();
    return rows.map(stripMongoId);
  }

  async updateApplicationStatus(input: StatusUpdateInput) {
    const existingDoc = await ApplicationModel.findOne({ id: input.applicationId }).lean();
    if (!existingDoc) {
      throw new NotFoundError('Application not found.');
    }

    const previousApplication = stripMongoId(existingDoc);
    const nowIso = new Date().toISOString();

    const updatedApplication: Application = {
      ...previousApplication,
      status: input.toStatus,
      stageChangedAt: nowIso,
      followUpDate: input.toStatus === 'on_hold' ? input.followUpDate || undefined : undefined,
      rejectionReason: input.toStatus === 'rejected' ? input.rejectionReason : undefined,
      rejectionNote: input.toStatus === 'rejected' ? input.rejectionNote || undefined : undefined,
    };

    await ApplicationModel.replaceOne({ id: input.applicationId }, updatedApplication);

    const detailParts: string[] = [];
    if (input.toStatus === 'rejected' && input.rejectionReason) {
      detailParts.push(`Reason: ${input.rejectionReason}`);
    }
    if (input.toStatus === 'on_hold' && input.followUpDate) {
      detailParts.push(`Follow-up: ${input.followUpDate}`);
    }
    if (input.rejectionNote) detailParts.push(input.rejectionNote);

    const activity: Activity = {
      id: createId('act'),
      applicationId: previousApplication.id,
      type: 'status_changed',
      summary: `Moved to ${STATUS_LABELS[input.toStatus]}`,
      detail: detailParts.length > 0 ? detailParts.join(' · ') : undefined,
      actor: input.actor ?? 'Priya Subramanian',
      createdAt: nowIso,
      fromStatus: previousApplication.status,
      toStatus: input.toStatus,
    };
    await ActivityModel.create(activity);

    return { previousApplication, updatedApplication, activity };
  }

  async bulkUpdateApplicationStatus(input: BulkStatusInput) {
    const docs = await ApplicationModel.find({ id: { $in: input.applicationIds } }).lean();
    const nowIso = new Date().toISOString();
    const previousApplications: Application[] = [];
    const updatedApplications: Application[] = [];

    for (const doc of docs) {
      const prev = stripMongoId(doc);
      previousApplications.push(prev);
      const updated: Application = {
        ...prev,
        status: input.toStatus,
        stageChangedAt: nowIso,
        followUpDate: input.toStatus === 'on_hold' ? input.followUpDate || undefined : undefined,
        rejectionReason: input.toStatus === 'rejected' ? input.rejectionReason : undefined,
        rejectionNote: input.toStatus === 'rejected' ? input.rejectionNote || undefined : undefined,
      };
      updatedApplications.push(updated);
      await ApplicationModel.replaceOne({ id: prev.id }, updated);
      await ActivityModel.create({
        id: createId('act'),
        applicationId: prev.id,
        type: 'status_changed',
        summary: `Moved to ${STATUS_LABELS[input.toStatus]} (bulk action)`,
        detail: input.rejectionReason ? `Reason: ${input.rejectionReason}` : undefined,
        actor: input.actor ?? 'Priya Subramanian',
        createdAt: nowIso,
        fromStatus: prev.status,
        toStatus: input.toStatus,
      });
    }

    return { previousApplications, updatedApplications };
  }

  async restoreApplications(snapshots: Application[], summary: string): Promise<void> {
    const nowIso = new Date().toISOString();
    for (const snap of snapshots) {
      const current = await ApplicationModel.findOne({ id: snap.id }).lean();
      if (!current) continue;
      await ApplicationModel.replaceOne({ id: snap.id }, snap);
      await ActivityModel.create({
        id: createId('act'),
        applicationId: snap.id,
        type: 'status_changed',
        summary,
        actor: 'Priya Subramanian',
        createdAt: nowIso,
        fromStatus: current.status,
        toStatus: snap.status,
      });
    }
  }

  async scheduleInterview(input: ScheduleInterviewInput) {
    const existingDoc = await ApplicationModel.findOne({ id: input.applicationId }).lean();
    if (!existingDoc) {
      throw new NotFoundError('Application not found.');
    }

    const previousApplication = stripMongoId(existingDoc);
    const nowIso = new Date().toISOString();

    const interview: Interview = {
      id: createId('int'),
      applicationId: previousApplication.id,
      candidateId: previousApplication.candidateId,
      jobId: previousApplication.jobId,
      date: input.date,
      time: input.time,
      durationMinutes: input.durationMinutes,
      timezone: input.timezone,
      round: input.round,
      mode: input.mode,
      interviewer: input.interviewer,
      messagePreview: input.messagePreview,
      createdAt: nowIso,
    };

    const updatedApplication: Application = {
      ...previousApplication,
      status: 'scheduled',
      stageChangedAt: nowIso,
      followUpDate: undefined,
      rejectionReason: undefined,
      rejectionNote: undefined,
    };

    await InterviewModel.create(interview);
    await ApplicationModel.replaceOne({ id: previousApplication.id }, updatedApplication);

    const activity: Activity = {
      id: createId('act'),
      applicationId: previousApplication.id,
      type: 'interview_scheduled',
      summary: `Scheduled ${input.round}`,
      detail: `${input.date} at ${input.time} (${input.mode}) with ${input.interviewer}`,
      actor: input.actor ?? 'Priya Subramanian',
      createdAt: nowIso,
      fromStatus: previousApplication.status,
      toStatus: 'scheduled',
    };
    await ActivityModel.create(activity);

    return { previousApplication, updatedApplication, interview, activity };
  }

  async saveNote(
    applicationId: string,
    content: string,
    author = 'Priya Subramanian'
  ): Promise<Note> {
    const exists = await ApplicationModel.exists({ id: applicationId });
    if (!exists) {
      throw new NotFoundError('Application not found.');
    }

    const nowIso = new Date().toISOString();
    const existing = await NoteModel.findOne({ applicationId }).lean();
    const note: Note = {
      id: existing?.id ?? createId('note'),
      applicationId,
      content,
      updatedAt: nowIso,
      author,
    };

    await NoteModel.findOneAndUpdate({ applicationId }, note, { upsert: true, new: true });
    return note;
  }

  async importCandidates(jobId: string, entries: ImportEntryInput[]): Promise<number> {
    const jobExists = await JobModel.exists({ id: jobId });
    if (!jobExists) {
      throw new NotFoundError('Job opening not found.');
    }

    const nowIso = new Date().toISOString();
    const candidates: Candidate[] = [];
    const applications: Application[] = [];
    const activities: Activity[] = [];

    for (const entry of entries) {
      const candidateId = createId('cand-imp');
      const applicationId = `app-${candidateId}`;
      candidates.push({ ...entry.candidate, id: candidateId });
      applications.push({
        id: applicationId,
        jobId,
        candidateId,
        status: 'new',
        source: entry.source,
        referrerName: entry.referrerName,
        appliedAt: nowIso,
        stageChangedAt: nowIso,
      });
      activities.push({
        id: createId('act'),
        applicationId,
        type: 'imported',
        summary: 'Imported from CSV',
        actor: 'Priya Subramanian',
        createdAt: nowIso,
      });
    }

    await Promise.all([
      CandidateModel.insertMany(candidates),
      ApplicationModel.insertMany(applications),
      ActivityModel.insertMany(activities),
    ]);
    return entries.length;
  }

  async submitPublicApplication(input: PublicApplicationInput): Promise<PublicApplicationResult> {
    const job = await JobModel.findOne({ id: input.jobId }).lean();
    if (!job) {
      throw new NotFoundError('Selected job opening was not found.');
    }

    const nowIso = new Date().toISOString();
    const candidateId = createId('cand-app');
    const applicationId = `app-${candidateId}`;
    const trimmedReferrer = input.referrerName?.trim() || undefined;
    const source: ApplicationSource = trimmedReferrer ? 'TimeTappers Referral' : 'Direct';

    const candidate: Candidate = {
      id: candidateId,
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      location: input.location.trim(),
      totalExperienceYears: input.totalExperienceYears,
      currentCompany: input.currentCompany.trim(),
      designation: input.designation.trim(),
      currentCtcLpa: input.currentCtcLpa,
      expectedCtcLpa: input.expectedCtcLpa,
      noticePeriodDays: input.noticePeriodDays,
      reasonForChange: input.reasonForChange.trim(),
      skills: input.skills,
      resumeUrl: input.resumeUrl?.trim() || `https://resume.talenttap.in/${candidateId}.pdf`,
      portfolioUrl: input.portfolioUrl?.trim() || undefined,
      workHistory: buildInitialWorkHistory(input),
    };

    const application: Application = {
      id: applicationId,
      jobId: job.id,
      candidateId,
      status: 'new',
      source,
      referrerName: trimmedReferrer,
      appliedAt: nowIso,
      stageChangedAt: nowIso,
    };

    const activity: Activity = {
      id: createId('act'),
      applicationId,
      type: 'applied',
      summary: 'Applied via TalentTap portal',
      detail: trimmedReferrer ? `Referred by ${trimmedReferrer}` : `Opening: ${job.title}`,
      actor: candidate.fullName,
      createdAt: nowIso,
    };

    await Promise.all([
      CandidateModel.create(candidate),
      ApplicationModel.create(application),
      ActivityModel.create(activity),
    ]);

    return {
      applicationId,
      candidateId,
      jobId: job.id,
      jobTitle: job.title,
      status: 'new',
    };
  }

  async saveView(view: Omit<SavedView, 'id'>): Promise<SavedView> {
    const saved: SavedView = { ...view, id: createId('view') };
    await SavedViewModel.create(saved);
    return saved;
  }

  async deleteView(viewId: string): Promise<void> {
    await SavedViewModel.deleteOne({ id: viewId });
  }

  async resetSampleData(): Promise<WorkspaceDataset> {
    const seed = createSeedDataset();
    await Promise.all([
      JobModel.deleteMany({}),
      CandidateModel.deleteMany({}),
      ApplicationModel.deleteMany({}),
      InterviewModel.deleteMany({}),
      NoteModel.deleteMany({}),
      ActivityModel.deleteMany({}),
      SavedViewModel.deleteMany({}),
    ]);

    await Promise.all([
      JobModel.insertMany(seed.jobs),
      CandidateModel.insertMany(seed.candidates),
      ApplicationModel.insertMany(seed.applications),
      InterviewModel.insertMany(seed.interviews),
      NoteModel.insertMany(seed.notes),
      ActivityModel.insertMany(seed.activities),
      SavedViewModel.insertMany(seed.savedViews),
    ]);

    return seed;
  }
}
