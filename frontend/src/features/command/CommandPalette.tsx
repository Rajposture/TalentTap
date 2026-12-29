import { Command } from 'cmdk';
import {
  BarChart3,
  Briefcase,
  Contrast,
  Download,
  EyeOff,
  GitCompareArrows,
  Kanban,
  Layers,
  RotateCcw,
  Search,
  Table2,
  Upload,
  User,
} from 'lucide-react';
import { Dialog as RadixDialog } from 'radix-ui';
import { GlassSurface } from '@/components/ui/GlassSurface';
import type { EnrichedApplication, Job } from '@/domain/models';
import type { WorkspaceView } from '@/features/applicants/useApplicantUrlState';
import { useUiStore } from '@/state/uiStore';

export interface CommandPaletteProps {
  jobs: Job[];
  items: EnrichedApplication[];
  onSelectJob: (jobId: string) => void;
  onSelectView: (view: WorkspaceView) => void;
  onOpenCandidate: (applicationId: string) => void;
  onExportCsv: () => void;
  onOpenCsvImport: () => void;
  onResetSampleData: () => void;
}

export function CommandPalette({
  jobs,
  items,
  onSelectJob,
  onSelectView,
  onOpenCandidate,
  onExportCsv,
  onOpenCsvImport,
  onResetSampleData,
}: CommandPaletteProps) {
  const open = useUiStore((s) => s.commandPaletteOpen);
  const setOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const hideSensitiveDetails = useUiStore((s) => s.hideSensitiveDetails);
  const setHideSensitiveDetails = useUiStore((s) => s.setHideSensitiveDetails);
  const reducedTransparency = useUiStore((s) => s.reducedTransparency);
  const setReducedTransparency = useUiStore((s) => s.setReducedTransparency);
  const highContrast = useUiStore((s) => s.highContrast);
  const setHighContrast = useUiStore((s) => s.setHighContrast);

  const runAndClose = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <RadixDialog.Root open={open} onOpenChange={setOpen}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 bg-ink/25 backdrop-blur-[2px]" />
        <RadixDialog.Content className="fixed top-[14%] left-1/2 z-50 w-[calc(100vw-24px)] max-w-xl -translate-x-1/2 focus:outline-none">
          <RadixDialog.Title className="sr-only">Command palette</RadixDialog.Title>
          <RadixDialog.Description className="sr-only">
            Search candidates, switch views or openings, and run workspace actions.
          </RadixDialog.Description>

          <GlassSurface
            intensity="strong"
            refraction
            className="overflow-hidden rounded-[24px] shadow-2xl"
          >
            <Command label="TalentTap command palette" className="flex flex-col">
              <div className="flex items-center gap-2.5 border-b border-white/60 bg-white/30 px-4 py-3.5 backdrop-blur-md">
                <Search className="h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />
                <Command.Input
                  autoFocus
                  placeholder="Jump to candidate, opening, view, or action…"
                  className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
                />
                <kbd className="rounded-[7px] border border-white/80 bg-white/65 px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                  Esc
                </kbd>
              </div>

              <Command.List className="thin-scrollbar max-h-[360px] overflow-y-auto p-2">
                <Command.Empty className="py-8 text-center text-xs text-ink-secondary">
                  No matching candidates or commands.
                </Command.Empty>

                <Command.Group
                  heading="Views"
                  className="mb-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-ink-secondary [&_[cmdk-group-heading]]:uppercase"
                >
                  <Command.Item
                    value="Applicants table view"
                    onSelect={() => runAndClose(() => onSelectView('table'))}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                  >
                    <Table2 className="h-4 w-4" aria-hidden="true" />
                    <span>Applicants table</span>
                  </Command.Item>
                  <Command.Item
                    value="Pipeline board kanban view"
                    onSelect={() => runAndClose(() => onSelectView('board'))}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                  >
                    <Kanban className="h-4 w-4" aria-hidden="true" />
                    <span>Pipeline board</span>
                  </Command.Item>
                  <Command.Item
                    value="Compare candidates view"
                    onSelect={() => runAndClose(() => onSelectView('compare'))}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                  >
                    <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                    <span>Compare candidates</span>
                  </Command.Item>
                  <Command.Item
                    value="Insights analytics funnel"
                    onSelect={() => runAndClose(() => onSelectView('insights'))}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                  >
                    <BarChart3 className="h-4 w-4" aria-hidden="true" />
                    <span>Insights &amp; funnel</span>
                  </Command.Item>
                </Command.Group>

                <Command.Group
                  heading="Openings"
                  className="mb-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-ink-secondary [&_[cmdk-group-heading]]:uppercase"
                >
                  {jobs.map((job) => (
                    <Command.Item
                      key={job.id}
                      value={`Opening ${job.title} ${job.location}`}
                      onSelect={() => runAndClose(() => onSelectJob(job.id))}
                      className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                    >
                      <Briefcase className="h-4 w-4" aria-hidden="true" />
                      <span className="flex-1 truncate">{job.title}</span>
                      <span className="text-xs text-ink-secondary">{job.location}</span>
                    </Command.Item>
                  ))}
                </Command.Group>

                <Command.Group
                  heading="Candidates"
                  className="mb-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-ink-secondary [&_[cmdk-group-heading]]:uppercase"
                >
                  {items.slice(0, 15).map((item) => (
                    <Command.Item
                      key={item.application.id}
                      value={`${item.candidate.fullName} ${item.candidate.currentCompany} ${item.candidate.designation}`}
                      onSelect={() => runAndClose(() => onOpenCandidate(item.application.id))}
                      className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                      <span className="flex-1 truncate font-medium">{item.candidate.fullName}</span>
                      <span className="truncate text-xs text-ink-secondary">
                        {item.candidate.currentCompany}
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>

                <Command.Group
                  heading="Workspace & preferences"
                  className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-ink-secondary [&_[cmdk-group-heading]]:uppercase"
                >
                  <Command.Item
                    value="Import CSV candidates"
                    onSelect={() => runAndClose(onOpenCsvImport)}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>Import candidates from CSV</span>
                  </Command.Item>
                  <Command.Item
                    value="Export CSV visible candidates"
                    onSelect={() => runAndClose(onExportCsv)}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Export visible rows to CSV</span>
                  </Command.Item>
                  <Command.Item
                    value="Toggle privacy hide salary personal details"
                    onSelect={() =>
                      runAndClose(() => setHideSensitiveDetails(!hideSensitiveDetails))
                    }
                    className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                  >
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {hideSensitiveDetails
                        ? 'Show salary & personal details'
                        : 'Hide salary & personal details'}
                    </span>
                  </Command.Item>
                  <Command.Item
                    value="Toggle reduced transparency glass"
                    onSelect={() => runAndClose(() => setReducedTransparency(!reducedTransparency))}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                  >
                    <Layers className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {reducedTransparency
                        ? 'Restore liquid glass chrome'
                        : 'Enable reduced transparency'}
                    </span>
                  </Command.Item>
                  <Command.Item
                    value="Toggle high contrast accessibility"
                    onSelect={() => runAndClose(() => setHighContrast(!highContrast))}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                  >
                    <Contrast className="h-4 w-4" aria-hidden="true" />
                    <span>{highContrast ? 'Disable high contrast' : 'Enable high contrast'}</span>
                  </Command.Item>
                  <Command.Item
                    value="Reset sample data"
                    onSelect={() => runAndClose(onResetSampleData)}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13px] text-ink aria-selected:bg-primary-soft/85 aria-selected:text-primary"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Reset sample data</span>
                  </Command.Item>
                </Command.Group>
              </Command.List>
            </Command>
          </GlassSurface>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
