import { z } from 'zod';

const applicationStatusSchema = z.enum(['new', 'shortlisted', 'on_hold', 'scheduled', 'rejected']);

const rejectionReasonSchema = z.enum([
  'Role mismatch',
  'Experience level mismatch',
  'Compensation outside budget',
  'Notice period too long',
  'Location / work mode mismatch',
  'Withdrew application',
  'Position filled',
]);

const interviewRoundSchema = z.enum([
  'Recruiter Screen',
  'Hiring Manager',
  'Portfolio / Design Review',
  'Technical Round',
  'Final Panel',
]);

const interviewModeSchema = z.enum(['Google Meet', 'Zoom', 'Phone', 'In person']);

const sourceSchema = z.enum([
  'TimeTappers Referral',
  'Direct',
  'LinkedIn',
  'Live Session',
  'Profile Review',
  'CSV Import',
]);

export const updateStatusBodySchema = z
  .object({
    toStatus: applicationStatusSchema,
    followUpDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'followUpDate must be YYYY-MM-DD')
      .optional(),
    rejectionReason: rejectionReasonSchema.optional(),
    rejectionNote: z.string().trim().max(400).optional(),
    actor: z.string().trim().min(1).max(80).optional(),
  })
  .refine((data) => data.toStatus !== 'rejected' || Boolean(data.rejectionReason), {
    message: 'A rejection reason is required when moving an application to Rejected.',
    path: ['rejectionReason'],
  });

export const bulkStatusBodySchema = z
  .object({
    applicationIds: z.array(z.string().min(1)).min(1, 'Select at least one application.'),
    toStatus: applicationStatusSchema,
    followUpDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    rejectionReason: rejectionReasonSchema.optional(),
    rejectionNote: z.string().trim().max(400).optional(),
    actor: z.string().trim().min(1).max(80).optional(),
  })
  .refine((data) => data.toStatus !== 'rejected' || Boolean(data.rejectionReason), {
    message: 'A rejection reason is required for bulk rejection.',
    path: ['rejectionReason'],
  });

export const restoreBodySchema = z.object({
  snapshots: z.array(
    z.object({
      id: z.string().min(1),
      jobId: z.string().min(1),
      candidateId: z.string().min(1),
      status: applicationStatusSchema,
      source: sourceSchema,
      referrerName: z.string().optional(),
      appliedAt: z.string().min(1),
      stageChangedAt: z.string().min(1),
      followUpDate: z.string().optional(),
      rejectionReason: rejectionReasonSchema.optional(),
      rejectionNote: z.string().optional(),
    })
  ),
  summary: z.string().trim().min(1).max(160),
});

export const scheduleInterviewBodySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be HH:mm'),
  durationMinutes: z.number().int().min(15).max(180),
  timezone: z.string().trim().min(2).max(80),
  round: interviewRoundSchema,
  mode: interviewModeSchema,
  interviewer: z.string().trim().min(2).max(120),
  messagePreview: z.string().trim().min(5).max(1000),
  actor: z.string().trim().min(1).max(80).optional(),
});

export const saveNoteBodySchema = z.object({
  content: z.string().max(4000),
  author: z.string().trim().min(1).max(80).optional(),
});

const workHistoryItemSchema = z.object({
  id: z.string().min(1),
  company: z.string().trim().min(1),
  role: z.string().trim().min(1),
  startMonth: z.string().min(4),
  endMonth: z.string().nullable(),
  durationMonths: z.number().int().min(0),
  location: z.string().optional(),
});

export const importCandidatesBodySchema = z.object({
  jobId: z.string().min(1),
  entries: z
    .array(
      z.object({
        source: sourceSchema,
        referrerName: z.string().optional(),
        candidate: z.object({
          fullName: z.string().trim().min(2),
          email: z.string().email(),
          phone: z.string().min(4),
          location: z.string().min(1),
          totalExperienceYears: z.number().min(0).max(50),
          currentCompany: z.string().min(1),
          designation: z.string().min(1),
          currentCtcLpa: z.number().min(0).nullable(),
          expectedCtcLpa: z.number().min(0).nullable(),
          noticePeriodDays: z.number().int().min(0).max(180),
          reasonForChange: z.string().min(1),
          skills: z.array(z.string()),
          resumeUrl: z.string().min(1),
          portfolioUrl: z.string().optional(),
          workHistory: z.array(workHistoryItemSchema),
        }),
      })
    )
    .min(1),
});

export const saveViewBodySchema = z.object({
  name: z.string().trim().min(2).max(40),
  jobId: z.string().min(1),
  status: z.enum(['all', 'new', 'shortlisted', 'on_hold', 'scheduled', 'rejected']),
  search: z.string(),
  locations: z.array(z.string()),
  sources: z.array(sourceSchema),
  minExp: z.number().nullable(),
  maxExp: z.number().nullable(),
  maxNoticeDays: z.number().nullable(),
  sortBy: z.enum(['appliedAt', 'fullName', 'experience', 'currentCtc', 'averageTenure', 'status']),
  sortDir: z.enum(['asc', 'desc']),
});

export const adminLoginBodySchema = z.object({
  email: z.string().trim().email('Enter a valid admin email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

export const publicApplyBodySchema = z.object({
  jobId: z.string().trim().min(1, 'Select a job opening.'),
  fullName: z.string().trim().min(2, 'Enter your full name.').max(120),
  email: z.string().trim().email('Enter a valid email address.'),
  phone: z.string().trim().min(6, 'Enter a valid phone number.').max(30),
  location: z.string().trim().min(2, 'Enter your city or location.').max(80),
  totalExperienceYears: z.number().min(0).max(50),
  currentCompany: z.string().trim().min(1, 'Enter your current company or college.').max(120),
  designation: z.string().trim().min(2, 'Enter your current role or degree.').max(120),
  currentCtcLpa: z.number().min(0).max(200).nullable(),
  expectedCtcLpa: z.number().min(0).max(250).nullable(),
  noticePeriodDays: z.number().int().min(0).max(180),
  reasonForChange: z
    .string()
    .trim()
    .min(10, 'Share a short reason for exploring this role.')
    .max(600),
  skills: z.array(z.string().trim().min(1).max(40)).min(1, 'Add at least one skill.').max(15),
  resumeUrl: z
    .string()
    .trim()
    .url('Enter a valid resume URL (https://...)')
    .optional()
    .or(z.literal('')),
  portfolioUrl: z
    .string()
    .trim()
    .url('Enter a valid portfolio URL (https://...)')
    .optional()
    .or(z.literal('')),
  referrerName: z.string().trim().max(80).optional().or(z.literal('')),
});
