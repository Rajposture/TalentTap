import { describe, expect, it } from 'vitest';
import { createSeedDataset } from '@/data/seed';
import {
  exportApplicationsToCsv,
  parseCsvText,
  sanitizeCsvCell,
  validateMappedCsvRows,
} from './csv';
import { enrichApplications } from './selectors';

describe('CSV import validation and formula-safe export', () => {
  it('neutralizes spreadsheet formula injection triggers', () => {
    expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe('\'=CMD|"/C calc"!A0');
    expect(sanitizeCsvCell('+SUM(A1:A5)')).toBe("'+SUM(A1:A5)");
    expect(sanitizeCsvCell('-2+3')).toBe("'-2+3");
    expect(sanitizeCsvCell('@HYPERLINK("http://evil")')).toBe('\'@HYPERLINK("http://evil")');
    expect(sanitizeCsvCell('Normal text')).toBe('Normal text');
  });

  it('exports visible applications cleanly and respects privacy masking', () => {
    const dataset = createSeedDataset();
    const enriched = enrichApplications(dataset).slice(0, 2);

    const maskedCsv = exportApplicationsToCsv(enriched, true);
    expect(maskedCsv).toContain('"Hidden"');
    expect(maskedCsv).not.toContain(enriched[0]?.candidate.email ?? 'never');

    const fullCsv = exportApplicationsToCsv(enriched, false);
    expect(fullCsv).toContain(enriched[0]?.candidate.email ?? '');
  });

  it('parses CSV headers, auto-maps columns, and validates valid vs invalid rows', () => {
    const sampleCsv = [
      'Full Name,Email,Phone,Location,Experience,Current Company,Designation,Current CTC,Expected CTC,Notice',
      'Nisha Verma,nisha.verma@example.in,+91 98111 22233,Bengaluru,4.5,Linear,Senior UI Engineer,24,30,30',
      'X,not-an-email,+91 90000 00000,Mumbai,99,BadCo,Dev,10,12,30',
    ].join('\n');

    const parsed = parseCsvText(sampleCsv);
    expect(parsed.headers).toContain('Full Name');
    expect(parsed.suggestedMapping.fullName).toBe('Full Name');
    expect(parsed.suggestedMapping.email).toBe('Email');

    const validated = validateMappedCsvRows(parsed.rows, parsed.suggestedMapping);
    expect(validated).toHaveLength(2);
    expect(validated[0]?.valid).toBe(true);
    expect(validated[0]?.candidate?.fullName).toBe('Nisha Verma');
    expect(validated[1]?.valid).toBe(false);
    expect(validated[1]?.errors.length).toBeGreaterThanOrEqual(2);
  });
});
