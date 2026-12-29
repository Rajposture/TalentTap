import { Router } from 'express';
import {
  extractBearerToken,
  requireAdminAuth,
  signAdminToken,
  verifyAdminCredentials,
  verifyAdminToken,
} from '../auth.js';
import type { BackendStore } from '../db/store.js';
import {
  adminLoginBodySchema,
  bulkStatusBodySchema,
  importCandidatesBodySchema,
  publicApplyBodySchema,
  restoreBodySchema,
  saveNoteBodySchema,
  saveViewBodySchema,
  scheduleInterviewBodySchema,
  updateStatusBodySchema,
} from '../domain/validation.js';

export function createApiRouter(store: BackendStore): Router {
  const router = Router();

  /* ==================== Public Routes ==================== */

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'talenttap-api',
      storageMode: store.mode,
      timestamp: new Date().toISOString(),
    });
  });

  router.post('/auth/login', (req, res) => {
    const parsed = adminLoginBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid login credentials.',
      });
      return;
    }

    const admin = verifyAdminCredentials(parsed.data.email, parsed.data.password);
    if (!admin) {
      res.status(401).json({
        error: 'Incorrect admin email or password. Check your credentials and try again.',
      });
      return;
    }

    const token = signAdminToken(admin);
    res.json({ token, admin });
  });

  router.get('/auth/me', (req, res) => {
    const token = extractBearerToken(req);
    const admin = token ? verifyAdminToken(token) : null;
    if (!admin) {
      res.status(401).json({ error: 'Not signed in.' });
      return;
    }
    res.json({ admin });
  });

  router.post('/auth/logout', (_req, res) => {
    res.status(204).send();
  });

  router.get('/jobs', async (_req, res) => {
    const jobs = await store.getJobs();
    res.json(jobs);
  });

  router.post('/apply', async (req, res) => {
    const parsed = publicApplyBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Please review the application form fields.',
        issues: parsed.error.issues,
      });
      return;
    }

    const result = await store.submitPublicApplication(parsed.data);
    res.status(201).json(result);
  });

  /* ==================== Protected Admin Routes ==================== */

  router.get('/workspace', requireAdminAuth, async (_req, res) => {
    const dataset = await store.getDataset();
    res.json(dataset);
  });

  router.get('/applications', requireAdminAuth, async (req, res) => {
    const dataset = await store.getDataset();
    const jobId = typeof req.query.jobId === 'string' ? req.query.jobId : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;

    const filtered = dataset.applications.filter((app) => {
      if (jobId && jobId !== 'all' && app.jobId !== jobId) return false;
      if (status && status !== 'all' && app.status !== status) return false;
      return true;
    });

    res.json(filtered);
  });

  router.get('/applications/:id/activities', requireAdminAuth, async (req, res) => {
    const activities = await store.getActivities(String(req.params.id));
    res.json(activities);
  });

  router.patch('/applications/:id/status', requireAdminAuth, async (req, res) => {
    const parsed = updateStatusBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid status update payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    const result = await store.updateApplicationStatus({
      applicationId: String(req.params.id),
      ...parsed.data,
    });
    res.json(result);
  });

  router.post('/applications/bulk-status', requireAdminAuth, async (req, res) => {
    const parsed = bulkStatusBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid bulk status payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    const result = await store.bulkUpdateApplicationStatus(parsed.data);
    res.json(result);
  });

  router.post('/applications/restore', requireAdminAuth, async (req, res) => {
    const parsed = restoreBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid restore payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    await store.restoreApplications(parsed.data.snapshots, parsed.data.summary);
    res.status(204).send();
  });

  router.post('/applications/:id/interviews', requireAdminAuth, async (req, res) => {
    const parsed = scheduleInterviewBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid interview payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    const result = await store.scheduleInterview({
      applicationId: String(req.params.id),
      ...parsed.data,
    });
    res.status(201).json(result);
  });

  router.put('/applications/:id/notes', requireAdminAuth, async (req, res) => {
    const parsed = saveNoteBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid note payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    const note = await store.saveNote(
      String(req.params.id),
      parsed.data.content,
      parsed.data.author
    );
    res.json(note);
  });

  router.post('/applications/import', requireAdminAuth, async (req, res) => {
    const parsed = importCandidatesBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid import payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    const importedCount = await store.importCandidates(parsed.data.jobId, parsed.data.entries);
    res.status(201).json({ importedCount });
  });

  router.post('/saved-views', requireAdminAuth, async (req, res) => {
    const parsed = saveViewBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid saved view payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    const view = await store.saveView(parsed.data);
    res.status(201).json(view);
  });

  router.delete('/saved-views/:id', requireAdminAuth, async (req, res) => {
    await store.deleteView(String(req.params.id));
    res.status(204).send();
  });

  router.post('/reset', requireAdminAuth, async (_req, res) => {
    const dataset = await store.resetSampleData();
    res.json(dataset);
  });

  return router;
}
