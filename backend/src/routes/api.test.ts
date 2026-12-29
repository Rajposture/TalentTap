import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { MemoryBackendStore } from '../db/store.js';

describe('TalentTap REST API', () => {
  let store: MemoryBackendStore;

  beforeEach(() => {
    store = new MemoryBackendStore();
  });

  it('returns health status and seeded workspace dataset', async () => {
    const app = createApp(store);

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.storageMode).toBe('memory');

    const workspace = await request(app).get('/api/workspace');
    expect(workspace.status).toBe(200);
    expect(workspace.body.jobs.length).toBeGreaterThanOrEqual(4);
    expect(workspace.body.applications.length).toBeGreaterThanOrEqual(50);
  });

  it('enforces rejection reason and supports status updates plus undo restore', async () => {
    const app = createApp(store);

    // Reject without reason fails with 400
    const badReject = await request(app)
      .patch('/api/applications/app-cand-02/status')
      .send({ toStatus: 'rejected' });
    expect(badReject.status).toBe(400);

    // Valid shortlist succeeds
    const shortlist = await request(app)
      .patch('/api/applications/app-cand-02/status')
      .send({ toStatus: 'shortlisted' });
    expect(shortlist.status).toBe(200);
    expect(shortlist.body.updatedApplication.status).toBe('shortlisted');

    // Undo via restore endpoint restores original status
    const restore = await request(app)
      .post('/api/applications/restore')
      .send({
        snapshots: [shortlist.body.previousApplication],
        summary: 'Undid status change',
      });
    expect(restore.status).toBe(204);

    const after = await request(app).get('/api/applications?jobId=job-frontend-senior');
    const restored = (after.body as Array<{ id: string; status: string }>).find(
      (a) => a.id === 'app-cand-02'
    );
    expect(restored?.status).toBe('new');
  });

  it('schedules interviews, saves notes, imports candidates, and resets sample data', async () => {
    const app = createApp(store);

    const schedule = await request(app).post('/api/applications/app-cand-02/interviews').send({
      date: '2026-12-30',
      time: '16:30',
      durationMinutes: 45,
      timezone: 'Asia/Kolkata (IST, UTC+5:30)',
      round: 'Technical Round',
      mode: 'Google Meet',
      interviewer: 'Rohan Kulkarni (Engineering Manager)',
      messagePreview: 'Hi Rishabh, your Technical Round is scheduled.',
    });
    expect(schedule.status).toBe(201);
    expect(schedule.body.updatedApplication.status).toBe('scheduled');

    const note = await request(app)
      .put('/api/applications/app-cand-02/notes')
      .send({ content: 'Great UI craft in portfolio review.' });
    expect(note.status).toBe(200);
    expect(note.body.content).toBe('Great UI craft in portfolio review.');

    const imported = await request(app)
      .post('/api/applications/import')
      .send({
        jobId: 'job-frontend-senior',
        entries: [
          {
            source: 'CSV Import',
            candidate: {
              fullName: 'Kiran Deshmukh',
              email: 'kiran.deshmukh@example.in',
              phone: '+91 98222 11223',
              location: 'Pune',
              totalExperienceYears: 4,
              currentCompany: 'Acme Tech',
              designation: 'Frontend Engineer',
              currentCtcLpa: 20,
              expectedCtcLpa: 25,
              noticePeriodDays: 30,
              reasonForChange: 'Looking for growth.',
              skills: ['React', 'TypeScript'],
              resumeUrl: 'https://example.invalid/kiran.pdf',
              workHistory: [],
            },
          },
        ],
      });
    expect(imported.status).toBe(201);
    expect(imported.body.importedCount).toBe(1);

    const reset = await request(app).post('/api/reset');
    expect(reset.status).toBe(200);
    expect(reset.body.applications.length).toBe(54);
  });
});
