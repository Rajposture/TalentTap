import { Router } from 'express';
import type { BackendStore } from '../db/store.js';
import {
  bulkStatusBodySchema,
  importCandidatesBodySchema,
  restoreBodySchema,
  saveNoteBodySchema,
  saveViewBodySchema,
  scheduleInterviewBodySchema,
  updateStatusBodySchema,
} from '../domain/validation.js';

export function createApiRouter(store: BackendStore): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'talenttap-api',
      storageMode: store.mode,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/workspace', async (_req, res) => {
    const dataset = await store.getDataset();
    res.json(dataset);
  });

  router.get('/jobs', async (_req, res) => {
    const dataset = await store.getDataset();
    res.json(dataset.jobs);
  });

  router.get('/applications', async (req, res) => {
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

  router.get('/applications/:id/activities', async (req, res) => {
    const activities = await store.getActivities(req.params.id);
    res.json(activities);
  });

  router.patch('/applications/:id/status', async (req, res) => {
    const parsed = updateStatusBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid status update payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    const result = await store.updateApplicationStatus({
      applicationId: req.params.id,
      ...parsed.data,
    });
    res.json(result);
  });

  router.post('/applications/bulk-status', async (req, res) => {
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

  router.post('/applications/restore', async (req, res) => {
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

  router.post('/applications/:id/interviews', async (req, res) => {
    const parsed = scheduleInterviewBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid interview payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    const result = await store.scheduleInterview({
      applicationId: req.params.id,
      ...parsed.data,
    });
    res.status(201).json(result);
  });

  router.put('/applications/:id/notes', async (req, res) => {
    const parsed = saveNoteBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid note payload.',
        issues: parsed.error.issues,
      });
      return;
    }

    const note = await store.saveNote(req.params.id, parsed.data.content, parsed.data.author);
    res.json(note);
  });

  router.post('/applications/import', async (req, res) => {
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

  router.post('/saved-views', async (req, res) => {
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

  router.delete('/saved-views/:id', async (req, res) => {
    await store.deleteView(req.params.id);
    res.status(204).send();
  });

  router.post('/reset', async (_req, res) => {
    const dataset = await store.resetSampleData();
    res.json(dataset);
  });

  return router;
}
