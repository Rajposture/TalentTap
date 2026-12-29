import type {
  Activity,
  Application,
  Job,
  Note,
  SavedView,
  WorkspaceDataset,
} from '@/domain/models';
import { useAuthStore } from '@/state/authStore';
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

/**
 * REST API adapter targeting the Express + MongoDB backend partition (`backend/`).
 * Activated automatically when `VITE_API_BASE_URL` is configured, requiring zero UI changes.
 */
export class HttpRepository implements RecruiterRepository {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  private async request<T>(
    path: string,
    init?: RequestInit & { requireAuth?: boolean }
  ): Promise<T> {
    const requireAuth = init?.requireAuth ?? true;
    const token = useAuthStore.getState().token;
    const authHeaders: Record<string, string> =
      requireAuth && token ? { Authorization: `Bearer ${token}` } : {};

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
          ...(init?.headers ?? {}),
        },
        ...init,
      });
    } catch (error) {
      throw new RepositoryError(
        'NETWORK',
        'Could not reach the TalentTap API server. Check that the backend is running and try again.',
        { cause: error }
      );
    }

    if (!response.ok) {
      let message = `Request failed (${response.status})`;
      try {
        const body = (await response.json()) as { error?: string; message?: string };
        message = body.error ?? body.message ?? message;
      } catch {
        // Use HTTP status fallback
      }
      if (response.status === 401) {
        useAuthStore.getState().clearSession();
        throw new RepositoryError('UNAUTHORIZED', message);
      }
      throw new RepositoryError(response.status === 404 ? 'NOT_FOUND' : 'NETWORK', message);
    }

    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  }

  getJobs(): Promise<Job[]> {
    return this.request<Job[]>('/jobs', { requireAuth: false });
  }

  getDataset(): Promise<WorkspaceDataset> {
    return this.request<WorkspaceDataset>('/workspace');
  }

  getActivities(applicationId: string): Promise<Activity[]> {
    return this.request<Activity[]>(
      `/applications/${encodeURIComponent(applicationId)}/activities`
    );
  }

  updateApplicationStatus(payload: StatusTransitionPayload): Promise<StatusTransitionResult> {
    const { applicationId, ...body } = payload;
    return this.request<StatusTransitionResult>(
      `/applications/${encodeURIComponent(applicationId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      }
    );
  }

  bulkUpdateApplicationStatus(payload: BulkStatusPayload): Promise<BulkStatusResult> {
    return this.request<BulkStatusResult>('/applications/bulk-status', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async restoreApplications(snapshots: Application[], summary: string): Promise<void> {
    await this.request<void>('/applications/restore', {
      method: 'POST',
      body: JSON.stringify({ snapshots, summary }),
    });
  }

  scheduleInterview(payload: ScheduleInterviewPayload): Promise<ScheduleInterviewResult> {
    const { applicationId, ...body } = payload;
    return this.request<ScheduleInterviewResult>(
      `/applications/${encodeURIComponent(applicationId)}/interviews`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      }
    );
  }

  saveNote(applicationId: string, content: string, author?: string): Promise<Note> {
    return this.request<Note>(`/applications/${encodeURIComponent(applicationId)}/notes`, {
      method: 'PUT',
      body: JSON.stringify({ content, author }),
    });
  }

  async importCandidates(jobId: string, entries: ImportCandidateEntry[]): Promise<number> {
    const res = await this.request<{ importedCount: number }>('/applications/import', {
      method: 'POST',
      body: JSON.stringify({ jobId, entries }),
    });
    return res.importedCount;
  }

  submitPublicApplication(payload: PublicApplicationPayload): Promise<PublicApplicationResult> {
    return this.request<PublicApplicationResult>('/apply', {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: false,
    });
  }

  saveView(view: Omit<SavedView, 'id'>): Promise<SavedView> {
    return this.request<SavedView>('/saved-views', {
      method: 'POST',
      body: JSON.stringify(view),
    });
  }

  async deleteView(viewId: string): Promise<void> {
    await this.request<void>(`/saved-views/${encodeURIComponent(viewId)}`, {
      method: 'DELETE',
    });
  }

  resetSampleData(): Promise<WorkspaceDataset> {
    return this.request<WorkspaceDataset>('/reset', {
      method: 'POST',
    });
  }
}
