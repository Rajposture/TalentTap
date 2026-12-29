import {
  type ColumnDef,
  columnSizingFeature,
  columnVisibilityFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Check,
  GitCompareArrows,
  MoreHorizontal,
  Pause,
  UserCheck,
  X,
} from 'lucide-react';
import { useCallback, useMemo, useRef } from 'react';
import { CareerTimeline } from '@/components/career/CareerTimeline';
import { Button } from '@/components/ui/Button';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  TactileCheckbox,
} from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { EnrichedApplication, SortDirection, SortField } from '@/domain/models';
import { formatCtcLpa, formatExperience, formatNoticePeriod } from '@/domain/selectors';
import { cn, getInitials } from '@/lib/utils';
import { useUiStore } from '@/state/uiStore';

const features = tableFeatures({
  columnVisibilityFeature,
  columnSizingFeature,
});

function HeaderSelectCell({ orderedIds }: { orderedIds: readonly string[] }) {
  const selectedIds = useUiStore((s) => s.selectedIds);
  const setSelectedIds = useUiStore((s) => s.setSelectedIds);
  const selectedSet = new Set(selectedIds);
  const allSelected = orderedIds.length > 0 && orderedIds.every((id) => selectedSet.has(id));
  const someSelected = !allSelected && orderedIds.some((id) => selectedSet.has(id));

  return (
    <div className="flex items-center justify-center">
      <TactileCheckbox
        checked={allSelected ? true : someSelected ? 'indeterminate' : false}
        onCheckedChange={() => {
          if (allSelected) {
            setSelectedIds([]);
          } else {
            setSelectedIds([...orderedIds], orderedIds[orderedIds.length - 1] ?? null);
          }
        }}
        aria-label="Select all visible candidates"
      />
    </div>
  );
}

function RowSelectCell({
  applicationId,
  fullName,
  orderedIds,
}: {
  applicationId: string;
  fullName: string;
  orderedIds: readonly string[];
}) {
  const isChecked = useUiStore((s) => s.selectedIds.includes(applicationId));
  const toggleRowSelection = useUiStore((s) => s.toggleRowSelection);

  return (
    <div className="flex items-center justify-center">
      <TactileCheckbox
        checked={isChecked}
        onClick={(e) => {
          e.stopPropagation();
          toggleRowSelection(applicationId, e.shiftKey, orderedIds);
        }}
        aria-label={`Select ${fullName}`}
      />
    </div>
  );
}

export interface ApplicantsTableProps {
  items: EnrichedApplication[];
  openApplicationId: string | null;
  sortBy: SortField;
  sortDir: SortDirection;
  onSortChange: (field: SortField, dir: SortDirection) => void;
  onOpenCandidate: (applicationId: string) => void;
  onShortlist: (item: EnrichedApplication) => void;
  onHold: (item: EnrichedApplication) => void;
  onReject: (item: EnrichedApplication) => void;
  onSchedule: (item: EnrichedApplication) => void;
}

export function ApplicantsTable({
  items,
  openApplicationId,
  sortBy,
  sortDir,
  onSortChange,
  onOpenCandidate,
  onShortlist,
  onHold,
  onReject,
  onSchedule,
}: ApplicantsTableProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const density = useUiStore((s) => s.density);
  const visibleColumns = useUiStore((s) => s.visibleColumns);
  const hideSensitiveDetails = useUiStore((s) => s.hideSensitiveDetails);
  const selectedIds = useUiStore((s) => s.selectedIds);
  const toggleRowSelection = useUiStore((s) => s.toggleRowSelection);
  const focusedRowIndex = useUiStore((s) => s.focusedRowIndex);
  const setFocusedRowIndex = useUiStore((s) => s.setFocusedRowIndex);
  const compareIds = useUiStore((s) => s.compareIds);
  const toggleCompareId = useUiStore((s) => s.toggleCompareId);

  const orderedIds = useMemo(() => items.map((i) => i.application.id), [items]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const compareSet = useMemo(() => new Set(compareIds), [compareIds]);

  const renderSortHeader = useCallback(
    (label: string, field: SortField) => {
      const active = sortBy === field;
      const handleSortClick = () => {
        if (sortBy === field) {
          onSortChange(field, sortDir === 'asc' ? 'desc' : 'asc');
        } else {
          onSortChange(field, field === 'fullName' ? 'asc' : 'desc');
        }
      };
      return (
        <button
          type="button"
          onClick={handleSortClick}
          className="group inline-flex cursor-pointer items-center gap-1 text-left font-semibold text-ink-secondary hover:text-ink"
        >
          <span>{label}</span>
          {active ? (
            sortDir === 'asc' ? (
              <ArrowUp className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            ) : (
              <ArrowDown className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            )
          ) : null}
        </button>
      );
    },
    [sortBy, sortDir, onSortChange]
  );

  const columns = useMemo<ColumnDef<typeof features, EnrichedApplication>[]>(
    () => [
      {
        id: 'select',
        size: 36,
        enableHiding: false,
        header: () => <HeaderSelectCell orderedIds={orderedIds} />,
        cell: ({ row }) => (
          <RowSelectCell
            applicationId={row.original.application.id}
            fullName={row.original.candidate.fullName}
            orderedIds={orderedIds}
          />
        ),
      },
      {
        id: 'name',
        size: 196,
        enableHiding: false,
        header: () => renderSortHeader('Name', 'fullName'),
        cell: ({ row }) => {
          const item = row.original;
          const isReferral = item.application.source === 'TimeTappers Referral';
          const isComparing = compareSet.has(item.application.id);
          return (
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-subtle text-xs font-semibold text-ink"
              >
                {getInitials(item.candidate.fullName)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-semibold text-ink" title={item.candidate.fullName}>
                    {item.candidate.fullName}
                  </span>
                  {item.duplicateCount > 0 ? (
                    <span
                      title={`Also applied to: ${item.duplicateJobTitles.join(', ')}`}
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-[5px] border border-status-hold-border bg-status-hold-bg px-1 py-0.5 text-[10px] font-semibold text-status-hold-fg"
                    >
                      <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Dup</span>
                    </span>
                  ) : null}
                  {isComparing ? (
                    <span className="inline-flex shrink-0 items-center rounded-[5px] border border-primary-border bg-primary-soft px-1 py-0.5 text-[10px] font-semibold text-primary">
                      Compare
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-secondary">
                  {isReferral && item.application.referrerName ? (
                    <span className="inline-flex max-w-full items-center gap-1 truncate rounded-[4px] bg-primary-soft px-1.5 py-0.2 font-medium text-primary">
                      <UserCheck className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">Ref: {item.application.referrerName}</span>
                    </span>
                  ) : (
                    <span className="truncate">
                      {item.application.source} ·{' '}
                      {formatNoticePeriod(item.candidate.noticePeriodDays)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        id: 'experience',
        size: 74,
        header: () => renderSortHeader('Experience', 'experience'),
        cell: ({ row }) => (
          <span className="font-medium text-ink tabular-nums">
            {formatExperience(row.original.candidate.totalExperienceYears)}
          </span>
        ),
      },
      {
        id: 'currentCompany',
        size: 118,
        header: () => <span>Current company</span>,
        cell: ({ row }) => (
          <span className="block truncate text-ink" title={row.original.candidate.currentCompany}>
            {row.original.candidate.currentCompany}
          </span>
        ),
      },
      {
        id: 'designation',
        size: 134,
        header: () => <span>Designation</span>,
        cell: ({ row }) => (
          <span
            className="block truncate text-ink-secondary"
            title={row.original.candidate.designation}
          >
            {row.original.candidate.designation}
          </span>
        ),
      },
      {
        id: 'location',
        size: 86,
        header: () => <span>Location</span>,
        cell: ({ row }) => (
          <span className="block truncate text-ink-secondary">
            {row.original.candidate.location}
          </span>
        ),
      },
      {
        id: 'ctc',
        size: 100,
        header: () => renderSortHeader('CTC (INR LPA)', 'currentCtc'),
        cell: ({ row }) => {
          const { currentCtcLpa, expectedCtcLpa } = row.original.candidate;
          if (hideSensitiveDetails) {
            return <span className="text-xs text-ink-muted">Hidden</span>;
          }
          return (
            <div className="flex flex-col leading-tight tabular-nums">
              <span className="font-medium text-ink">{formatCtcLpa(currentCtcLpa)}</span>
              {expectedCtcLpa !== null ? (
                <span className="text-[11px] text-ink-secondary">
                  Exp {formatCtcLpa(expectedCtcLpa)}
                </span>
              ) : null}
            </div>
          );
        },
      },
      {
        id: 'tenure',
        size: 142,
        header: () => renderSortHeader('Tenure', 'averageTenure'),
        cell: ({ row }) => (
          <CareerTimeline workHistory={row.original.candidate.workHistory} variant="compact" />
        ),
      },
      {
        id: 'reasonForChange',
        size: 152,
        header: () => <span>Reason for change</span>,
        cell: ({ row }) => (
          <p
            className="line-clamp-2 text-xs leading-snug text-ink-secondary"
            title={row.original.candidate.reasonForChange}
          >
            {row.original.candidate.reasonForChange}
          </p>
        ),
      },
      {
        id: 'status',
        size: 108,
        header: () => renderSortHeader('Status', 'status'),
        cell: ({ row }) => <StatusBadge status={row.original.application.status} />,
      },
      {
        id: 'actions',
        size: 132,
        enableHiding: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const item = row.original;
          const isShortlisted = item.application.status === 'shortlisted';
          const isComparing = compareSet.has(item.application.id);

          return (
            <div className="flex items-center justify-end gap-1">
              {/* Quick hover/focus decisions */}
              <div className="flex items-center gap-1 opacity-100 transition-opacity duration-100 xl:opacity-0 xl:group-hover/row:opacity-100 xl:group-focus-within/row:opacity-100">
                <Button
                  variant={isShortlisted ? 'subtle' : 'shortlist'}
                  size="iconSm"
                  aria-label={`Shortlist ${item.candidate.fullName}`}
                  title="Shortlist (S)"
                  onClick={(e) => {
                    e.stopPropagation();
                    onShortlist(item);
                  }}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="hold"
                  size="iconSm"
                  aria-label={`Put ${item.candidate.fullName} on hold`}
                  title="Hold (H)"
                  onClick={(e) => {
                    e.stopPropagation();
                    onHold(item);
                  }}
                >
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="tactile"
                  size="iconSm"
                  aria-label={`Schedule interview for ${item.candidate.fullName}`}
                  title="Schedule (I)"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSchedule(item);
                  }}
                >
                  <CalendarClock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                </Button>
                <Button
                  variant="danger"
                  size="iconSm"
                  aria-label={`Reject ${item.candidate.fullName}`}
                  title="Reject (R)"
                  onClick={(e) => {
                    e.stopPropagation();
                    onReject(item);
                  }}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="iconSm"
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`More actions for ${item.candidate.fullName}`}
                  >
                    <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onOpenCandidate(item.application.id)}>
                    View full profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => toggleCompareId(item.application.id)}>
                    <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isComparing ? 'Remove from Compare' : 'Add to Compare'}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => onShortlist(item)}>
                    <Check className="h-3.5 w-3.5 text-status-shortlisted-fg" aria-hidden="true" />
                    <span>Shortlist</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onHold(item)}>
                    <Pause className="h-3.5 w-3.5 text-status-hold-fg" aria-hidden="true" />
                    <span>Hold</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onSchedule(item)}>
                    <CalendarClock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>Schedule interview</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive onSelect={() => onReject(item)}>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reject…</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [
      compareSet,
      orderedIds,
      hideSensitiveDetails,
      toggleCompareId,
      onOpenCandidate,
      onShortlist,
      onHold,
      onSchedule,
      onReject,
      renderSortHeader,
    ]
  );

  const table = useTable({
    features,
    data: items,
    columns,
    state: {
      columnVisibility: visibleColumns,
    },
  });

  const rows = table.getCoreRowModel().rows;
  const rowHeight = density === 'compact' ? 58 : 72;

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => rowHeight,
    overscan: 8,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalHeight = rowVirtualizer.getTotalSize();

  const paddingTop = virtualRows.length > 0 ? (virtualRows[0]?.start ?? 0) : 0;
  const paddingBottom =
    virtualRows.length > 0
      ? Math.max(0, totalHeight - (virtualRows[virtualRows.length - 1]?.end ?? 0))
      : 0;

  return (
    <div className="surface-content overflow-hidden rounded-[22px]">
      <div
        ref={scrollContainerRef}
        className="thin-scrollbar relative max-h-[calc(100dvh-252px)] min-h-[360px] overflow-auto"
      >
        <table className="w-full border-separate border-spacing-0 text-left text-[13px]">
          <thead className="sticky top-0 z-20 bg-[#EBF2FA]/85 backdrop-blur-md">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const colId = header.column.id;
                  const isSelect = colId === 'select';
                  const isName = colId === 'name';
                  const isActions = colId === 'actions';
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      style={{
                        width: header.getSize(),
                        minWidth: header.getSize(),
                      }}
                      className={cn(
                        'border-b border-white/65 bg-[#CFE0F4]/76 px-2.5 py-3 text-xs font-semibold text-ink-secondary whitespace-nowrap backdrop-blur-xl',
                        isSelect && 'sticky left-0 z-30 bg-[#CFE0F4]/90 px-1.5',
                        isName &&
                          'sticky left-[36px] z-30 border-r border-white/55 bg-[#CFE0F4]/90 shadow-[6px_0_16px_-8px_rgba(10,26,48,0.2)]',
                        isActions && 'text-right'
                      )}
                    >
                      <table.FlexRender header={header} />
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody>
            {paddingTop > 0 ? (
              <tr>
                <td style={{ height: `${paddingTop}px` }} colSpan={columns.length} />
              </tr>
            ) : null}

            {virtualRows.map((virtualRow) => {
              const row = rows[virtualRow.index];
              if (!row) return null;
              const item = row.original;
              const isOpen = openApplicationId === item.application.id;
              const isSelected = selectedSet.has(item.application.id);
              const isKeyboardFocused = focusedRowIndex === virtualRow.index;
              const isComparing = compareSet.has(item.application.id);

              const rowBg = isOpen
                ? 'bg-primary-soft/65'
                : isSelected
                  ? 'bg-primary-soft/40'
                  : 'bg-transparent hover:bg-white/32';

              const stickyCellBg = isOpen
                ? 'bg-[#C8DCF4]/92 backdrop-blur-xl'
                : isSelected
                  ? 'bg-[#D2E3F7]/92 backdrop-blur-xl'
                  : 'bg-[#D6E5F7]/84 backdrop-blur-xl group-hover/row:bg-[#E4EFFB]/92';

              return (
                <ContextMenu key={row.id}>
                  <ContextMenuTrigger asChild>
                    <tr
                      data-application-id={item.application.id}
                      data-selected={isSelected || undefined}
                      tabIndex={0}
                      onClick={(e) => {
                        if (e.shiftKey) {
                          toggleRowSelection(item.application.id, true, orderedIds);
                          return;
                        }
                        setFocusedRowIndex(virtualRow.index);
                        onOpenCandidate(item.application.id);
                      }}
                      onFocus={() => setFocusedRowIndex(virtualRow.index)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onOpenCandidate(item.application.id);
                        }
                      }}
                      style={{ height: `${rowHeight}px` }}
                      className={cn(
                        'group/row cursor-pointer transition-colors duration-75 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary',
                        rowBg,
                        isKeyboardFocused && 'ring-1 ring-inset ring-primary/35'
                      )}
                    >
                      {row.getVisibleCells().map((cell) => {
                        const colId = cell.column.id;
                        const isSelect = colId === 'select';
                        const isName = colId === 'name';
                        const isActions = colId === 'actions';
                        return (
                          <td
                            key={cell.id}
                            style={{
                              width: cell.column.getSize(),
                              maxWidth: cell.column.getSize(),
                            }}
                            className={cn(
                              'border-b border-white/45 px-2.5 align-middle',
                              density === 'compact' ? 'py-2' : 'py-3',
                              isSelect && cn('sticky left-0 z-10 px-1.5', stickyCellBg),
                              isName &&
                                cn(
                                  'sticky left-[36px] z-10 border-r border-white/55 shadow-[4px_0_12px_-6px_rgba(10,26,48,0.16)]',
                                  stickyCellBg
                                ),
                              isActions && 'text-right'
                            )}
                          >
                            <table.FlexRender cell={cell} />
                          </td>
                        );
                      })}
                    </tr>
                  </ContextMenuTrigger>
                  <ContextMenuContent>
                    <ContextMenuItem onSelect={() => onOpenCandidate(item.application.id)}>
                      Open candidate details
                    </ContextMenuItem>
                    <ContextMenuItem onSelect={() => toggleCompareId(item.application.id)}>
                      <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isComparing ? 'Remove from Compare' : 'Add to Compare'}</span>
                    </ContextMenuItem>
                    <ContextMenuSeparator />
                    <ContextMenuItem onSelect={() => onShortlist(item)}>
                      <Check
                        className="h-3.5 w-3.5 text-status-shortlisted-fg"
                        aria-hidden="true"
                      />
                      <span>Shortlist</span>
                    </ContextMenuItem>
                    <ContextMenuItem onSelect={() => onHold(item)}>
                      <Pause className="h-3.5 w-3.5 text-status-hold-fg" aria-hidden="true" />
                      <span>Hold</span>
                    </ContextMenuItem>
                    <ContextMenuItem onSelect={() => onSchedule(item)}>
                      <CalendarClock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      <span>Schedule interview</span>
                    </ContextMenuItem>
                    <ContextMenuSeparator />
                    <ContextMenuItem destructive onSelect={() => onReject(item)}>
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reject…</span>
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              );
            })}

            {paddingBottom > 0 ? (
              <tr>
                <td style={{ height: `${paddingBottom}px` }} colSpan={columns.length} />
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
