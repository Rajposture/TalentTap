import mongoose, { type Model, Schema } from 'mongoose';
import type {
  Activity,
  Application,
  Candidate,
  Interview,
  Job,
  Note,
  SavedView,
  WorkHistoryItem,
} from '../domain/models.js';

const WorkHistorySchema = new Schema<WorkHistoryItem>(
  {
    id: { type: String, required: true },
    company: { type: String, required: true },
    role: { type: String, required: true },
    startMonth: { type: String, required: true },
    endMonth: { type: String, default: null },
    durationMonths: { type: Number, required: true },
    location: { type: String, required: false },
  },
  { _id: false }
);

const JobSchema = new Schema<Job>(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    department: { type: String, required: true },
    location: { type: String, required: true },
    workMode: { type: String, enum: ['Hybrid', 'Remote', 'On-site'], required: true },
    minCtcLpa: { type: Number, required: true },
    maxCtcLpa: { type: Number, required: true },
    hiringManager: { type: String, required: true },
    openedAt: { type: String, required: true },
  },
  { versionKey: false }
);

const CandidateSchema = new Schema<Candidate>(
  {
    id: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true },
    email: { type: String, required: true, index: true },
    phone: { type: String, required: true },
    location: { type: String, required: true },
    totalExperienceYears: { type: Number, required: true },
    currentCompany: { type: String, required: true },
    designation: { type: String, required: true },
    currentCtcLpa: { type: Number, default: null },
    expectedCtcLpa: { type: Number, default: null },
    noticePeriodDays: { type: Number, required: true },
    reasonForChange: { type: String, required: true },
    skills: { type: [String], default: [] },
    resumeUrl: { type: String, required: true },
    portfolioUrl: { type: String, required: false },
    workHistory: { type: [WorkHistorySchema], default: [] },
  },
  { versionKey: false }
);

const ApplicationSchema = new Schema<Application>(
  {
    id: { type: String, required: true, unique: true, index: true },
    jobId: { type: String, required: true, index: true },
    candidateId: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ['new', 'shortlisted', 'on_hold', 'scheduled', 'rejected'],
      required: true,
      index: true,
    },
    source: { type: String, required: true },
    referrerName: { type: String, required: false },
    appliedAt: { type: String, required: true },
    stageChangedAt: { type: String, required: true },
    followUpDate: { type: String, required: false },
    rejectionReason: { type: String, required: false },
    rejectionNote: { type: String, required: false },
  },
  { versionKey: false }
);

ApplicationSchema.index({ jobId: 1, status: 1 });

const InterviewSchema = new Schema<Interview>(
  {
    id: { type: String, required: true, unique: true, index: true },
    applicationId: { type: String, required: true, index: true },
    candidateId: { type: String, required: true },
    jobId: { type: String, required: true },
    date: { type: String, required: true, index: true },
    time: { type: String, required: true },
    durationMinutes: { type: Number, required: true },
    timezone: { type: String, required: true },
    round: { type: String, required: true },
    mode: { type: String, required: true },
    interviewer: { type: String, required: true, index: true },
    messagePreview: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const NoteSchema = new Schema<Note>(
  {
    id: { type: String, required: true, unique: true },
    applicationId: { type: String, required: true, unique: true, index: true },
    content: { type: String, default: '' },
    updatedAt: { type: String, required: true },
    author: { type: String, required: true },
  },
  { versionKey: false }
);

const ActivitySchema = new Schema<Activity>(
  {
    id: { type: String, required: true, unique: true },
    applicationId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    summary: { type: String, required: true },
    detail: { type: String, required: false },
    actor: { type: String, required: true },
    createdAt: { type: String, required: true, index: true },
    fromStatus: { type: String, required: false },
    toStatus: { type: String, required: false },
  },
  { versionKey: false }
);

const SavedViewSchema = new Schema<SavedView>(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    jobId: { type: String, required: true },
    status: { type: String, required: true },
    search: { type: String, default: '' },
    locations: { type: [String], default: [] },
    sources: { type: [String], default: [] },
    minExp: { type: Number, default: null },
    maxExp: { type: Number, default: null },
    maxNoticeDays: { type: Number, default: null },
    sortBy: { type: String, required: true },
    sortDir: { type: String, enum: ['asc', 'desc'], required: true },
  },
  { versionKey: false }
);

function getOrCreateModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}

export const JobModel = getOrCreateModel<Job>('Job', JobSchema);
export const CandidateModel = getOrCreateModel<Candidate>('Candidate', CandidateSchema);
export const ApplicationModel = getOrCreateModel<Application>('Application', ApplicationSchema);
export const InterviewModel = getOrCreateModel<Interview>('Interview', InterviewSchema);
export const NoteModel = getOrCreateModel<Note>('Note', NoteSchema);
export const ActivityModel = getOrCreateModel<Activity>('Activity', ActivitySchema);
export const SavedViewModel = getOrCreateModel<SavedView>('SavedView', SavedViewSchema);
