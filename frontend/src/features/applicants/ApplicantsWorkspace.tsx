import { AlertCircle, Inbox, RotateCcw, SearchX } from 'lucide-react';
import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '@/app/AppShell';
import { Button } from '@/components/ui/Button';
import {
  useBulkUpdateStatusMutation,
  useDeleteViewMutation,
  useImportCandidatesMutation,
  useResetSampleDataMutation,
  useRestoreApplicationsMutation,
  useSaveNoteMutation,
  useSaveViewMutation,
  useScheduleInterviewMutation,
  useUpdateStatusMutation,
  useWorkspaceDataset,
} from '@/data/queries';
import type { ImportCandidateEntry } from '@/data/repository';
import { exportApplicationsToCsv } from '@/domain/csv';
import {
  type ApplicationStatus,
  type EnrichedApplication,
  type RejectionReason,
  STATUS_META,
} from '@/domain/models';
import {
  computePipelineCounts,
  enrichApplications,
  filterAndSortApplications,
  getAvailableLocations,
  getAvailableSources,
} from '@/domain/selectors';
import { CommandPalette } from '@/features/command/CommandPalette';
import { KeyboardShortcutsDialog } from '@/features/command/KeyboardShortcutsDialog';
import { useRecruiterShortcuts } from '@/features/command/useRecruiterShortcuts';
import { CsvImportDialog } from '@/features/csv/CsvImportDialog';
import { CandidateDrawer } from '@/features/drawer/CandidateDrawer';
import { HoldDialog, RejectDialog } from '@/features/drawer/DecisionDialogs';
import { ScheduleInterviewDialog } from '@/features/schedule/ScheduleInterviewDialog';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useUiStore } from '@/state/uiStore';
import { ApplicantsTable } from './ApplicantsTable';
import { BulkActionBar } from './BulkActionBar';
import { FilterBar } from './FilterBar';
import { MobileCandidateList } from './MobileCandidateList';
import { PipelineTabs } from './PipelineTabs';
import { useApplicantUrlState } from './useApplicantUrlState';

// Lazy-loaded secondary workspace views to keep initial Applicants bundle lean
const LazyPipelineBoard = lazy(() => import('@/features/board/PipelineBoard'));
const LazyCompareView = lazy(() => import('@/features/compare/CompareView'));
const LazyInsightsView = lazy(() => import('@/features/insights/InsightsView'));

function ViewLoadingFallback({ label }: { label: string }) {
  return (
    <output
      aria-label={label}
      className="surface-content flex min-h-[340px] flex-col gap-3 rounded-[14px] p-5"
    >
      <div className="h-6 w-44 animate-pulse rounded-[6px] bg-surface-inset" />
      <div className="grid flex-1 grid-cols-1 gap-3 md:grid-cols-3">
        {['v1', 'v2', 'v3'].map((k) => (
          <div key={k} className="h-56 animate-pulse rounded-[12px] bg-surface-inset/75" />
        ))}
      </div>
    </output>
  );
}

export function ApplicantsWorkspace() {
  const { data: dataset, isLoading, isError, error, refetch } = useWorkspaceDataset();

  const updateStatusMutation = useUpdateStatusMutation();
  const bulkStatusMutation = useBulkUpdateStatusMutation();
  const restoreMutation = useRestoreApplicationsMutation();
  const scheduleMutation = useScheduleInterviewMutation();
  const saveNoteMutation = useSaveNoteMutation();
  const importMutation = useImportCandidatesMutation();
  const saveViewMutation = useSaveViewMutation();
  const deleteViewMutation = useDeleteViewMutation();
  const resetMutation = useResetSampleDataMutation();

  const urlState = useApplicantUrlState();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastFocusedAppIdRef = useRef<string | null>(null);

  const isMobile = useMediaQuery('(max-width: 767px)');
  const hideSensitiveDetails = useUiStore((s) => s.hideSensitiveDetails);
  const selectedIds = useUiStore((s) => s.selectedIds);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const compareIds = useUiStore((s) => s.compareIds);
  const toggleCompareId = useUiStore((s) => s.toggleCompareId);
  const clearCompareIds = useUiStore((s) => s.clearCompareIds);
  const csvImportOpen = useUiStore((s) => s.csvImportOpen);
  const setCsvImportOpen = useUiStore((s) => s.setCsvImportOpen);
  const commandPaletteOpen = useUiStore((s) => s.commandPaletteOpen);
  const shortcutsHelpOpen = useUiStore((s) => s.shortcutsHelpOpen);

  const [announcement, setAnnouncement] = useState('');
  const [holdTarget, setHoldTarget] = useState<EnrichedApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<EnrichedApplication | null>(null);
  const [bulkRejectOpen, setBulkRejectOpen] = useState(false);
  const [scheduleTarget, setScheduleTarget] = useState<EnrichedApplication | null>(null);

  const enrichedAll = useMemo(() => (dataset ? enrichApplications(dataset) : []), [dataset]);

  const jobCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of enrichedAll) {
      counts[item.application.jobId] = (counts[item.application.jobId] ?? 0) + 1;
    }
    return counts;
  }, [enrichedAll]);

  const pipelineCounts = useMemo(
    () => computePipelineCounts(enrichedAll, urlState.filters.jobId),
    [enrichedAll, urlState.filters.jobId]
  );

  const availableLocations = useMemo(
    () => getAvailableLocations(enrichedAll, urlState.filters.jobId),
    [enrichedAll, urlState.filters.jobId]
  );

  const availableSources = useMemo(
    () => getAvailableSources(enrichedAll, urlState.filters.jobId),
    [enrichedAll, urlState.filters.jobId]
  );

  const visibleItems = useMemo(
    () => filterAndSortApplications(enrichedAll, urlState.filters),
    [enrichedAll, urlState.filters]
  );

  // Items for Pipeline Board (apply job + search + filters, but show ALL 5 stage columns)
  const boardItems = useMemo(
    () =>
      filterAndSortApplications(enrichedAll, {
        ...urlState.filters,
        status: 'all',
      }),
    [enrichedAll, urlState.filters]
  );

  const openItem = useMemo(() => {
    if (!urlState.openApplicationId) return null;
    return (
      visibleItems.find((i) => i.application.id === urlState.openApplicationId) ??
      enrichedAll.find((i) => i.application.id === urlState.openApplicationId) ??
      null
    );
  }, [urlState.openApplicationId, visibleItems, enrichedAll]);

  const openIndexInVisible = useMemo(() => {
    if (!openItem) return -1;
    return visibleItems.findIndex((i) => i.application.id === openItem.application.id);
  }, [openItem, visibleItems]);

  const openActivities = useMemo(() => {
    if (!dataset || !openItem) return [];
    return dataset.activities
      .filter((a) => a.applicationId === openItem.application.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [dataset, openItem]);

  const { setOpenApplicationId } = urlState;

  const handleOpenCandidate = useCallback(
    (applicationId: string) => {
      lastFocusedAppIdRef.current = applicationId;
      setOpenApplicationId(applicationId);
    },
    [setOpenApplicationId]
  );

  const handleCloseDrawer = useCallback(() => {
    const returnId = lastFocusedAppIdRef.current ?? urlState.openApplicationId;
    setOpenApplicationId(null);
    if (returnId) {
      window.requestAnimationFrame(() => {
        const row = document.querySelector<HTMLElement>(
          `tr[data-application-id="${CSS.escape(returnId)}"]`
        );
        row?.focus();
      });
    }
  }, [setOpenApplicationId, urlState.openApplicationId]);

  const handlePrevCandidate = useCallback(() => {
    if (openIndexInVisible > 0) {
      const prev = visibleItems[openIndexInVisible - 1];
      if (prev) handleOpenCandidate(prev.application.id);
    }
  }, [openIndexInVisible, visibleItems, handleOpenCandidate]);

  const handleNextCandidate = useCallback(() => {
    if (openIndexInVisible >= 0 && openIndexInVisible < visibleItems.length - 1) {
      const next = visibleItems[openIndexInVisible + 1];
      if (next) handleOpenCandidate(next.application.id);
    }
  }, [openIndexInVisible, visibleItems, handleOpenCandidate]);

  const handleDirectStatusMove = useCallback(
    async (item: EnrichedApplication, toStatus: ApplicationStatus) => {
      if (item.application.status === toStatus) {
        toast.info(`${item.candidate.fullName} is already ${STATUS_META[toStatus].label}.`);
        return;
      }
      try {
        const result = await updateStatusMutation.mutateAsync({
          applicationId: item.application.id,
          toStatus,
        });
        const label = STATUS_META[toStatus].label;
        const msg = `${item.candidate.fullName} moved to ${label}.`;
        setAnnouncement(msg);
        toast.success(msg, {
          duration: 7000,
          action: {
            label: 'Undo',
            onClick: () => {
              void restoreMutation
                .mutateAsync({
                  snapshots: [result.previousApplication],
                  summary: `Undid move to ${label}`,
                })
                .then(() => {
                  const undoMsg = `Restored ${item.candidate.fullName} to ${STATUS_META[result.previousApplication.status].label}.`;
                  setAnnouncement(undoMsg);
                  toast.info(undoMsg);
                });
            },
          },
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not update status.');
      }
    },
    [updateStatusMutation, restoreMutation]
  );

  const handleShortlist = useCallback(
    (item: EnrichedApplication) => {
      void handleDirectStatusMove(item, 'shortlisted');
    },
    [handleDirectStatusMove]
  );

  const handleBoardStageMove = useCallback(
    (item: EnrichedApplication, targetStage: ApplicationStatus) => {
      if (targetStage === 'rejected') {
        setRejectTarget(item);
        return;
      }
      if (targetStage === 'scheduled') {
        setScheduleTarget(item);
        return;
      }
      if (targetStage === 'on_hold') {
        setHoldTarget(item);
        return;
      }
      void handleDirectStatusMove(item, targetStage);
    },
    [handleDirectStatusMove]
  );

  const handleConfirmHold = useCallback(
    async (data: { followUpDate?: string; note?: string }) => {
      if (!holdTarget) return;
      try {
        const result = await updateStatusMutation.mutateAsync({
          applicationId: holdTarget.application.id,
          toStatus: 'on_hold',
          followUpDate: data.followUpDate,
          rejectionNote: data.note,
        });
        const msg = `${holdTarget.candidate.fullName} moved to On hold.`;
        setAnnouncement(msg);
        toast.success(msg, {
          duration: 7000,
          action: {
            label: 'Undo',
            onClick: () => {
              void restoreMutation
                .mutateAsync({
                  snapshots: [result.previousApplication],
                  summary: 'Undid move to On hold',
                })
                .then(() => {
                  toast.info(`Restored ${holdTarget.candidate.fullName}.`);
                });
            },
          },
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not put candidate on hold.');
      }
    },
    [holdTarget, updateStatusMutation, restoreMutation]
  );

  const handleConfirmReject = useCallback(
    async (data: { reason: RejectionReason; note?: string }) => {
      if (!rejectTarget) return;
      try {
        const result = await updateStatusMutation.mutateAsync({
          applicationId: rejectTarget.application.id,
          toStatus: 'rejected',
          rejectionReason: data.reason,
          rejectionNote: data.note,
        });
        const msg = `${rejectTarget.candidate.fullName} moved to Rejected.`;
        setAnnouncement(msg);
        toast.success(msg, {
          duration: 7000,
          action: {
            label: 'Undo',
            onClick: () => {
              void restoreMutation
                .mutateAsync({
                  snapshots: [result.previousApplication],
                  summary: 'Undid rejection',
                })
                .then(() => {
                  toast.info(`Restored ${rejectTarget.candidate.fullName}.`);
                });
            },
          },
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not reject candidate.');
      }
    },
    [rejectTarget, updateStatusMutation, restoreMutation]
  );

  const handleBulkStatus = useCallback(
    async (toStatus: ApplicationStatus, reason?: RejectionReason, note?: string) => {
      if (selectedIds.length === 0) return;
      try {
        const result = await bulkStatusMutation.mutateAsync({
          applicationIds: selectedIds,
          toStatus,
          rejectionReason: reason,
          rejectionNote: note,
        });
        const count = result.updatedApplications.length;
        const label = STATUS_META[toStatus].label;
        const msg = `Moved ${count} ${count === 1 ? 'candidate' : 'candidates'} to ${label}.`;
        clearSelection();
        setAnnouncement(msg);
        toast.success(msg, {
          duration: 8000,
          action: {
            label: 'Undo',
            onClick: () => {
              void restoreMutation
                .mutateAsync({
                  snapshots: result.previousApplications,
                  summary: `Undid bulk move to ${label}`,
                })
                .then(() => {
                  toast.info(`Restored ${count} candidates.`);
                });
            },
          },
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Bulk update failed.');
      }
    },
    [selectedIds, bulkStatusMutation, clearSelection, restoreMutation]
  );

  const handleCompareSelected = useCallback(() => {
    const slice = selectedIds.slice(0, 3);
    clearCompareIds();
    for (const id of slice) {
      toggleCompareId(id);
    }
    clearSelection();
    urlState.setActiveView('compare');
  }, [selectedIds, clearCompareIds, toggleCompareId, clearSelection, urlState]);

  const handleConfirmSchedule = useCallback(
    async (payload: Parameters<typeof scheduleMutation.mutateAsync>[0]) => {
      if (!scheduleTarget) return;
      try {
        const result = await scheduleMutation.mutateAsync(payload);
        const msg = `Scheduled ${payload.round} for ${scheduleTarget.candidate.fullName}.`;
        setAnnouncement(msg);
        toast.success(msg, {
          description: 'Recorded locally — no calendar invite was sent.',
          duration: 7000,
          action: {
            label: 'Undo',
            onClick: () => {
              void restoreMutation
                .mutateAsync({
                  snapshots: [result.previousApplication],
                  summary: 'Undid interview scheduling',
                })
                .then(() => {
                  toast.info(`Restored ${scheduleTarget.candidate.fullName}.`);
                });
            },
          },
        });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not save interview.');
      }
    },
    [scheduleTarget, scheduleMutation, restoreMutation]
  );

  const handleSaveNote = useCallback(
    async (applicationId: string, content: string) => {
      await saveNoteMutation.mutateAsync({ applicationId, content });
    },
    [saveNoteMutation]
  );

  const handleImportCandidates = useCallback(
    async (jobId: string, entries: ImportCandidateEntry[]) => {
      const count = await importMutation.mutateAsync({ jobId, entries });
      const msg = `Imported ${count} ${count === 1 ? 'candidate' : 'candidates'} into pipeline.`;
      setAnnouncement(msg);
      toast.success(msg);
      urlState.setJobId(jobId);
      urlState.setStatus('new');
    },
    [importMutation, urlState]
  );

  const handleExportCsv = useCallback(() => {
    const csv = exportApplicationsToCsv(visibleItems, hideSensitiveDetails);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `talenttap-applicants-${urlState.filters.jobId}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${visibleItems.length} rows to CSV.`);
  }, [visibleItems, hideSensitiveDetails, urlState.filters.jobId]);

  const handleSaveCurrentView = useCallback(
    async (name: string) => {
      await saveViewMutation.mutateAsync({
        name,
        ...urlState.filters,
      });
      toast.success(`Saved view "${name}".`);
    },
    [saveViewMutation, urlState.filters]
  );

  const handleDeleteSavedView = useCallback(
    async (viewId: string) => {
      await deleteViewMutation.mutateAsync(viewId);
      toast.info('Removed saved view.');
    },
    [deleteViewMutation]
  );

  const handleResetSampleData = useCallback(async () => {
    try {
      await resetMutation.mutateAsync();
      clearSelection();
      clearCompareIds();
      urlState.setOpenApplicationId(null);
      toast.success('Sample data reset to initial state.');
      setAnnouncement('Sample data reset.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reset sample data.');
    }
  }, [resetMutation, clearSelection, clearCompareIds, urlState]);

  const hasActiveModal = Boolean(
    holdTarget ||
      rejectTarget ||
      bulkRejectOpen ||
      scheduleTarget ||
      csvImportOpen ||
      commandPaletteOpen ||
      shortcutsHelpOpen
  );

  useRecruiterShortcuts({
    items: visibleItems,
    openItem,
    hasActiveModal,
    searchInputRef,
    onOpenCandidate: handleOpenCandidate,
    onShortlist: handleShortlist,
    onHold: setHoldTarget,
    onReject: setRejectTarget,
    onSchedule: setScheduleTarget,
  });

  if (isError) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas p-6">
        <div
          role="alert"
          className="surface-content flex max-w-md flex-col items-start gap-4 rounded-[16px] p-6"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-status-rejected-border bg-status-rejected-bg text-status-rejected-fg">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-ink">Unable to load workspace data</h1>
            <p className="mt-1 text-sm text-ink-secondary">
              {error instanceof Error ? error.message : 'Storage or API data could not be read.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="md" onClick={() => void refetch()}>
              Try again
            </Button>
            <Button
              variant="tactile"
              size="md"
              loading={resetMutation.isPending}
              onClick={() => void handleResetSampleData()}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset sample data</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AppShell
      jobs={dataset?.jobs ?? []}
      jobCounts={jobCounts}
      activeJobId={urlState.filters.jobId}
      activeView={urlState.activeView}
      compareCount={compareIds.length}
      resetting={resetMutation.isPending}
      enableExtras
      onSelectJob={(jobId) => {
        clearSelection();
        urlState.setJobId(jobId);
      }}
      onSelectView={urlState.setActiveView}
      onResetSampleData={() => void handleResetSampleData()}
    >
      {/* Screen-reader live region for status changes */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      {/* Pipeline Tabs & Result Summary (shown on Table view) */}
      {urlState.activeView === 'table' ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PipelineTabs
            activeTab={urlState.filters.status}
            counts={pipelineCounts}
            onChange={(tab) => {
              clearSelection();
              urlState.setStatus(tab);
            }}
          />
          <div className="text-xs font-medium text-ink-secondary tabular-nums">
            Showing <span className="font-semibold text-ink">{visibleItems.length}</span> of{' '}
            <span className="font-semibold text-ink">{pipelineCounts.all}</span> applicants
          </div>
        </div>
      ) : null}

      {/* Filter Bar (shown on Table & Board views) */}
      {urlState.activeView === 'table' || urlState.activeView === 'board' ? (
        <FilterBar
          filters={urlState.filters}
          activeFilterCount={urlState.activeFilterCount}
          availableLocations={availableLocations}
          availableSources={availableSources}
          savedViews={dataset?.savedViews ?? []}
          totalMatched={urlState.activeView === 'board' ? boardItems.length : visibleItems.length}
          searchInputRef={searchInputRef}
          onSearchChange={urlState.setSearch}
          onLocationsChange={urlState.setLocations}
          onSourcesChange={urlState.setSources}
          onExperienceChange={urlState.setExperienceRange}
          onMaxNoticeChange={urlState.setMaxNoticeDays}
          onSortChange={urlState.setSort}
          onClearAll={urlState.clearAllFilters}
          onApplySavedView={urlState.applySavedView}
          onSaveCurrentView={handleSaveCurrentView}
          onDeleteSavedView={handleDeleteSavedView}
          onExportCsv={handleExportCsv}
          onOpenCsvImport={() => setCsvImportOpen(true)}
        />
      ) : null}

      {/* Main Content View */}
      {isLoading ? (
        <output
          aria-label="Loading candidates"
          className="surface-content flex flex-col gap-3 rounded-[14px] p-4"
        >
          {['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'].map((id) => (
            <div key={id} className="h-11 animate-pulse rounded-[8px] bg-surface-inset/75" />
          ))}
        </output>
      ) : urlState.activeView === 'board' ? (
        <Suspense fallback={<ViewLoadingFallback label="Loading pipeline board" />}>
          <LazyPipelineBoard
            items={boardItems}
            onOpenCandidate={handleOpenCandidate}
            onMoveStage={handleBoardStageMove}
          />
        </Suspense>
      ) : urlState.activeView === 'compare' ? (
        <Suspense fallback={<ViewLoadingFallback label="Loading candidate comparison" />}>
          <LazyCompareView
            allItems={enrichedAll}
            onOpenCandidate={handleOpenCandidate}
            onShortlist={handleShortlist}
            onHold={setHoldTarget}
            onReject={setRejectTarget}
            onSchedule={setScheduleTarget}
          />
        </Suspense>
      ) : urlState.activeView === 'insights' ? (
        <Suspense fallback={<ViewLoadingFallback label="Loading insights" />}>
          <LazyInsightsView items={enrichedAll} jobId={urlState.filters.jobId} />
        </Suspense>
      ) : pipelineCounts.all === 0 ? (
        <div className="surface-content flex flex-col items-center justify-center rounded-[14px] px-6 py-16 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-[12px] border border-border bg-surface-subtle text-ink-secondary">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-ink">No applicants for this opening</h2>
          <p className="mt-1 max-w-sm text-xs text-ink-secondary">
            Import candidates via CSV, switch openings, or reset sample data to explore TalentTap.
          </p>
          <div className="mt-4 flex gap-2">
            <Button variant="primary" size="sm" onClick={() => setCsvImportOpen(true)}>
              Import CSV
            </Button>
            <Button variant="tactile" size="sm" onClick={() => void handleResetSampleData()}>
              Reset sample data
            </Button>
          </div>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="surface-content flex flex-col items-center justify-center rounded-[14px] px-6 py-16 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-[12px] border border-border bg-surface-subtle text-ink-secondary">
            <SearchX className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-ink">No matching candidates</h2>
          <p className="mt-1 max-w-sm text-xs text-ink-secondary">
            No candidates match your current stage, search, or filters. Clear filters to view all{' '}
            {pipelineCounts.all} applicants.
          </p>
          <Button variant="primary" size="sm" className="mt-4" onClick={urlState.clearAllFilters}>
            Clear filters
          </Button>
        </div>
      ) : isMobile ? (
        <MobileCandidateList
          items={visibleItems}
          onOpenCandidate={handleOpenCandidate}
          onShortlist={handleShortlist}
          onHold={setHoldTarget}
          onReject={setRejectTarget}
          onSchedule={setScheduleTarget}
        />
      ) : (
        <ApplicantsTable
          items={visibleItems}
          openApplicationId={urlState.openApplicationId}
          sortBy={urlState.filters.sortBy}
          sortDir={urlState.filters.sortDir}
          onSortChange={urlState.setSort}
          onOpenCandidate={handleOpenCandidate}
          onShortlist={handleShortlist}
          onHold={setHoldTarget}
          onReject={setRejectTarget}
          onSchedule={setScheduleTarget}
        />
      )}

      {/* Floating Bulk Action Bar */}
      {urlState.activeView === 'table' ? (
        <BulkActionBar
          selectedCount={selectedIds.length}
          loading={bulkStatusMutation.isPending}
          onShortlistSelected={() => void handleBulkStatus('shortlisted')}
          onHoldSelected={() => void handleBulkStatus('on_hold')}
          onRejectSelected={() => setBulkRejectOpen(true)}
          onCompareSelected={handleCompareSelected}
          onClearSelection={clearSelection}
        />
      ) : null}

      {/* Candidate Detail Drawer */}
      <CandidateDrawer
        item={openItem}
        activities={openActivities}
        hasPrev={openIndexInVisible > 0}
        hasNext={openIndexInVisible >= 0 && openIndexInVisible < visibleItems.length - 1}
        currentIndex={Math.max(openIndexInVisible, 0)}
        totalCount={visibleItems.length}
        onClose={handleCloseDrawer}
        onPrev={handlePrevCandidate}
        onNext={handleNextCandidate}
        onShortlist={handleShortlist}
        onHold={setHoldTarget}
        onReject={setRejectTarget}
        onSchedule={setScheduleTarget}
        onSaveNote={handleSaveNote}
      />

      {/* Hold Dialog */}
      <HoldDialog
        open={Boolean(holdTarget)}
        onOpenChange={(open) => !open && setHoldTarget(null)}
        candidateLabel={holdTarget?.candidate.fullName ?? 'candidate'}
        initialFollowUpDate={holdTarget?.application.followUpDate}
        loading={updateStatusMutation.isPending}
        onConfirm={handleConfirmHold}
      />

      {/* Single Reject Dialog */}
      <RejectDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        candidateLabel={rejectTarget?.candidate.fullName ?? 'candidate'}
        loading={updateStatusMutation.isPending}
        onConfirm={handleConfirmReject}
      />

      {/* Bulk Reject Confirmation Dialog */}
      <RejectDialog
        open={bulkRejectOpen}
        onOpenChange={setBulkRejectOpen}
        candidateLabel={`${selectedIds.length} candidates`}
        isBulk
        bulkCount={selectedIds.length}
        loading={bulkStatusMutation.isPending}
        onConfirm={async (data) => {
          await handleBulkStatus('rejected', data.reason, data.note);
        }}
      />

      {/* Schedule Interview Dialog */}
      {dataset ? (
        <ScheduleInterviewDialog
          open={Boolean(scheduleTarget)}
          onOpenChange={(open) => !open && setScheduleTarget(null)}
          item={scheduleTarget}
          dataset={dataset}
          loading={scheduleMutation.isPending}
          onConfirm={handleConfirmSchedule}
        />
      ) : null}

      {/* CSV Import Wizard */}
      <CsvImportDialog
        open={csvImportOpen}
        onOpenChange={setCsvImportOpen}
        jobs={dataset?.jobs ?? []}
        defaultJobId={urlState.filters.jobId}
        loading={importMutation.isPending}
        onImport={handleImportCandidates}
      />

      {/* Command Palette (Cmd/Ctrl+K) */}
      <CommandPalette
        jobs={dataset?.jobs ?? []}
        items={enrichedAll}
        onSelectJob={urlState.setJobId}
        onSelectView={urlState.setActiveView}
        onOpenCandidate={handleOpenCandidate}
        onExportCsv={handleExportCsv}
        onOpenCsvImport={() => setCsvImportOpen(true)}
        onResetSampleData={() => void handleResetSampleData()}
      />

      {/* Keyboard Shortcuts Reference (?) */}
      <KeyboardShortcutsDialog />
    </AppShell>
  );
}
