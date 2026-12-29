import { AlertCircle, CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import { type ChangeEvent, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Dialog';
import type { ImportCandidateEntry } from '@/data/repository';
import {
  type CsvImportMapping,
  EMPTY_CSV_MAPPING,
  parseCsvText,
  validateMappedCsvRows,
} from '@/domain/csv';
import type { Job } from '@/domain/models';

const SAMPLE_CSV = `Full Name,Email,Phone,Location,Experience,Current Company,Designation,Current CTC,Expected CTC,Notice,Reason for change,Skills,Referrer
Nisha Verma,nisha.verma@example.in,+91 98111 22233,Bengaluru,4.5,Linear,Senior Frontend Engineer,24,31,30,Looking to own design systems at a high-craft product team.,React; TypeScript; Design Systems,Kavya Iyer
Rohan Deshpande,rohan.deshpande@example.in,+91 98220 44556,Pune,3.2,Postman,Frontend Engineer II,19,25,15,Seeking closer collaboration with product designers.,React; TypeScript; Tailwind CSS,
Invalid Row,bad-email,+91 90000 00000,Mumbai,99,TestCo,Engineer,12,15,30,Testing validation error handling.,React,`;

const MAPPING_FIELDS: readonly {
  key: keyof CsvImportMapping;
  label: string;
  required?: boolean;
}[] = [
  { key: 'fullName', label: 'Full name', required: true },
  { key: 'email', label: 'Email', required: true },
  { key: 'phone', label: 'Phone' },
  { key: 'location', label: 'Location' },
  { key: 'totalExperienceYears', label: 'Experience (years)' },
  { key: 'currentCompany', label: 'Current company' },
  { key: 'designation', label: 'Designation' },
  { key: 'currentCtcLpa', label: 'Current CTC (LPA)' },
  { key: 'expectedCtcLpa', label: 'Expected CTC (LPA)' },
  { key: 'noticePeriodDays', label: 'Notice period (days)' },
  { key: 'reasonForChange', label: 'Reason for change' },
  { key: 'skills', label: 'Skills (comma/semicolon)' },
  { key: 'referrerName', label: 'Referrer name' },
];

export interface CsvImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobs: Job[];
  defaultJobId: string;
  loading?: boolean;
  onImport: (jobId: string, entries: ImportCandidateEntry[]) => Promise<void>;
}

export function CsvImportDialog({
  open,
  onOpenChange,
  jobs,
  defaultJobId,
  loading = false,
  onImport,
}: CsvImportDialogProps) {
  const [targetJobId, setTargetJobId] = useState(
    defaultJobId === 'all' ? (jobs[0]?.id ?? 'job-frontend-senior') : defaultJobId
  );
  const [fileName, setFileName] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<CsvImportMapping>(EMPTY_CSV_MAPPING);
  const [parseError, setParseError] = useState<string | null>(null);

  const loadCsvText = (text: string, label: string) => {
    const parsed = parseCsvText(text);
    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      setParseError('This CSV appears empty or missing a header row.');
      return;
    }
    setParseError(null);
    setFileName(label);
    setHeaders(parsed.headers);
    setRows(parsed.rows);
    setMapping(parsed.suggestedMapping);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      loadCsvText(content, file.name);
    };
    reader.onerror = () => {
      setParseError('Could not read the selected file. Check file permissions and try again.');
    };
    reader.readAsText(file);
  };

  const validated = useMemo(() => {
    if (rows.length === 0) return [];
    return validateMappedCsvRows(rows, mapping);
  }, [rows, mapping]);

  const validEntries = useMemo<ImportCandidateEntry[]>(() => {
    return validated
      .filter((r) => r.valid && r.candidate && r.source)
      .map((r) => ({
        candidate: r.candidate as ImportCandidateEntry['candidate'],
        source: r.source as ImportCandidateEntry['source'],
        referrerName: r.referrerName,
      }));
  }, [validated]);

  const invalidRows = useMemo(() => validated.filter((r) => !r.valid), [validated]);

  const handleConfirmImport = async () => {
    if (validEntries.length === 0) return;
    await onImport(targetJobId, validEntries);
    setFileName(null);
    setHeaders([]);
    setRows([]);
    setMapping(EMPTY_CSV_MAPPING);
    onOpenChange(false);
  };

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Import candidates from CSV"
      description="Upload a CSV file, map columns to TalentTap fields, and validate rows before importing."
      size="xl"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={loading}
            disabled={validEntries.length === 0}
            onClick={() => void handleConfirmImport()}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Import {validEntries.length} valid{' '}
              {validEntries.length === 1 ? 'candidate' : 'candidates'}
            </span>
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Opening selector + File upload / Sample loader */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">Target job opening</span>
            <select
              value={targetJobId}
              onChange={(e) => setTargetJobId(e.target.value)}
              className="h-9 rounded-[8px] border border-border-strong bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            >
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} ({job.location})
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-ink">CSV file</span>
            <div className="flex flex-wrap items-center gap-2">
              <label className="tactile-control inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[8px] px-3 text-xs font-medium text-ink">
                <FileSpreadsheet className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>{fileName ? 'Choose another file' : 'Select CSV file'}</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              <Button
                variant="subtle"
                size="sm"
                onClick={() => loadCsvText(SAMPLE_CSV, 'sample-candidates.csv')}
              >
                Load sample CSV
              </Button>
            </div>
          </div>
        </div>

        {parseError ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-[10px] border border-status-rejected-border bg-status-rejected-bg px-3.5 py-2.5 text-xs text-status-rejected-fg"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{parseError}</span>
          </div>
        ) : null}

        {/* Column Mapping */}
        {headers.length > 0 ? (
          <>
            <section className="rounded-[12px] border border-border bg-surface-subtle/60 p-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-wide text-ink uppercase">
                  Column mapping ({fileName})
                </h3>
                <span className="text-xs text-ink-secondary tabular-nums">
                  {rows.length} rows detected
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {MAPPING_FIELDS.map((field) => (
                  <label key={field.key} className="flex flex-col gap-1 text-xs">
                    <span className="font-medium text-ink">
                      {field.label}
                      {field.required ? (
                        <span className="ml-0.5 text-status-rejected-fg">*</span>
                      ) : null}
                    </span>
                    <select
                      value={mapping[field.key]}
                      onChange={(e) =>
                        setMapping((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="h-8 rounded-[7px] border border-border-strong bg-surface px-2 text-xs text-ink focus:border-primary focus:outline-none"
                    >
                      <option value="">— Ignore —</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </section>

            {/* Validation Summary & Row Preview */}
            <section className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-status-shortlisted-fg tabular-nums">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {validEntries.length} valid ready to import
                </span>
                {invalidRows.length > 0 ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-status-rejected-fg tabular-nums">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    {invalidRows.length} skipped due to validation errors
                  </span>
                ) : null}
              </div>

              <div className="max-h-52 overflow-auto rounded-[10px] border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-surface-subtle text-ink-secondary">
                    <tr className="border-b border-border">
                      <th className="px-3 py-2 font-semibold">Row</th>
                      <th className="px-3 py-2 font-semibold">Candidate</th>
                      <th className="px-3 py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/75 bg-surface">
                    {validated.map((row) => (
                      <tr key={row.rowIndex}>
                        <td className="px-3 py-2 tabular-nums text-ink-secondary">
                          #{row.rowIndex}
                        </td>
                        <td className="px-3 py-2 text-ink">
                          {row.valid && row.candidate ? (
                            <span>
                              <span className="font-medium">{row.candidate.fullName}</span>{' '}
                              <span className="text-ink-secondary">
                                ({row.candidate.email} · {row.candidate.currentCompany})
                              </span>
                            </span>
                          ) : (
                            <span className="text-status-rejected-fg">{row.errors.join(' ')}</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {row.valid ? (
                            <span className="rounded-[5px] bg-status-shortlisted-bg px-1.5 py-0.5 text-[11px] font-medium text-status-shortlisted-fg">
                              Valid
                            </span>
                          ) : (
                            <span className="rounded-[5px] bg-status-rejected-bg px-1.5 py-0.5 text-[11px] font-medium text-status-rejected-fg">
                              Invalid
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : (
          <div className="rounded-[12px] border border-dashed border-border-strong bg-surface-subtle/50 px-6 py-8 text-center text-xs text-ink-secondary">
            Choose a CSV file from your computer or click{' '}
            <span className="font-semibold text-ink">Load sample CSV</span> to test column mapping
            and row validation immediately.
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
