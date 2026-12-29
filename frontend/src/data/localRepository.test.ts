import { beforeEach, describe, expect, it } from 'vitest';
import { LocalStorageRepository } from './localRepository';

describe('LocalStorageRepository persistence and recovery', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('seeds sample data, persists status changes and undo across instances, and resets cleanly', async () => {
    const repoA = new LocalStorageRepository();
    const initial = await repoA.getDataset();
    expect(initial.applications.length).toBe(54);

    const moved = await repoA.updateApplicationStatus({
      applicationId: 'app-cand-02',
      toStatus: 'shortlisted',
    });
    expect(moved.updatedApplication.status).toBe('shortlisted');

    // Simulate page reload with a fresh repository instance
    const repoB = new LocalStorageRepository();
    const reloaded = await repoB.getDataset();
    const found = reloaded.applications.find((a) => a.id === 'app-cand-02');
    expect(found?.status).toBe('shortlisted');

    // Undo restores previous state
    await repoB.restoreApplications([moved.previousApplication], 'Undid move to Shortlisted');
    const afterUndo = await repoB.getDataset();
    expect(afterUndo.applications.find((a) => a.id === 'app-cand-02')?.status).toBe('new');

    // Reset restores full clean seed
    await repoB.saveNote('app-cand-02', 'Temporary note');
    const reset = await repoB.resetSampleData();
    expect(reset.notes.find((n) => n.applicationId === 'app-cand-02')).toBeUndefined();
  });

  it('persists scheduled interviews, CSV imports, and saved views', async () => {
    const repo = new LocalStorageRepository();

    const scheduled = await repo.scheduleInterview({
      applicationId: 'app-cand-08',
      date: '2026-12-31',
      time: '10:30',
      durationMinutes: 45,
      timezone: 'Asia/Kolkata (IST, UTC+5:30)',
      round: 'Technical Round',
      mode: 'Google Meet',
      interviewer: 'Rohan Kulkarni (Engineering Manager)',
      messagePreview: 'Hi Devansh, see you at 10:30 IST.',
    });
    expect(scheduled.updatedApplication.status).toBe('scheduled');

    const count = await repo.importCandidates('job-frontend-senior', [
      {
        source: 'CSV Import',
        candidate: {
          fullName: 'Nisha Verma',
          email: 'nisha.verma@example.in',
          phone: '+91 98111 22233',
          location: 'Bengaluru',
          totalExperienceYears: 4.5,
          currentCompany: 'Linear',
          designation: 'Senior UI Engineer',
          currentCtcLpa: 24,
          expectedCtcLpa: 31,
          noticePeriodDays: 30,
          reasonForChange: 'Excited about craft.',
          skills: ['React', 'TypeScript'],
          resumeUrl: 'https://example.invalid/nisha.pdf',
          workHistory: [],
        },
      },
    ]);
    expect(count).toBe(1);

    const view = await repo.saveView({
      name: 'Bengaluru only',
      jobId: 'job-frontend-senior',
      status: 'all',
      search: '',
      locations: ['Bengaluru'],
      sources: [],
      minExp: null,
      maxExp: null,
      maxNoticeDays: null,
      sortBy: 'appliedAt',
      sortDir: 'desc',
    });
    expect(view.id).toBeTruthy();

    const after = await repo.getDataset();
    expect(after.applications.length).toBe(55);
    expect(after.savedViews.some((v) => v.id === view.id)).toBe(true);

    await repo.deleteView(view.id);
    const afterDelete = await repo.getDataset();
    expect(afterDelete.savedViews.some((v) => v.id === view.id)).toBe(false);
  });

  it('recovers gracefully if localStorage contains an outdated schema version', async () => {
    window.localStorage.setItem(
      'talenttap.workspace.v1',
      JSON.stringify({ schemaVersion: 999, broken: true })
    );
    const repo = new LocalStorageRepository();
    const dataset = await repo.getDataset();
    expect(dataset.schemaVersion).toBe(1);
    expect(dataset.applications.length).toBe(54);
  });
});
