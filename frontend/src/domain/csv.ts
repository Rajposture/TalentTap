import Papa from 'papaparse';
import {
  type ApplicationSource,
  type Candidate,
  type EnrichedApplication,
  STATUS_META,
} from './models';
import { formatCtcLpa, formatExperience, formatNoticePeriod } from './selectors';

const FORMULA_TRIGGERS = /^[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection (CSV injection) per OWASP guidance.
 * Any string beginning with =, +, -, @, tab, or carriage return is prefixed with
 * a single quote so Excel / Google Sheets / LibreOffice treat it strictly as text.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (text.length === 0) return '';
  if (FORMULA_TRIGGERS.test(text)) {
    return `'${text}`;
  }
  return text;
}

export function exportApplicationsToCsv(
  items: readonly EnrichedApplication[],
  hideSensitiveDetails: boolean
): string {
  const rows = items.map((item) => ({
    Name: sanitizeCsvCell(item.candidate.fullName),
    Email: sanitizeCsvCell(hideSensitiveDetails ? 'Hidden' : item.candidate.email),
    Phone: sanitizeCsvCell(hideSensitiveDetails ? 'Hidden' : item.candidate.phone),
    Opening: sanitizeCsvCell(item.job.title),
    Experience: sanitizeCsvCell(formatExperience(item.candidate.totalExperienceYears)),
    'Current company': sanitizeCsvCell(item.candidate.currentCompany),
    Designation: sanitizeCsvCell(item.candidate.designation),
    Location: sanitizeCsvCell(item.candidate.location),
    'Current CTC (INR LPA)': sanitizeCsvCell(
      hideSensitiveDetails ? 'Hidden' : formatCtcLpa(item.candidate.currentCtcLpa)
    ),
    'Expected CTC (INR LPA)': sanitizeCsvCell(
      hideSensitiveDetails ? 'Hidden' : formatCtcLpa(item.candidate.expectedCtcLpa)
    ),
    'Notice period': sanitizeCsvCell(formatNoticePeriod(item.candidate.noticePeriodDays)),
    'Reason for change': sanitizeCsvCell(item.candidate.reasonForChange),
    Status: sanitizeCsvCell(STATUS_META[item.application.status].label),
    Source: sanitizeCsvCell(
      item.application.referrerName
        ? `${item.application.source} (${item.application.referrerName})`
        : item.application.source
    ),
  }));

  return Papa.unparse(rows, { quotes: true });
}

export interface CsvImportMapping {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  totalExperienceYears: string;
  currentCompany: string;
  designation: string;
  currentCtcLpa: string;
  expectedCtcLpa: string;
  noticePeriodDays: string;
  reasonForChange: string;
  skills: string;
  referrerName: string;
}

export const EMPTY_CSV_MAPPING: CsvImportMapping = {
  fullName: '',
  email: '',
  phone: '',
  location: '',
  totalExperienceYears: '',
  currentCompany: '',
  designation: '',
  currentCtcLpa: '',
  expectedCtcLpa: '',
  noticePeriodDays: '',
  reasonForChange: '',
  skills: '',
  referrerName: '',
};

export interface ParsedCsvFile {
  headers: string[];
  rows: Record<string, string>[];
  suggestedMapping: CsvImportMapping;
}

export function autoGuessCsvMapping(headers: readonly string[]): CsvImportMapping {
  const lower = headers.map((h) => ({ raw: h, key: h.trim().toLowerCase() }));
  const findMatch = (patterns: readonly string[]): string => {
    for (const pattern of patterns) {
      const hit = lower.find((h) => h.key.includes(pattern));
      if (hit) return hit.raw;
    }
    return '';
  };

  return {
    fullName: findMatch(['full name', 'name', 'candidate']),
    email: findMatch(['email', 'e-mail']),
    phone: findMatch(['phone', 'mobile', 'contact']),
    location: findMatch(['location', 'city']),
    totalExperienceYears: findMatch(['experience', 'exp', 'years']),
    currentCompany: findMatch(['current company', 'company', 'employer']),
    designation: findMatch(['designation', 'title', 'role']),
    currentCtcLpa: findMatch(['current ctc', 'ctc', 'current salary']),
    expectedCtcLpa: findMatch(['expected ctc', 'expected salary', 'ectc']),
    noticePeriodDays: findMatch(['notice', 'availability']),
    reasonForChange: findMatch(['reason', 'motivation']),
    skills: findMatch(['skills', 'stack', 'tags']),
    referrerName: findMatch(['referrer', 'referred by']),
  };
}

export function parseCsvText(csvText: string): ParsedCsvFile {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });

  const headers = parsed.meta.fields ?? [];
  const rows = parsed.data.filter((row) =>
    Object.values(row).some((val) => typeof val === 'string' && val.trim().length > 0)
  );

  return {
    headers,
    rows,
    suggestedMapping: autoGuessCsvMapping(headers),
  };
}

export interface ValidatedCsvRow {
  rowIndex: number;
  valid: boolean;
  errors: string[];
  candidate?: Omit<Candidate, 'id'>;
  source?: ApplicationSource;
  referrerName?: string;
}

function parseOptionalNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateMappedCsvRows(
  rows: readonly Record<string, string>[],
  mapping: CsvImportMapping
): ValidatedCsvRow[] {
  return rows.map((row, idx) => {
    const get = (col: string): string => (col ? (row[col] ?? '').trim() : '');
    const errors: string[] = [];

    const fullName = get(mapping.fullName);
    const email = get(mapping.email);
    const phone = get(mapping.phone) || '+91 90000 00000';
    const location = get(mapping.location) || 'Bengaluru';
    const currentCompany = get(mapping.currentCompany) || 'Independent';
    const designation = get(mapping.designation) || 'Applicant';
    const reasonForChange =
      get(mapping.reasonForChange) || 'Exploring growth opportunities via TalentTap import.';

    if (fullName.length < 2) {
      errors.push('Full name is required (min 2 characters).');
    }
    if (!EMAIL_REGEX.test(email)) {
      errors.push('Valid email address is required.');
    }

    const expRaw = get(mapping.totalExperienceYears);
    const expNum = expRaw === '' ? 0 : parseOptionalNumber(expRaw);
    if (expNum === null || expNum < 0 || expNum > 45) {
      errors.push('Experience must be a number between 0 and 45.');
    }

    const currentCtc = parseOptionalNumber(get(mapping.currentCtcLpa));
    const expectedCtc = parseOptionalNumber(get(mapping.expectedCtcLpa));
    const noticeRaw = parseOptionalNumber(get(mapping.noticePeriodDays));
    const noticePeriodDays = noticeRaw !== null ? Math.min(180, Math.round(noticeRaw)) : 30;

    const skillsRaw = get(mapping.skills);
    const skills = skillsRaw
      ? skillsRaw
          .split(/[,;|]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : ['Imported profile'];

    const referrerName = get(mapping.referrerName);

    if (errors.length > 0) {
      return {
        rowIndex: idx + 2,
        valid: false,
        errors,
      };
    }

    const years = expNum ?? 0;
    const months = Math.max(6, Math.round(years * 12));

    return {
      rowIndex: idx + 2,
      valid: true,
      errors: [],
      source: referrerName ? 'TimeTappers Referral' : 'CSV Import',
      referrerName: referrerName || undefined,
      candidate: {
        fullName,
        email,
        phone,
        location,
        totalExperienceYears: years,
        currentCompany,
        designation,
        currentCtcLpa: currentCtc,
        expectedCtcLpa: expectedCtc,
        noticePeriodDays,
        reasonForChange,
        skills,
        resumeUrl: `https://example.invalid/resumes/${encodeURIComponent(fullName.toLowerCase().replace(/\s+/g, '-'))}.pdf`,
        workHistory:
          years > 0
            ? [
                {
                  id: `wh-import-${idx}`,
                  company: currentCompany,
                  role: designation,
                  startMonth: '2024-06',
                  endMonth: null,
                  durationMonths: Math.min(months, 30),
                  location,
                },
              ]
            : [],
      },
    };
  });
}
