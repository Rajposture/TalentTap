import { z } from 'zod';
import {
  INTERVIEW_MODES,
  INTERVIEW_ROUNDS,
  REJECTION_REASONS,
  TIMEZONES,
} from './models';

export const rejectDecisionSchema = z.object({
  reason: z.enum(REJECTION_REASONS, {
    error: 'Select a reason before rejecting.',
  }),
  note: z.string().trim().max(400, 'Keep the note under 400 characters.').optional(),
});

export type RejectDecisionInput = z.infer<typeof rejectDecisionSchema>;

export const holdDecisionSchema = z.object({
  followUpDate: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^\d{4}-\d{2}-\d{2}$/.test(val),
      'Choose a valid follow-up date.'
    )
    .optional(),
  note: z.string().trim().max(400, 'Keep the note under 400 characters.').optional(),
});

export type HoldDecisionInput = z.infer<typeof holdDecisionSchema>;

export const scheduleInterviewSchema = z.object({
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose an interview date.'),
  time: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, 'Choose a start time.'),
  durationMinutes: z.number().int().min(15).max(180),
  timezone: z.enum(TIMEZONES),
  round: z.enum(INTERVIEW_ROUNDS),
  mode: z.enum(INTERVIEW_MODES),
  interviewer: z.string().trim().min(2, 'Select an interviewer.'),
  customNote: z.string().trim().max(400, 'Keep the note under 400 characters.').optional(),
});

export type ScheduleInterviewInput = z.infer<typeof scheduleInterviewSchema>;

export const savedViewSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter a short name (at least 2 characters).')
    .max(40, 'Keep view names under 40 characters.'),
});

export type SavedViewInput = z.infer<typeof savedViewSchema>;
