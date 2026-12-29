import { AlertCircle, Inbox, RotateCcw, SearchX } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '@/app/AppShell';
import { Button } from '@/components/ui/Button';
import {
  useDeleteViewMutation,
  useResetSampleDataMutation,
  useRestoreApplicationsMutation,
  useSaveNoteMutation,
  useSaveViewMutation,
  useScheduleInterviewMutation,
  useUpdateStatusMutation,
  useWorkspaceDataset,
} from '@/data/queries';
import { exportApplicationsToCsv } from '@/domain/csv';
import { type EnrichedApplication, type RejectionReason, STATUS_META } from '@/domain/models';
import {
  computePipelineCounts,
  enrichApplications,
  filterAndSortApplications,
  getAvailableLocations,
  getAvailableSources,
} from '@/domain/selectors';
import { CandidateDrawer } from '@/features/drawer/CandidateDrawer';
import { HoldDialog, RejectDialog } from '@/features/drawer/DecisionDialogs';
import { ScheduleInterviewDialog } from '@/features/schedule/ScheduleInterviewDialog';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useUiStore } from '@/state/uiStore';
import { ApplicantsTable } from './ApplicantsTable';
import { FilterBar } from './FilterBar';
import { MobileCandidateList } from './MobileCandidateList';
import { PipelineTabs } from './PipelineTabs';
import { useApplicantUrlState } from './useApplicantUrlState';

export function ApplicantsWorkspace() {
  const { data: dataset, isLoading, isError, error, refetch } = useWorkspaceDataset();

  const updateStatusMutation = useUpdateStatusMutation();
  const restoreMutation = useRestoreApplicationsMutation();
  const scheduleMutation = useScheduleInterviewMutation();
  const saveNoteMutation = useSaveNoteMutation();
  const saveViewMutation = useSaveViewMutation();
  const deleteViewMutation = useDeleteViewMutation();
  const resetMutation = useResetSampleDataMutation();

  const urlState = useApplicantUrlState();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastFocusedAppIdRef = useRef<string | null>(null);

  const isMobile = useMediaQuery('(max-width: 767px)');
  const hideSensitiveDetails = useUiStore((s) => s.hideSensitiveDetails);
  const compareIds = useUiStore((s) => s.compareIds);
  const setCsvImportOpen = useUiStore((s) => s.setCsvImportOpen);

  const [announcement, setAnnouncement] = useState('');
  const [holdTarget, setHoldTarget] = useState<EnrichedApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<EnrichedApplication | null>(null);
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

  // Open candidate lookup: search visible list first, then full enriched list so deep links work even across stage changes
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

  const handleOpenCandidate = useCallback(
    (applicationId: string) => {
      lastFocusedAppIdRef.current = applicationId;
      urlState.setOpenApplicationId(applicationId);
    },
    [urlState]
  );

  const handleCloseDrawer = useCallback(() => {
    const returnId = lastFocusedAppIdRef.current ?? urlState.openApplicationId;
    urlState.setOpenApplicationId(null);
    if (returnId) {
      window.requestAnimationFrame(() => {
        const row = document.querySelector<HTMLElement>(
          `tr[data-application-id="${CSS.escape(returnId)}"]`
        );
        row?.focus();
      });
    }
  }, [urlState]);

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

  const handleShortlist = useCallback(
    async (item: EnrichedApplication) => {
      if (item.application.status === 'shortlisted') {
        toast.info(`${item.candidate.fullName} is already Shortlisted.`);
        return;
      }
      try {
        const result = await updateStatusMutation.mutateAsync({
          applicationId: item.application.id,
          toStatus: 'shortlisted',
        });
        const msg = `${item.candidate.fullName} moved to Shortlisted.`;
        setAnnouncement(msg);
        toast.success(msg, {
          duration: 7000,
          action: {
            label: 'Undo',
            onClick: () => {
              void restoreMutation
                .mutateAsync({
                  snapshots: [result.previousApplication],
                  summary: `Undid move to ${STATUS_META.shortlisted.label}`,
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
      urlState.setOpenApplicationId(null);
      toast.success('Sample data reset to initial state.');
      setAnnouncement('Sample data reset.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reset sample data.');
    }
  }, [resetMutation, urlState]);

  // Storage or query error state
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
      enableExtras={false}
      onSelectJob={urlState.setJobId}
      onSelectView={urlState.setActiveView}
      onResetSampleData={() => void handleResetSampleData()}
    >
      {/* Screen-reader live region for status updates */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      {/* Pipeline Tabs & Result Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PipelineTabs
          activeTab={urlState.filters.status}
          counts={pipelineCounts}
          onChange={urlState.setStatus}
        />
        <div className="text-xs font-medium text-ink-secondary tabular-nums">
          Showing <span className="font-semibold text-ink">{visibleItems.length}</span> of{' '}
          <span className="font-semibold text-ink">{pipelineCounts.all}</span> applicants
        </div>
      </div>

      {/* Search, Filters, Sort, Saved Views, Density, Columns, CSV */}
      <FilterBar
        filters={urlState.filters}
        activeFilterCount={urlState.activeFilterCount}
        availableLocations={availableLocations}
        availableSources={availableSources}
        savedViews={dataset?.savedViews ?? []}
        totalMatched={visibleItems.length}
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

      {/* Main Content Area */}
      {isLoading ? (
        <output
          aria-label="Loading candidates"
          className="surface-content flex flex-col gap-3 rounded-[14px] p-4"
        >
          {['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'].map((id) => (
            <div key={id} className="h-11 animate-pulse rounded-[8px] bg-surface-inset/75" />
          ))}
        </output>
      ) : pipelineCounts.all === 0 ? (
        <div className="surface-content flex flex-col items-center justify-center rounded-[14px] px-6 py-16 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-[12px] border border-border bg-surface-subtle text-ink-secondary">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-ink">No applicants for this opening</h2>
          <p className="mt-1 max-w-sm text-xs text-ink-secondary">
            Switch to another opening or reset sample data to inspect seeded candidates.
          </p>
          <Button
            variant="tactile"
            size="sm"
            className="mt-4"
            onClick={() => void handleResetSampleData()}
          >
            Reset sample data
          </Button>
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
          onShortlist={(item) => void handleShortlist(item)}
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
          onShortlist={(item) => void handleShortlist(item)}
          onHold={setHoldTarget}
          onReject={setRejectTarget}
          onSchedule={setScheduleTarget}
        />
      )}

      {/* Candidate Detail Drawer (Desktop slide-over / Mobile draggable sheet) */}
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
        onShortlist={(item) => void handleShortlist(item)}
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

      {/* Reject Dialog */}
      <RejectDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        candidateLabel={rejectTarget?.candidate.fullName ?? 'candidate'}
        loading={updateStatusMutation.isPending}
        onConfirm={handleConfirmReject}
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
    </AppShell>
  );
}
