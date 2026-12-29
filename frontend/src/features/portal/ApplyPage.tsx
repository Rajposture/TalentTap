import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, Briefcase, CheckCircle2, Send, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { recruiterRepository } from '@/data';
import type { PublicApplicationResult } from '@/data/repository';

const applyFormSchema = z.object({
  jobId: z.string().min(1, 'Select a job opening.'),
  fullName: z.string().trim().min(2, 'Enter your full name.').max(120),
  email: z.string().trim().email('Enter a valid email address.'),
  phone: z.string().trim().min(6, 'Enter a valid phone number.').max(30),
  location: z.string().trim().min(2, 'Enter your current city.').max(80),
  totalExperienceYears: z.string().refine((val) => {
    const num = Number(val);
    return val.trim() !== '' && Number.isFinite(num) && num >= 0 && num <= 50;
  }, 'Enter experience between 0 and 50 years.'),
  currentCompany: z.string().trim().min(1, 'Enter your current company or college.').max(120),
  designation: z.string().trim().min(2, 'Enter your current role or degree.').max(120),
  currentCtcLpa: z.string().refine((val) => {
    if (val.trim() === '') return true;
    const num = Number(val);
    return Number.isFinite(num) && num >= 0 && num <= 200;
  }, 'Enter a valid CTC in LPA (0–200).'),
  expectedCtcLpa: z.string().refine((val) => {
    if (val.trim() === '') return true;
    const num = Number(val);
    return Number.isFinite(num) && num >= 0 && num <= 250;
  }, 'Enter a valid expected CTC in LPA (0–250).'),
  noticePeriodDays: z.string().refine((val) => {
    const num = Number(val);
    return val.trim() !== '' && Number.isInteger(num) && num >= 0 && num <= 180;
  }, 'Enter notice period in days (0–180).'),
  skillsText: z.string().trim().min(2, 'List at least one skill (comma-separated).'),
  reasonForChange: z
    .string()
    .trim()
    .min(10, 'Share a short note on why you are exploring this opening (at least 10 characters).')
    .max(600),
  resumeUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^https?:\/\/.+/.test(val),
      'Enter a valid https:// resume URL or leave blank.'
    ),
  referrerName: z.string().trim().max(80),
});

type ApplyFormValues = z.infer<typeof applyFormSchema>;

export function ApplyPage() {
  const queryClient = useQueryClient();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{
    result: PublicApplicationResult;
    fullName: string;
    email: string;
  } | null>(null);

  const jobsQuery = useQuery({
    queryKey: ['public-jobs'],
    queryFn: () => recruiterRepository.getJobs(),
  });

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ApplyFormValues>({
    resolver: zodResolver(applyFormSchema),
    defaultValues: {
      jobId: '',
      fullName: '',
      email: '',
      phone: '',
      location: '',
      totalExperienceYears: '2.5',
      currentCompany: '',
      designation: '',
      currentCtcLpa: '',
      expectedCtcLpa: '',
      noticePeriodDays: '30',
      skillsText: '',
      reasonForChange: '',
      resumeUrl: '',
      referrerName: '',
    },
  });

  const selectedJobId = watch('jobId');
  const jobs = jobsQuery.data ?? [];

  useEffect(() => {
    const firstJob = jobs[0];
    if (!selectedJobId && firstJob) {
      setValue('jobId', firstJob.id);
    }
  }, [jobs, selectedJobId, setValue]);

  const selectedJob = jobs.find((j) => j.id === selectedJobId) ?? null;

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      const skills = values.skillsText
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15);

      if (skills.length === 0) {
        setSubmitError('Please enter at least one skill separated by commas.');
        setSubmitting(false);
        return;
      }

      const result = await recruiterRepository.submitPublicApplication({
        jobId: values.jobId,
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        location: values.location,
        totalExperienceYears: Number(values.totalExperienceYears),
        currentCompany: values.currentCompany,
        designation: values.designation,
        currentCtcLpa: values.currentCtcLpa.trim() === '' ? null : Number(values.currentCtcLpa),
        expectedCtcLpa: values.expectedCtcLpa.trim() === '' ? null : Number(values.expectedCtcLpa),
        noticePeriodDays: Number(values.noticePeriodDays),
        reasonForChange: values.reasonForChange,
        skills,
        resumeUrl: values.resumeUrl.trim() || undefined,
        referrerName: values.referrerName.trim() || undefined,
      });

      await queryClient.invalidateQueries({ queryKey: ['workspace'] });
      toast.success('Application submitted to TalentTap.');
      setSubmitted({
        result,
        fullName: values.fullName,
        email: values.email,
      });
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Could not submit your application. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  });

  const handleApplyAnother = () => {
    setSubmitted(null);
    setSubmitError(null);
    reset({
      jobId: jobs[0]?.id ?? '',
      fullName: '',
      email: '',
      phone: '',
      location: '',
      totalExperienceYears: '2.5',
      currentCompany: '',
      designation: '',
      currentCtcLpa: '',
      expectedCtcLpa: '',
      noticePeriodDays: '30',
      skillsText: '',
      reasonForChange: '',
      resumeUrl: '',
      referrerName: '',
    });
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 py-6 sm:px-6 sm:py-8">
      {/* Top Navigation */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-white/40 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to home</span>
        </Link>

        <Link to="/login">
          <Button variant="tactile" size="xs">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Admin sign in</span>
          </Button>
        </Link>
      </div>

      <GlassSurface intensity="strong" refraction className="rounded-[26px] p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[13px] border border-white/80 bg-white/55 p-1 shadow-xs backdrop-blur-sm">
            <img
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="TalentTap logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-[21px] leading-tight font-semibold tracking-[-0.024em] text-ink">
              Apply for an opening
            </h1>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Your profile goes straight into the live TimeTappers recruiter pipeline.
            </p>
          </div>
        </div>

        {submitted ? (
          <div className="mt-7 flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-status-shortlisted-border bg-status-shortlisted-bg text-status-shortlisted-fg shadow-sm">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-ink">
              Application received
            </h2>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-secondary">
              <span className="font-semibold text-ink">{submitted.fullName}</span> has been added to{' '}
              <span className="font-semibold text-ink">{submitted.result.jobTitle}</span> under{' '}
              <span className="font-semibold text-ink">New</span>.
            </p>

            <div className="crystal-well mt-5 w-full max-w-md rounded-[16px] px-4 py-3 text-left text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-ink-secondary">Application ID</span>
                <code className="font-semibold text-ink">{submitted.result.applicationId}</code>
              </div>
              <div className="flex items-center justify-between border-t border-white/50 py-1">
                <span className="text-ink-secondary">Email</span>
                <span className="font-medium text-ink">{submitted.email}</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/50 py-1">
                <span className="text-ink-secondary">Current stage</span>
                <span className="font-semibold text-primary">New</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <Button variant="tactile" size="md" onClick={handleApplyAnother}>
                Submit another application
              </Button>
              <Link to="/login">
                <Button variant="primary" size="md">
                  View in admin dashboard
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void onSubmit(e)} className="mt-6 flex flex-col gap-5" noValidate>
            {jobsQuery.isError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[14px] border border-status-rejected-border bg-status-rejected-bg/85 px-3.5 py-3 text-xs text-status-rejected-fg"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Could not load active openings right now. Check that the backend API is running
                  and refresh.
                </span>
              </div>
            ) : null}

            {submitError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[14px] border border-status-rejected-border bg-status-rejected-bg/85 px-3.5 py-3 text-xs text-status-rejected-fg"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            ) : null}

            {/* Opening Selector */}
            <div className="crystal-well rounded-[18px] p-4">
              <label className="flex flex-col gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Briefcase className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Job opening *</span>
                </span>
                <select
                  {...register('jobId')}
                  disabled={jobsQuery.isLoading || jobs.length === 0}
                  className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink focus:border-primary focus:bg-white/75 focus:outline-none"
                >
                  {jobs.length === 0 ? (
                    <option value="">Loading openings…</option>
                  ) : (
                    jobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title} · {job.location} ({job.workMode})
                      </option>
                    ))
                  )}
                </select>
                {errors.jobId ? (
                  <span className="text-xs text-status-rejected-fg">{errors.jobId.message}</span>
                ) : null}
              </label>

              {selectedJob ? (
                <p className="mt-2 text-xs text-ink-secondary">
                  {selectedJob.department} · Band ₹{selectedJob.minCtcLpa}–{selectedJob.maxCtcLpa}{' '}
                  LPA · Hiring manager: {selectedJob.hiringManager}
                </p>
              ) : null}
            </div>

            {/* Personal & Contact */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">Full name *</span>
                <input
                  type="text"
                  placeholder="e.g. Ananya Kulkarni"
                  {...register('fullName')}
                  className="crystal-well h-10 rounded-[12px] px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
                />
                {errors.fullName ? (
                  <span className="text-xs text-status-rejected-fg">{errors.fullName.message}</span>
                ) : null}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">Email *</span>
                <input
                  type="email"
                  placeholder="ananya@example.in"
                  {...register('email')}
                  className="crystal-well h-10 rounded-[12px] px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
                />
                {errors.email ? (
                  <span className="text-xs text-status-rejected-fg">{errors.email.message}</span>
                ) : null}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">Phone *</span>
                <input
                  type="tel"
                  placeholder="+91 98201 44556"
                  {...register('phone')}
                  className="crystal-well h-10 rounded-[12px] px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
                />
                {errors.phone ? (
                  <span className="text-xs text-status-rejected-fg">{errors.phone.message}</span>
                ) : null}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">City / Location *</span>
                <input
                  type="text"
                  placeholder="Bengaluru"
                  {...register('location')}
                  className="crystal-well h-10 rounded-[12px] px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
                />
                {errors.location ? (
                  <span className="text-xs text-status-rejected-fg">{errors.location.message}</span>
                ) : null}
              </label>
            </div>

            {/* Role & Compensation */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">Current company / college *</span>
                <input
                  type="text"
                  placeholder="e.g. Razorpay"
                  {...register('currentCompany')}
                  className="crystal-well h-10 rounded-[12px] px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
                />
                {errors.currentCompany ? (
                  <span className="text-xs text-status-rejected-fg">
                    {errors.currentCompany.message}
                  </span>
                ) : null}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">Current designation *</span>
                <input
                  type="text"
                  placeholder="e.g. Frontend Engineer II"
                  {...register('designation')}
                  className="crystal-well h-10 rounded-[12px] px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
                />
                {errors.designation ? (
                  <span className="text-xs text-status-rejected-fg">
                    {errors.designation.message}
                  </span>
                ) : null}
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">Experience (yrs) *</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="50"
                  {...register('totalExperienceYears')}
                  className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink tabular-nums focus:border-primary focus:bg-white/75 focus:outline-none"
                />
                {errors.totalExperienceYears ? (
                  <span className="text-xs text-status-rejected-fg">
                    {errors.totalExperienceYears.message}
                  </span>
                ) : null}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">Notice (days) *</span>
                <input
                  type="number"
                  min="0"
                  max="180"
                  {...register('noticePeriodDays')}
                  className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink tabular-nums focus:border-primary focus:bg-white/75 focus:outline-none"
                />
                {errors.noticePeriodDays ? (
                  <span className="text-xs text-status-rejected-fg">
                    {errors.noticePeriodDays.message}
                  </span>
                ) : null}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">Current CTC (LPA)</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="Optional"
                  {...register('currentCtcLpa')}
                  className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink tabular-nums placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
                />
                {errors.currentCtcLpa ? (
                  <span className="text-xs text-status-rejected-fg">
                    {errors.currentCtcLpa.message}
                  </span>
                ) : null}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">Expected CTC (LPA)</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="Optional"
                  {...register('expectedCtcLpa')}
                  className="crystal-well h-10 rounded-[12px] px-3 text-sm text-ink tabular-nums placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
                />
                {errors.expectedCtcLpa ? (
                  <span className="text-xs text-status-rejected-fg">
                    {errors.expectedCtcLpa.message}
                  </span>
                ) : null}
              </label>
            </div>

            {/* Skills & Motivation */}
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-ink">Key skills (comma-separated) *</span>
              <input
                type="text"
                placeholder="React, TypeScript, Tailwind CSS, Design Systems"
                {...register('skillsText')}
                className="crystal-well h-10 rounded-[12px] px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
              />
              {errors.skillsText ? (
                <span className="text-xs text-status-rejected-fg">{errors.skillsText.message}</span>
              ) : null}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-ink">
                Reason for exploring this role *
              </span>
              <textarea
                rows={3}
                placeholder="Briefly share what you are looking for next and why TimeTappers interests you."
                {...register('reasonForChange')}
                className="crystal-well rounded-[14px] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
              />
              {errors.reasonForChange ? (
                <span className="text-xs text-status-rejected-fg">
                  {errors.reasonForChange.message}
                </span>
              ) : null}
            </label>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">
                  Resume link <span className="font-normal text-ink-secondary">(optional)</span>
                </span>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  {...register('resumeUrl')}
                  className="crystal-well h-10 rounded-[12px] px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
                />
                {errors.resumeUrl ? (
                  <span className="text-xs text-status-rejected-fg">
                    {errors.resumeUrl.message}
                  </span>
                ) : null}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ink">
                  TimeTappers referrer{' '}
                  <span className="font-normal text-ink-secondary">(optional)</span>
                </span>
                <input
                  type="text"
                  placeholder="e.g. Kavya Iyer"
                  {...register('referrerName')}
                  className="crystal-well h-10 rounded-[12px] px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-white/75 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/55 pt-4">
              <Link to="/">
                <Button variant="ghost" size="md">
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={submitting}
                disabled={jobs.length === 0}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Submit application</span>
              </Button>
            </div>
          </form>
        )}
      </GlassSurface>
    </div>
  );
}
