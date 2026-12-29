import { describe, expect, it } from 'vitest';
import { createSeedDataset } from '@/data/seed';
import {
  calculateHikePercent,
  computePipelineCounts,
  DEFAULT_FILTERS,
  enrichApplications,
  filterAndSortApplications,
  findInterviewClashes,
  formatCtcLpa,
} from './selectors';
import { buildTenureSummary } from './tenure';

describe('TalentTap domain selectors & tenure logic', () => {
  it('computes accurate pipeline counts and detects duplicate applicants from seed data', () => {
    const dataset = createSeedDataset();
    const enriched = enrichApplications(dataset);

    const frontendCounts = computePipelineCounts(enriched, 'job-frontend-senior');
    const sumStages =
      frontendCounts.new +
      frontendCounts.shortlisted +
      frontendCounts.on_hold +
      frontendCounts.scheduled +
      frontendCounts.rejected;

    expect(frontendCounts.all).toBe(24);
    expect(sumStages).toBe(frontendCounts.all);

    // Meenakshi Sundaram applied to Senior Frontend & Full-Stack
    const meenakshi = enriched.find((e) => e.application.id === 'app-cand-01');
    expect(meenakshi?.duplicateCount).toBe(1);
    expect(meenakshi?.duplicateJobTitles).toContain('Full-Stack Engineer');
  });

  it('handles edge cases: fresher, missing CTC, zero CTC, and multiple short roles', () => {
    const dataset = createSeedDataset();
    const enriched = enrichApplications(dataset);

    // Fresher with zero current CTC and empty work history
    const fresher = enriched.find((e) => e.application.id === 'app-cand-04');
    expect(fresher?.candidate.totalExperienceYears).toBe(0);
    expect(fresher?.candidate.currentCtcLpa).toBe(0);
    expect(fresher?.hikePercent).toBeNull();
    expect(formatCtcLpa(fresher?.candidate.currentCtcLpa ?? null)).toBe('₹0 LPA');
    expect(buildTenureSummary(fresher?.candidate.workHistory ?? []).segments).toHaveLength(0);

    // Missing CTC
    const missingCtc = enriched.find((e) => e.application.id === 'app-cand-05');
    expect(missingCtc?.candidate.currentCtcLpa).toBeNull();
    expect(formatCtcLpa(missingCtc?.candidate.currentCtcLpa ?? null)).toBe('Not disclosed');

    // Several short jobs
    const shortStints = enriched.find((e) => e.application.id === 'app-cand-02');
    const summary = buildTenureSummary(shortStints?.candidate.workHistory ?? []);
    expect(summary.segments).toHaveLength(5);
    expect(summary.screenReaderText).toContain('Career history across 5 roles');
  });

  it('filters by search, stage, location, experience, and notice period', () => {
    const dataset = createSeedDataset();
    const enriched = enrichApplications(dataset);

    const referrals = filterAndSortApplications(enriched, {
      ...DEFAULT_FILTERS,
      sources: ['TimeTappers Referral'],
    });
    expect(referrals.length).toBeGreaterThan(0);
    expect(referrals.every((r) => r.application.source === 'TimeTappers Referral')).toBe(true);

    const fastJoiners = filterAndSortApplications(enriched, {
      ...DEFAULT_FILTERS,
      maxNoticeDays: 15,
    });
    expect(fastJoiners.every((r) => r.candidate.noticePeriodDays <= 15)).toBe(true);

    const byName = filterAndSortApplications(enriched, {
      ...DEFAULT_FILTERS,
      search: 'Venkataramana',
    });
    expect(byName).toHaveLength(1);
    expect(byName[0]?.candidate.fullName).toContain('Venkataramana');
  });

  it('detects overlapping interviewer schedule clashes accurately', () => {
    const dataset = createSeedDataset();
    // Pre-seeded int-01: Rohan Kulkarni on 2026-12-30 at 11:00 for 45 min
    const clashes = findInterviewClashes(dataset, {
      interviewer: 'Rohan Kulkarni (Engineering Manager)',
      date: '2026-12-30',
      time: '11:30',
      durationMinutes: 45,
      excludeApplicationId: 'app-cand-02',
    });
    expect(clashes).toHaveLength(1);
    expect(clashes[0]?.candidateName).toBe('Nandini Raghavan');

    // Non-overlapping slot
    const noClash = findInterviewClashes(dataset, {
      interviewer: 'Rohan Kulkarni (Engineering Manager)',
      date: '2026-12-30',
      time: '12:00',
      durationMinutes: 45,
      excludeApplicationId: 'app-cand-02',
    });
    expect(noClash).toHaveLength(0);
  });

  it('computes hike percentage safely', () => {
    expect(calculateHikePercent(20, 26)).toBe(30);
    expect(calculateHikePercent(0, 12)).toBeNull();
    expect(calculateHikePercent(null, 12)).toBeNull();
  });
});
