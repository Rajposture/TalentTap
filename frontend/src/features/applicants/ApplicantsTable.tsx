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
import { useCallback, useMemo, useRef, useState } from 'react';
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
  const [isScrolledX, setIsScrolledX] = useState(false);
  const [isScrolledY, setIsScrolledY] = useState(false);

  const handleTableScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const nextX = el.scrollLeft > 2;
    const nextY = el.scrollTop > 2;
    setIsScrolledX((prev) => (prev === nextX ? prev : nextX));
    setIsScrolledY((prev) => (prev === nextY ? prev : nextY));
  }, []);

  const density = useUiStore((s) => s.density);
  const visibleColumns = useUiStore((s) => s.visibleColumns);
  const hideSensitiveDetails = useUiStore((s) => s.hideSensitiveDetails);
  const selectedIds = useUiStore((s) => s.selectedIds);
  const toggleRowSelection = useUiStore((s) => s.toggleRowSelection);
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
        size: 44,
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
        size: 228,
        enableHiding: false,
        header: () => renderSortHeader('Name', 'fullName'),
        cell: ({ row }) => {
          const item = row.original;
          const isReferral = item.application.source === 'TimeTappers Referral';
          const isComparing = compareSet.has(item.application.id);
          return (
            <div className="flex min-w-0 items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full border border-white/85 bg-white/38 text-xs font-semibold text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-sm"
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
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-status-hold-border bg-status-hold-bg px-1.5 py-0.5 text-[10px] font-semibold text-status-hold-fg"
                    >
                      <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Dup</span>
                    </span>
                  ) : null}
                  {isComparing ? (
                    <span className="inline-flex shrink-0 items-center rounded-full border border-primary-border bg-primary-soft px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                      Compare
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-secondary">
                  {isReferral && item.application.referrerName ? (
                    <span className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-primary-soft/80 px-2 py-0.2 font-medium text-primary">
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
        size: 98,
        header: () => renderSortHeader('Experience', 'experience'),
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-medium text-ink tabular-nums">
            {formatExperience(row.original.candidate.totalExperienceYears)}
          </span>
        ),
      },
      {
        id: 'currentCompany',
        size: 146,
        header: () => <span>Current company</span>,
        cell: ({ row }) => (
          <span className="block truncate text-ink" title={row.original.candidate.currentCompany}>
            {row.original.candidate.currentCompany}
          </span>
        ),
      },
      {
        id: 'designation',
        size: 168,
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
        size: 112,
        header: () => <span>Location</span>,
        cell: ({ row }) => (
          <span className="block truncate text-ink-secondary">
            {row.original.candidate.location}
          </span>
        ),
      },
      {
        id: 'ctc',
        size: 122,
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
        size: 176,
        header: () => renderSortHeader('Tenure', 'averageTenure'),
        cell: ({ row }) => (
          <CareerTimeline workHistory={row.original.candidate.workHistory} variant="compact" />
        ),
      },
      {
        id: 'reasonForChange',
        size: 196,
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
        size: 132,
        header: () => renderSortHeader('Status', 'status'),
        cell: ({ row }) => <StatusBadge status={row.original.application.status} />,
      },
      {
        id: 'actions',
        size: 196,
        enableHiding: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const item = row.original;
          const isShortlisted = item.application.status === 'shortlisted';
          const isComparing = compareSet.has(item.application.id);

          return (
            <div className="flex items-center justify-end gap-1.5">
              {/* Quick hover/focus decisions — cleanly contained inside dedicated 188px Actions column */}
              <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity duration-150 xl:opacity-0 xl:group-hover/row:opacity-100 xl:group-focus-within/row:opacity-100">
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
  const rowHeight = density === 'compact' ? 64 : 78;
  const totalTableWidth = table
    .getVisibleLeafColumns()
    .reduce((sum, col) => sum + col.getSize(), 0);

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
    <div className="surface-content overflow-hidden rounded-[24px]">
      <div
        ref={scrollContainerRef}
        onScroll={handleTableScroll}
        className="thin-scrollbar relative max-h-[calc(100dvh-252px)] min-h-[360px] overflow-auto"
      >
        <table
          style={{ minWidth: `${totalTableWidth}px` }}
          className="w-full table-fixed border-separate border-spacing-0 text-left text-[13px]"
        >
          <thead className="sticky top-0 z-20">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const colId = header.column.id;
                  const isSelect = colId === 'select';
                  const isName = colId === 'name';
                  const isActions = colId === 'actions';
                  const headerGlassBg =
                    isScrolledY || (isScrolledX && (isSelect || isName))
                      ? 'bg-[#D6E9FC]/94 backdrop-blur-2xl'
                      : 'bg-white/22 backdrop-blur-xl';

                  return (
                    <th
                      key={header.id}
                      scope="col"
                      style={{
                        width: `${header.getSize()}px`,
                        minWidth: `${header.getSize()}px`,
                        maxWidth: `${header.getSize()}px`,
                      }}
                      className={cn(
                        'border-b border-white/60 px-3.5 py-3.5 text-xs font-semibold text-ink-secondary whitespace-nowrap transition-colors duration-150',
                        headerGlassBg,
                        isSelect && 'sticky left-0 z-30 px-2',
                        isName &&
                          cn(
                            'sticky left-[44px] z-30',
                            isScrolledX &&
                              'border-r border-white/65 shadow-[8px_0_18px_-8px_rgba(14,42,78,0.18)]'
                          ),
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
              const isComparing = compareSet.has(item.application.id);

              const rowBg = isOpen
                ? 'bg-white/46 shadow-[inset_0_1px_0_rgba(255,255,255,0.88),inset_0_-1px_0_rgba(255,255,255,0.55)]'
                : isSelected
                  ? 'bg-[#CFE5FB]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]'
                  : 'bg-transparent hover:bg-white/32';

              const stickyCellBg = isScrolledX
                ? isOpen
                  ? 'bg-[#C8E1FA]/97 backdrop-blur-3xl'
                  : isSelected
                    ? 'bg-[#D0E6FC]/96 backdrop-blur-3xl'
                    : 'bg-[#D6E9FC]/96 backdrop-blur-3xl group-hover/row:bg-[#E2F0FD]/97'
                : 'bg-transparent';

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
                        'group/row cursor-pointer transition-colors duration-150 focus-visible:bg-white/48 focus-visible:outline-none',
                        rowBg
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
                              width: `${cell.column.getSize()}px`,
                              minWidth: `${cell.column.getSize()}px`,
                              maxWidth: `${cell.column.getSize()}px`,
                            }}
                            className={cn(
                              'border-b border-white/45 px-3.5 align-middle transition-colors duration-150',
                              density === 'compact' ? 'py-2.5' : 'py-3.5',
                              isSelect && cn('sticky left-0 z-10 px-2', stickyCellBg),
                              isName &&
                                cn(
                                  'sticky left-[44px] z-10',
                                  stickyCellBg,
                                  isScrolledX &&
                                    'border-r border-white/65 shadow-[8px_0_18px_-8px_rgba(14,42,78,0.16)]'
                                ),
                              isActions && 'text-right'
                            )}
                          >
                            {isSelect ? (
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'pointer-events-none absolute top-2.5 bottom-2.5 left-1 w-[3px] rounded-full bg-gradient-to-b from-[#3B77B8] via-[#1C4470] to-[#D4A12A] shadow-[0_0_8px_rgba(36,74,117,0.42)] transition-opacity duration-150',
                                  isOpen || isSelected
                                    ? 'opacity-100'
                                    : 'opacity-0 group-focus-visible/row:opacity-100'
                                )}
                              />
                            ) : null}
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
