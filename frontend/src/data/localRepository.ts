import {
  type Activity,
  type Application,
  type ApplicationSource,
  type Candidate,
  type Interview,
  type Job,
  type Note,
  type SavedView,
  STATUS_META,
  type WorkspaceDataset,
} from '@/domain/models';
import {
  type BulkStatusPayload,
  type BulkStatusResult,
  type ImportCandidateEntry,
  type PublicApplicationPayload,
  type PublicApplicationResult,
  type RecruiterRepository,
  RepositoryError,
  type ScheduleInterviewPayload,
  type ScheduleInterviewResult,
  type StatusTransitionPayload,
  type StatusTransitionResult,
} from './repository';
import { createSeedDataset, DATASET_SCHEMA_VERSION } from './seed';

const STORAGE_KEY = 'talenttap.workspace.v1';

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function isValidDataset(value: unknown): value is WorkspaceDataset {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<WorkspaceDataset>;
  return (
    candidate.schemaVersion === DATASET_SCHEMA_VERSION &&
    Array.isArray(candidate.jobs) &&
    Array.isArray(candidate.candidates) &&
    Array.isArray(candidate.applications) &&
    Array.isArray(candidate.interviews) &&
    Array.isArray(candidate.notes) &&
    Array.isArray(candidate.activities) &&
    Array.isArray(candidate.savedViews)
  );
}

export class LocalStorageRepository implements RecruiterRepository {
  private memoryFallback: WorkspaceDataset | null = null;
  private storageUnavailable = false;

  private readDataset(): WorkspaceDataset {
    if (this.storageUnavailable && this.memoryFallback) {
      return structuredClone(this.memoryFallback);
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = createSeedDataset();
        this.writeDataset(seeded);
        return structuredClone(seeded);
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isValidDataset(parsed)) {
        // Schema version changed or stored payload corrupted -> re-seed cleanly
        const seeded = createSeedDataset();
        this.writeDataset(seeded);
        return structuredClone(seeded);
      }
      return parsed;
    } catch (error) {
      if (this.memoryFallback) {
        return structuredClone(this.memoryFallback);
      }
      throw new RepositoryError(
        'STORAGE_UNAVAILABLE',
        'Browser storage could not be read. Reset sample data or check site storage settings.',
        { cause: error }
      );
    }
  }

  private writeDataset(dataset: WorkspaceDataset): void {
    this.memoryFallback = structuredClone(dataset);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
      this.storageUnavailable = false;
    } catch (error) {
      const isQuota =
        error instanceof DOMException && (error.name === 'QuotaExceededError' || error.code === 22);
      throw new RepositoryError(
        isQuota ? 'STORAGE_QUOTA' : 'STORAGE_UNAVAILABLE',
        isQuota
          ? 'Browser storage is full. Clear older data or reset sample data to continue saving.'
          : 'Changes could not be saved to browser storage. Check private browsing or storage permissions.',
        { cause: error }
      );
    }
  }

  async getJobs(): Promise<Job[]> {
    return this.readDataset().jobs;
  }

  async getDataset(): Promise<WorkspaceDataset> {
    return this.readDataset();
  }

  async getActivities(applicationId: string): Promise<Activity[]> {
    const dataset = this.readDataset();
    return dataset.activities
      .filter((a) => a.applicationId === applicationId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateApplicationStatus(payload: StatusTransitionPayload): Promise<StatusTransitionResult> {
    const dataset = this.readDataset();
    const index = dataset.applications.findIndex((a) => a.id === payload.applicationId);
    if (index === -1) {
      throw new RepositoryError('NOT_FOUND', 'This application could not be found.');
    }

    const existing = dataset.applications[index];
    if (!existing) {
      throw new RepositoryError('NOT_FOUND', 'This application could not be found.');
    }

    const previousApplication = structuredClone(existing);
    const nowIso = new Date().toISOString();

    const updatedApplication: Application = {
      ...existing,
      status: payload.toStatus,
      stageChangedAt: nowIso,
      followUpDate: payload.toStatus === 'on_hold' ? payload.followUpDate || undefined : undefined,
      rejectionReason: payload.toStatus === 'rejected' ? payload.rejectionReason : undefined,
      rejectionNote:
        payload.toStatus === 'rejected' ? payload.rejectionNote || undefined : undefined,
    };

    dataset.applications[index] = updatedApplication;

    const detailParts: string[] = [];
    if (payload.toStatus === 'rejected' && payload.rejectionReason) {
      detailParts.push(`Reason: ${payload.rejectionReason}`);
    }
    if (payload.toStatus === 'on_hold' && payload.followUpDate) {
      detailParts.push(`Follow-up: ${payload.followUpDate}`);
    }
    if (payload.rejectionNote) {
      detailParts.push(payload.rejectionNote);
    }

    const activity: Activity = {
      id: createId('act'),
      applicationId: existing.id,
      type: 'status_changed',
      summary: `Moved to ${STATUS_META[payload.toStatus].label}`,
      detail: detailParts.length > 0 ? detailParts.join(' · ') : undefined,
      actor: payload.actor ?? 'Priya Subramanian',
      createdAt: nowIso,
      fromStatus: existing.status,
      toStatus: payload.toStatus,
    };
    dataset.activities.unshift(activity);

    this.writeDataset(dataset);
    return { previousApplication, updatedApplication, activity };
  }

  async bulkUpdateApplicationStatus(payload: BulkStatusPayload): Promise<BulkStatusResult> {
    const dataset = this.readDataset();
    const idSet = new Set(payload.applicationIds);
    const nowIso = new Date().toISOString();
    const previousApplications: Application[] = [];
    const updatedApplications: Application[] = [];

    dataset.applications = dataset.applications.map((app) => {
      if (!idSet.has(app.id)) return app;
      previousApplications.push(structuredClone(app));
      const updated: Application = {
        ...app,
        status: payload.toStatus,
        stageChangedAt: nowIso,
        followUpDate:
          payload.toStatus === 'on_hold' ? payload.followUpDate || undefined : undefined,
        rejectionReason: payload.toStatus === 'rejected' ? payload.rejectionReason : undefined,
        rejectionNote:
          payload.toStatus === 'rejected' ? payload.rejectionNote || undefined : undefined,
      };
      updatedApplications.push(updated);

      dataset.activities.unshift({
        id: createId('act'),
        applicationId: app.id,
        type: 'status_changed',
        summary: `Moved to ${STATUS_META[payload.toStatus].label} (bulk action)`,
        detail: payload.rejectionReason ? `Reason: ${payload.rejectionReason}` : undefined,
        actor: payload.actor ?? 'Priya Subramanian',
        createdAt: nowIso,
        fromStatus: app.status,
        toStatus: payload.toStatus,
      });
      return updated;
    });

    this.writeDataset(dataset);
    return { previousApplications, updatedApplications };
  }

  async restoreApplications(snapshots: Application[], summary: string): Promise<void> {
    const dataset = this.readDataset();
    const snapMap = new Map(snapshots.map((s) => [s.id, s]));
    const nowIso = new Date().toISOString();

    dataset.applications = dataset.applications.map((app) => {
      const snap = snapMap.get(app.id);
      if (!snap) return app;
      dataset.activities.unshift({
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

    this.writeDataset(dataset);
  }

  async scheduleInterview(payload: ScheduleInterviewPayload): Promise<ScheduleInterviewResult> {
    const dataset = this.readDataset();
    const index = dataset.applications.findIndex((a) => a.id === payload.applicationId);
    if (index === -1) {
      throw new RepositoryError('NOT_FOUND', 'This application could not be found.');
    }

    const existing = dataset.applications[index];
    if (!existing) {
      throw new RepositoryError('NOT_FOUND', 'This application could not be found.');
    }

    const previousApplication = structuredClone(existing);
    const nowIso = new Date().toISOString();

    const interview: Interview = {
      id: createId('int'),
      applicationId: existing.id,
      candidateId: existing.candidateId,
      jobId: existing.jobId,
      date: payload.date,
      time: payload.time,
      durationMinutes: payload.durationMinutes,
      timezone: payload.timezone,
      round: payload.round,
      mode: payload.mode,
      interviewer: payload.interviewer,
      messagePreview: payload.messagePreview,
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

    dataset.interviews.unshift(interview);
    dataset.applications[index] = updatedApplication;

    const activity: Activity = {
      id: createId('act'),
      applicationId: existing.id,
      type: 'interview_scheduled',
      summary: `Scheduled ${payload.round}`,
      detail: `${payload.date} at ${payload.time} (${payload.mode}) with ${payload.interviewer}`,
      actor: payload.actor ?? 'Priya Subramanian',
      createdAt: nowIso,
      fromStatus: existing.status,
      toStatus: 'scheduled',
    };
    dataset.activities.unshift(activity);

    this.writeDataset(dataset);
    return { previousApplication, updatedApplication, interview, activity };
  }

  async saveNote(
    applicationId: string,
    content: string,
    author = 'Priya Subramanian'
  ): Promise<Note> {
    const dataset = this.readDataset();
    const nowIso = new Date().toISOString();
    const existingIndex = dataset.notes.findIndex((n) => n.applicationId === applicationId);

    const note: Note = {
      id:
        existingIndex >= 0
          ? (dataset.notes[existingIndex]?.id ?? createId('note'))
          : createId('note'),
      applicationId,
      content,
      updatedAt: nowIso,
      author,
    };

    if (existingIndex >= 0) {
      dataset.notes[existingIndex] = note;
    } else {
      dataset.notes.unshift(note);
    }

    this.writeDataset(dataset);
    return note;
  }

  async importCandidates(jobId: string, entries: ImportCandidateEntry[]): Promise<number> {
    const dataset = this.readDataset();
    const nowIso = new Date().toISOString();
    let count = 0;

    for (const entry of entries) {
      const candidateId = createId('cand-imp');
      const applicationId = `app-${candidateId}`;
      dataset.candidates.unshift({
        ...entry.candidate,
        id: candidateId,
      });
      dataset.applications.unshift({
        id: applicationId,
        jobId,
        candidateId,
        status: 'new',
        source: entry.source,
        referrerName: entry.referrerName,
        appliedAt: nowIso,
        stageChangedAt: nowIso,
      });
      dataset.activities.unshift({
        id: createId('act'),
        applicationId,
        type: 'imported',
        summary: 'Imported from CSV',
        actor: 'Priya Subramanian',
        createdAt: nowIso,
      });
      count += 1;
    }

    this.writeDataset(dataset);
    return count;
  }

  async submitPublicApplication(
    payload: PublicApplicationPayload
  ): Promise<PublicApplicationResult> {
    const dataset = this.readDataset();
    const job = dataset.jobs.find((j) => j.id === payload.jobId);
    if (!job) {
      throw new RepositoryError('NOT_FOUND', 'Selected job opening was not found.');
    }

    const nowIso = new Date().toISOString();
    const candidateId = createId('cand-app');
    const applicationId = `app-${candidateId}`;
    const trimmedReferrer = payload.referrerName?.trim() || undefined;
    const source: ApplicationSource = trimmedReferrer ? 'TimeTappers Referral' : 'Direct';

    const workHistory: Candidate['workHistory'] =
      payload.totalExperienceYears > 0
        ? (() => {
            const totalMonths = Math.max(1, Math.round(payload.totalExperienceYears * 12));
            const now = new Date();
            const start = new Date(now.getFullYear(), now.getMonth() - totalMonths, 1);
            const startMonth = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
            return [
              {
                id: createId('wh'),
                company: payload.currentCompany.trim(),
                role: payload.designation.trim(),
                startMonth,
                endMonth: null,
                durationMonths: totalMonths,
                location: payload.location.trim(),
              },
            ];
          })()
        : [];

    dataset.candidates.unshift({
      id: candidateId,
      fullName: payload.fullName.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      location: payload.location.trim(),
      totalExperienceYears: payload.totalExperienceYears,
      currentCompany: payload.currentCompany.trim(),
      designation: payload.designation.trim(),
      currentCtcLpa: payload.currentCtcLpa,
      expectedCtcLpa: payload.expectedCtcLpa,
      noticePeriodDays: payload.noticePeriodDays,
      reasonForChange: payload.reasonForChange.trim(),
      skills: payload.skills,
      resumeUrl: payload.resumeUrl?.trim() || `https://resume.talenttap.in/${candidateId}.pdf`,
      portfolioUrl: payload.portfolioUrl?.trim() || undefined,
      workHistory,
    });

    dataset.applications.unshift({
      id: applicationId,
      jobId: job.id,
      candidateId,
      status: 'new',
      source,
      referrerName: trimmedReferrer,
      appliedAt: nowIso,
      stageChangedAt: nowIso,
    });

    dataset.activities.unshift({
      id: createId('act'),
      applicationId,
      type: 'applied',
      summary: 'Applied via TalentTap portal',
      detail: trimmedReferrer ? `Referred by ${trimmedReferrer}` : `Opening: ${job.title}`,
      actor: payload.fullName.trim(),
      createdAt: nowIso,
    });

    this.writeDataset(dataset);
    return {
      applicationId,
      candidateId,
      jobId: job.id,
      jobTitle: job.title,
      status: 'new',
    };
  }

  async saveView(view: Omit<SavedView, 'id'>): Promise<SavedView> {
    const dataset = this.readDataset();
    const saved: SavedView = {
      ...view,
      id: createId('view'),
    };
    dataset.savedViews.push(saved);
    this.writeDataset(dataset);
    return saved;
  }

  async deleteView(viewId: string): Promise<void> {
    const dataset = this.readDataset();
    dataset.savedViews = dataset.savedViews.filter((v) => v.id !== viewId);
    this.writeDataset(dataset);
  }

  async resetSampleData(): Promise<WorkspaceDataset> {
    const seeded = createSeedDataset();
    this.writeDataset(seeded);
    return structuredClone(seeded);
  }
}

export const repository: RecruiterRepository = new LocalStorageRepository();
