import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { getAdminConfig } from '../auth.js';
import { MemoryBackendStore } from '../db/store.js';

describe('TalentTap REST API', () => {
  let store: MemoryBackendStore;

  beforeEach(() => {
    store = new MemoryBackendStore();
  });

  async function loginAsAdmin(app: ReturnType<typeof createApp>): Promise<string> {
    const config = getAdminConfig();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: config.email, password: config.password });
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    return res.body.token as string;
  }

  it('guards admin workspace behind auth and authenticates valid admin credentials', async () => {
    const app = createApp(store);

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.storageMode).toBe('memory');

    // Unauthenticated workspace access is rejected
    const unauth = await request(app).get('/api/workspace');
    expect(unauth.status).toBe(401);

    // Invalid password fails cleanly
    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@talenttap.in', password: 'wrong-password' });
    expect(badLogin.status).toBe(401);

    // Valid login succeeds and unlocks /auth/me + /workspace
    const token = await loginAsAdmin(app);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.admin.role).toBe('Recruiter Admin');

    const workspace = await request(app)
      .get('/api/workspace')
      .set('Authorization', `Bearer ${token}`);
    expect(workspace.status).toBe(200);
    expect(workspace.body.jobs.length).toBeGreaterThanOrEqual(4);
    expect(workspace.body.applications.length).toBeGreaterThanOrEqual(50);
  });

  it('allows public job browsing and candidate application submission into the live pipeline', async () => {
    const app = createApp(store);

    const jobsRes = await request(app).get('/api/jobs');
    expect(jobsRes.status).toBe(200);
    expect(jobsRes.body.length).toBeGreaterThanOrEqual(4);

    const applyRes = await request(app)
      .post('/api/apply')
      .send({
        jobId: 'job-frontend-senior',
        fullName: 'Ananya Kulkarni',
        email: 'ananya.kulkarni@example.in',
        phone: '+91 98201 44556',
        location: 'Bengaluru',
        totalExperienceYears: 4.2,
        currentCompany: 'Razorpay',
        designation: 'Senior UI Engineer',
        currentCtcLpa: 24,
        expectedCtcLpa: 31,
        noticePeriodDays: 30,
        reasonForChange: 'Excited to craft high-precision interfaces at TimeTappers.',
        skills: ['React', 'TypeScript', 'Design Systems'],
        referrerName: 'Kavya Iyer',
      });
    expect(applyRes.status).toBe(201);
    expect(applyRes.body.status).toBe('new');

    const token = await loginAsAdmin(app);
    const workspace = await request(app)
      .get('/api/workspace')
      .set('Authorization', `Bearer ${token}`);
    const created = (workspace.body.candidates as Array<{ fullName: string }>).find(
      (c) => c.fullName === 'Ananya Kulkarni'
    );
    expect(created).toBeDefined();
  });

  it('enforces rejection reason and supports status updates plus undo restore', async () => {
    const app = createApp(store);
    const token = await loginAsAdmin(app);

    // Reject without reason fails with 400
    const badReject = await request(app)
      .patch('/api/applications/app-cand-02/status')
      .set('Authorization', `Bearer ${token}`)
      .send({ toStatus: 'rejected' });
    expect(badReject.status).toBe(400);

    // Valid shortlist succeeds
    const shortlist = await request(app)
      .patch('/api/applications/app-cand-02/status')
      .set('Authorization', `Bearer ${token}`)
      .send({ toStatus: 'shortlisted' });
    expect(shortlist.status).toBe(200);
    expect(shortlist.body.updatedApplication.status).toBe('shortlisted');

    // Undo via restore endpoint restores original status
    const restore = await request(app)
      .post('/api/applications/restore')
      .set('Authorization', `Bearer ${token}`)
      .send({
        snapshots: [shortlist.body.previousApplication],
        summary: 'Undid status change',
      });
    expect(restore.status).toBe(204);

    const after = await request(app)
      .get('/api/applications?jobId=job-frontend-senior')
      .set('Authorization', `Bearer ${token}`);
    const restored = (after.body as Array<{ id: string; status: string }>).find(
      (a) => a.id === 'app-cand-02'
    );
    expect(restored?.status).toBe('new');
  });

  it('schedules interviews, saves notes, imports candidates, and resets sample data', async () => {
    const app = createApp(store);
    const token = await loginAsAdmin(app);

    const schedule = await request(app)
      .post('/api/applications/app-cand-02/interviews')
      .set('Authorization', `Bearer ${token}`)
      .send({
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
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'Great UI craft in portfolio review.' });
    expect(note.status).toBe(200);
    expect(note.body.content).toBe('Great UI craft in portfolio review.');

    const imported = await request(app)
      .post('/api/applications/import')
      .set('Authorization', `Bearer ${token}`)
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

    const reset = await request(app).post('/api/reset').set('Authorization', `Bearer ${token}`);
    expect(reset.status).toBe(200);
    expect(reset.body.applications.length).toBe(54);
  });
});
