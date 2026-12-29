import {
  ArrowDownUp,
  Bookmark,
  BookmarkPlus,
  Columns3,
  Download,
  Filter,
  Rows3,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { type RefObject, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  TactileCheckbox,
} from '@/components/ui/Primitives';
import type { ApplicationSource, SavedView, SortDirection, SortField } from '@/domain/models';
import type { FilterCriteria } from '@/domain/selectors';
import { savedViewSchema } from '@/domain/validation';
import { cn } from '@/lib/utils';
import { type OptionalColumnKey, useUiStore } from '@/state/uiStore';

const SORT_OPTIONS: readonly { field: SortField; dir: SortDirection; label: string }[] = [
  { field: 'appliedAt', dir: 'desc', label: 'Newest applied' },
  { field: 'appliedAt', dir: 'asc', label: 'Oldest applied' },
  { field: 'fullName', dir: 'asc', label: 'Name (A–Z)' },
  { field: 'experience', dir: 'desc', label: 'Experience (high–low)' },
  { field: 'experience', dir: 'asc', label: 'Experience (low–high)' },
  { field: 'currentCtc', dir: 'desc', label: 'CTC (high–low)' },
  { field: 'currentCtc', dir: 'asc', label: 'CTC (low–high)' },
  { field: 'averageTenure', dir: 'desc', label: 'Avg tenure (longest)' },
  { field: 'status', dir: 'asc', label: 'Pipeline stage' },
];

const COLUMN_LABELS: Record<OptionalColumnKey, string> = {
  experience: 'Experience',
  currentCompany: 'Current company',
  designation: 'Designation',
  location: 'Location',
  ctc: 'CTC (INR LPA)',
  tenure: 'Tenure',
  reasonForChange: 'Reason for change',
  status: 'Status',
};

const NOTICE_OPTIONS: readonly { label: string; value: number | null }[] = [
  { label: 'Any notice period', value: null },
  { label: 'Immediate (0 days)', value: 0 },
  { label: 'Up to 15 days', value: 15 },
  { label: 'Up to 30 days', value: 30 },
  { label: 'Up to 45 days', value: 45 },
  { label: 'Up to 60 days', value: 60 },
];

export interface FilterBarProps {
  filters: FilterCriteria;
  activeFilterCount: number;
  availableLocations: string[];
  availableSources: ApplicationSource[];
  savedViews: SavedView[];
  totalMatched: number;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onLocationsChange: (locations: string[]) => void;
  onSourcesChange: (sources: ApplicationSource[]) => void;
  onExperienceChange: (min: number | null, max: number | null) => void;
  onMaxNoticeChange: (days: number | null) => void;
  onSortChange: (field: SortField, dir: SortDirection) => void;
  onClearAll: () => void;
  onApplySavedView: (view: SavedView) => void;
  onSaveCurrentView: (name: string) => Promise<void>;
  onDeleteSavedView: (viewId: string) => Promise<void>;
  onExportCsv: () => void;
  onOpenCsvImport: () => void;
}

function FilterControlsBody({
  filters,
  availableLocations,
  availableSources,
  onLocationsChange,
  onSourcesChange,
  onExperienceChange,
  onMaxNoticeChange,
}: Pick<
  FilterBarProps,
  | 'filters'
  | 'availableLocations'
  | 'availableSources'
  | 'onLocationsChange'
  | 'onSourcesChange'
  | 'onExperienceChange'
  | 'onMaxNoticeChange'
>) {
  const toggleLocation = (loc: string) => {
    if (filters.locations.includes(loc)) {
      onLocationsChange(filters.locations.filter((l) => l !== loc));
    } else {
      onLocationsChange([...filters.locations, loc]);
    }
  };

  const toggleSource = (src: ApplicationSource) => {
    if (filters.sources.includes(src)) {
      onSourcesChange(filters.sources.filter((s) => s !== src));
    } else {
      onSourcesChange([...filters.sources, src]);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Experience range */}
      <div>
        <div className="mb-1.5 text-xs font-semibold text-ink">Experience (years)</div>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-[11px] text-ink-secondary">
            <span>Min</span>
            <input
              type="number"
              min={0}
              max={40}
              step={0.5}
              value={filters.minExp ?? ''}
              placeholder="0"
              onChange={(e) => {
                const raw = e.target.value;
                onExperienceChange(raw === '' ? null : Number(raw), filters.maxExp);
              }}
              className="crystal-well h-8 rounded-[10px] px-2.5 text-xs text-ink tabular-nums focus:border-primary focus:bg-white/95 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] text-ink-secondary">
            <span>Max</span>
            <input
              type="number"
              min={0}
              max={40}
              step={0.5}
              value={filters.maxExp ?? ''}
              placeholder="Any"
              onChange={(e) => {
                const raw = e.target.value;
                onExperienceChange(filters.minExp, raw === '' ? null : Number(raw));
              }}
              className="crystal-well h-8 rounded-[10px] px-2.5 text-xs text-ink tabular-nums focus:border-primary focus:bg-white/95 focus:outline-none"
            />
          </label>
        </div>
      </div>

      {/* Max notice period */}
      <div>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink">Maximum notice period</span>
          <select
            value={filters.maxNoticeDays === null ? '' : String(filters.maxNoticeDays)}
            onChange={(e) => {
              const val = e.target.value;
              onMaxNoticeChange(val === '' ? null : Number(val));
            }}
            className="crystal-well h-8 rounded-[10px] px-2.5 text-xs text-ink focus:border-primary focus:bg-white/95 focus:outline-none"
          >
            {NOTICE_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value === null ? '' : String(opt.value)}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Locations */}
      <div>
        <div className="mb-1.5 text-xs font-semibold text-ink">Location</div>
        <div className="flex max-h-32 flex-col gap-1.5 overflow-y-auto pr-1 thin-scrollbar">
          {availableLocations.map((loc) => {
            const checked = filters.locations.includes(loc);
            const checkboxId = `filter-loc-${loc.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
            return (
              <label
                key={loc}
                htmlFor={checkboxId}
                className="flex cursor-pointer items-center gap-2 rounded-[6px] px-1 py-0.5 text-xs text-ink hover:bg-surface-inset/70"
              >
                <TactileCheckbox
                  id={checkboxId}
                  checked={checked}
                  onCheckedChange={() => toggleLocation(loc)}
                  aria-label={`Filter by location ${loc}`}
                />
                <span className="truncate">{loc}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Sources */}
      <div>
        <div className="mb-1.5 text-xs font-semibold text-ink">Source</div>
        <div className="flex flex-col gap-1.5">
          {availableSources.map((src) => {
            const checked = filters.sources.includes(src);
            const checkboxId = `filter-src-${src.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
            return (
              <label
                key={src}
                htmlFor={checkboxId}
                className="flex cursor-pointer items-center gap-2 rounded-[6px] px-1 py-0.5 text-xs text-ink hover:bg-surface-inset/70"
              >
                <TactileCheckbox
                  id={checkboxId}
                  checked={checked}
                  onCheckedChange={() => toggleSource(src)}
                  aria-label={`Filter by source ${src}`}
                />
                <span className="truncate">{src}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function FilterBar({
  filters,
  activeFilterCount,
  availableLocations,
  availableSources,
  savedViews,
  totalMatched,
  searchInputRef,
  onSearchChange,
  onLocationsChange,
  onSourcesChange,
  onExperienceChange,
  onMaxNoticeChange,
  onSortChange,
  onClearAll,
  onApplySavedView,
  onSaveCurrentView,
  onDeleteSavedView,
  onExportCsv,
  onOpenCsvImport,
}: FilterBarProps) {
  const density = useUiStore((s) => s.density);
  const setDensity = useUiStore((s) => s.setDensity);
  const visibleColumns = useUiStore((s) => s.visibleColumns);
  const toggleColumn = useUiStore((s) => s.toggleColumn);
  const resetColumns = useUiStore((s) => s.resetColumns);

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [saveViewDialogOpen, setSaveViewDialogOpen] = useState(false);
  const [newViewName, setNewViewName] = useState('');
  const [saveViewError, setSaveViewError] = useState<string | null>(null);
  const [savingView, setSavingView] = useState(false);

  const currentSortLabel =
    SORT_OPTIONS.find((opt) => opt.field === filters.sortBy && opt.dir === filters.sortDir)
      ?.label ?? 'Newest applied';

  const handleSaveViewSubmit = async () => {
    const parsed = savedViewSchema.safeParse({ name: newViewName });
    if (!parsed.success) {
      setSaveViewError(parsed.error.issues[0]?.message ?? 'Enter a valid name.');
      return;
    }
    setSavingView(true);
    setSaveViewError(null);
    try {
      await onSaveCurrentView(parsed.data.name);
      setNewViewName('');
      setSaveViewDialogOpen(false);
    } finally {
      setSavingView(false);
    }
  };

  // Build removable filter chips
  const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (filters.search.trim()) {
    chips.push({
      key: 'search',
      label: `Search: "${filters.search.trim()}"`,
      onRemove: () => onSearchChange(''),
    });
  }
  for (const loc of filters.locations) {
    chips.push({
      key: `loc-${loc}`,
      label: `Location: ${loc}`,
      onRemove: () => onLocationsChange(filters.locations.filter((l) => l !== loc)),
    });
  }
  for (const src of filters.sources) {
    chips.push({
      key: `src-${src}`,
      label: `Source: ${src}`,
      onRemove: () => onSourcesChange(filters.sources.filter((s) => s !== src)),
    });
  }
  if (filters.minExp !== null || filters.maxExp !== null) {
    const minStr = filters.minExp !== null ? `${filters.minExp}` : '0';
    const maxStr = filters.maxExp !== null ? `${filters.maxExp}` : '+';
    chips.push({
      key: 'exp',
      label: `Experience: ${minStr}–${maxStr} yrs`,
      onRemove: () => onExperienceChange(null, null),
    });
  }
  if (filters.maxNoticeDays !== null) {
    chips.push({
      key: 'notice',
      label:
        filters.maxNoticeDays === 0 ? 'Notice: Immediate' : `Notice: ≤ ${filters.maxNoticeDays}d`,
      onRemove: () => onMaxNoticeChange(null),
    });
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {/* Search box */}
        <div className="relative w-full min-w-[200px] sm:w-auto sm:flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-ink-secondary"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={filters.search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name, company, skill, referrer…"
            aria-label="Search candidates"
            className="crystal-well h-8.5 w-full rounded-[12px] pr-8 pl-8 text-[13px] text-ink placeholder:text-ink-muted transition-all focus:border-primary focus:bg-white/90 focus:outline-none"
          />
          {filters.search ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-ink-secondary hover:bg-surface-inset hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-border bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary sm:inline-block">
              /
            </kbd>
          )}
        </div>

        {/* Desktop Filter Popover */}
        <div className="hidden md:block">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="tactile" size="sm">
                <Filter className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                <span>Filters</span>
                {activeFilterCount > 0 ? (
                  <span className="rounded-[5px] bg-primary px-1.5 py-0.2 text-[11px] font-semibold text-white tabular-nums">
                    {activeFilterCount}
                  </span>
                ) : null}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-ink uppercase">
                  Filter applicants
                </span>
                {activeFilterCount > 0 ? (
                  <button
                    type="button"
                    onClick={onClearAll}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Clear all
                  </button>
                ) : null}
              </div>
              <FilterControlsBody
                filters={filters}
                availableLocations={availableLocations}
                availableSources={availableSources}
                onLocationsChange={onLocationsChange}
                onSourcesChange={onSourcesChange}
                onExperienceChange={onExperienceChange}
                onMaxNoticeChange={onMaxNoticeChange}
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Mobile Filter Bottom Sheet Trigger */}
        <div className="md:hidden">
          <Button variant="tactile" size="sm" onClick={() => setMobileFilterOpen(true)}>
            <SlidersHorizontal className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 ? (
              <span className="rounded-[5px] bg-primary px-1.5 text-[11px] font-semibold text-white tabular-nums">
                {activeFilterCount}
              </span>
            ) : null}
          </Button>
        </div>

        {/* Sort Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="tactile" size="sm">
              <ArrowDownUp className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
              <span className="hidden sm:inline">{currentSortLabel}</span>
              <span className="sm:hidden">Sort</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel>Sort applicants by</DropdownMenuLabel>
            {SORT_OPTIONS.map((opt) => {
              const active = opt.field === filters.sortBy && opt.dir === filters.sortDir;
              return (
                <DropdownMenuItem
                  key={`${opt.field}-${opt.dir}`}
                  onSelect={() => onSortChange(opt.field, opt.dir)}
                  className={cn(active && 'bg-primary-soft text-primary')}
                >
                  <span className="flex-1">{opt.label}</span>
                  {active ? <span className="text-[11px] font-semibold">Active</span> : null}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Saved Views Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="tactile" size="sm" className="hidden sm:inline-flex">
              <Bookmark className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
              <span>Views</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-60">
            <DropdownMenuLabel>Saved views</DropdownMenuLabel>
            {savedViews.length === 0 ? (
              <div className="px-2.5 py-2 text-xs text-ink-secondary">No saved views yet.</div>
            ) : (
              savedViews.map((view) => (
                <div
                  key={view.id}
                  className="flex items-center justify-between gap-1 rounded-[8px] pr-1 hover:bg-primary-soft/60"
                >
                  <DropdownMenuItem
                    onSelect={() => onApplySavedView(view)}
                    className="flex-1 truncate"
                  >
                    {view.name}
                  </DropdownMenuItem>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void onDeleteSavedView(view.id);
                    }}
                    aria-label={`Delete saved view ${view.name}`}
                    className="rounded p-1 text-ink-secondary hover:bg-status-rejected-bg hover:text-status-rejected-fg"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setSaveViewDialogOpen(true)}>
              <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save current filters as view</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="ml-auto flex items-center gap-2">
          {/* Density Toggle (Tactile Segmented) */}
          <fieldset className="tactile-track m-0 hidden items-center rounded-[12px] p-0.5 lg:inline-flex">
            <legend className="sr-only">Table row density</legend>
            <button
              type="button"
              onClick={() => setDensity('compact')}
              aria-pressed={density === 'compact'}
              className={cn(
                'inline-flex h-7 cursor-pointer items-center gap-1 rounded-[9px] px-2.5 text-xs font-medium transition-colors',
                density === 'compact'
                  ? 'tactile-control text-ink'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              <Rows3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Compact</span>
            </button>
            <button
              type="button"
              onClick={() => setDensity('comfortable')}
              aria-pressed={density === 'comfortable'}
              className={cn(
                'inline-flex h-7 cursor-pointer items-center gap-1 rounded-[9px] px-2.5 text-xs font-medium transition-colors',
                density === 'comfortable'
                  ? 'tactile-control text-ink'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              <span>Comfortable</span>
            </button>
          </fieldset>

          {/* Column Chooser */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="tactile" size="sm" className="hidden md:inline-flex">
                <Columns3 className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                <span className="hidden xl:inline">Columns</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-56 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">Visible columns</span>
                <button
                  type="button"
                  onClick={resetColumns}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Reset
                </button>
              </div>
              <div className="flex flex-col gap-1.5">
                {(Object.keys(COLUMN_LABELS) as OptionalColumnKey[]).map((key) => {
                  const checkboxId = `col-toggle-${key}`;
                  return (
                    <label
                      key={key}
                      htmlFor={checkboxId}
                      className="flex cursor-pointer items-center gap-2 rounded-[6px] px-1 py-0.5 text-xs text-ink hover:bg-surface-inset/70"
                    >
                      <TactileCheckbox
                        id={checkboxId}
                        checked={visibleColumns[key]}
                        onCheckedChange={() => toggleColumn(key)}
                        aria-label={`Toggle ${COLUMN_LABELS[key]} column`}
                      />
                      <span>{COLUMN_LABELS[key]}</span>
                    </label>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>

          {/* CSV Import / Export */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="tactile" size="sm">
                <Download className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                <span className="hidden sm:inline">CSV</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onSelect={onOpenCsvImport}>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Import candidates CSV…</span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onExportCsv} disabled={totalMatched === 0}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export {totalMatched} visible rows</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Active removable filter chips */}
      {chips.length > 0 ? (
        <section className="flex flex-wrap items-center gap-1.5" aria-label="Active filters">
          {chips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1 rounded-[7px] border border-primary-border bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove ${chip.label}`}
                className="rounded-sm p-0.5 hover:bg-primary/15"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={onClearAll}
            className="ml-1 text-xs font-medium text-ink-secondary hover:text-ink hover:underline"
          >
            Clear all
          </button>
        </section>
      ) : null}

      {/* Mobile Filter Bottom Sheet */}
      {mobileFilterOpen ? (
        <ModalDialog
          open={mobileFilterOpen}
          onOpenChange={setMobileFilterOpen}
          title="Filter applicants"
          description="Narrow candidates by experience, notice period, location, or source."
          size="sm"
          footer={
            <>
              <Button variant="ghost" size="sm" onClick={onClearAll}>
                Clear all
              </Button>
              <Button variant="primary" size="sm" onClick={() => setMobileFilterOpen(false)}>
                Show {totalMatched} candidates
              </Button>
            </>
          }
        >
          <FilterControlsBody
            filters={filters}
            availableLocations={availableLocations}
            availableSources={availableSources}
            onLocationsChange={onLocationsChange}
            onSourcesChange={onSourcesChange}
            onExperienceChange={onExperienceChange}
            onMaxNoticeChange={onMaxNoticeChange}
          />
        </ModalDialog>
      ) : null}

      {/* Save View Dialog */}
      <ModalDialog
        open={saveViewDialogOpen}
        onOpenChange={setSaveViewDialogOpen}
        title="Save current view"
        description="Save your current opening, stage, search, filters, and sort order for one-click reuse."
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setSaveViewDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={savingView}
              onClick={() => void handleSaveViewSubmit()}
            >
              Save view
            </Button>
          </>
        }
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-ink">View name</span>
          <input
            type="text"
            value={newViewName}
            onChange={(e) => {
              setNewViewName(e.target.value);
              setSaveViewError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSaveViewSubmit();
              }
            }}
            placeholder="e.g. Bengaluru seniors (≤ 30d)"
            className="crystal-well h-10 rounded-[12px] px-3.5 text-sm text-ink focus:border-primary focus:bg-white/95 focus:outline-none"
          />
          {saveViewError ? (
            <span className="text-xs text-status-rejected-fg">{saveViewError}</span>
          ) : null}
        </label>
      </ModalDialog>
    </div>
  );
}
