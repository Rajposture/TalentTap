import { startTransition, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type {
  ApplicationSource,
  PipelineTab,
  SavedView,
  SortDirection,
  SortField,
} from '@/domain/models';
import { DEFAULT_FILTERS, type FilterCriteria } from '@/domain/selectors';

export type WorkspaceView = 'table' | 'board' | 'compare' | 'insights';

const VALID_TABS: readonly PipelineTab[] = [
  'all',
  'new',
  'shortlisted',
  'on_hold',
  'scheduled',
  'rejected',
];

const VALID_SORTS: readonly SortField[] = [
  'appliedAt',
  'fullName',
  'experience',
  'currentCtc',
  'averageTenure',
  'status',
];

const VALID_VIEWS: readonly WorkspaceView[] = ['table', 'board', 'compare', 'insights'];

function parseNumberParam(raw: string | null): number | null {
  if (!raw) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

function parseListParam(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Keeps job opening, pipeline tab, search, filters, sort, active view,
 * and open candidate drawer synchronized in URL query parameters.
 */
export function useApplicantUrlState(defaultJobId = DEFAULT_FILTERS.jobId) {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo<FilterCriteria>(() => {
    const jobId = searchParams.get('job') || defaultJobId;
    const rawStatus = searchParams.get('status') as PipelineTab | null;
    const status = rawStatus && VALID_TABS.includes(rawStatus) ? rawStatus : 'all';
    const search = searchParams.get('q') ?? '';
    const locations = parseListParam(searchParams.get('loc'));
    const sources = parseListParam(searchParams.get('src')) as ApplicationSource[];
    const minExp = parseNumberParam(searchParams.get('minExp'));
    const maxExp = parseNumberParam(searchParams.get('maxExp'));
    const maxNoticeDays = parseNumberParam(searchParams.get('notice'));
    const rawSort = searchParams.get('sort') as SortField | null;
    const sortBy = rawSort && VALID_SORTS.includes(rawSort) ? rawSort : 'appliedAt';
    const sortDir: SortDirection = searchParams.get('dir') === 'asc' ? 'asc' : 'desc';

    return {
      jobId,
      status,
      search,
      locations,
      sources,
      minExp,
      maxExp,
      maxNoticeDays,
      sortBy,
      sortDir,
    };
  }, [searchParams, defaultJobId]);

  const activeView = useMemo<WorkspaceView>(() => {
    const raw = searchParams.get('view') as WorkspaceView | null;
    return raw && VALID_VIEWS.includes(raw) ? raw : 'table';
  }, [searchParams]);

  const openApplicationId = searchParams.get('candidate') || null;

  const updateParams = useCallback(
    (
      mutator: (next: URLSearchParams) => void,
      options?: { replace?: boolean; transition?: boolean }
    ) => {
      const apply = () => {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            mutator(next);
            return next;
          },
          { replace: options?.replace ?? false }
        );
      };

      if (options?.transition) {
        startTransition(apply);
      } else {
        apply();
      }
    },
    [setSearchParams]
  );

  const setJobId = useCallback(
    (jobId: string) => {
      updateParams((next) => {
        next.set('job', jobId);
        next.delete('candidate');
      });
    },
    [updateParams]
  );

  const setStatus = useCallback(
    (status: PipelineTab) => {
      updateParams((next) => {
        if (status === 'all') next.delete('status');
        else next.set('status', status);
      });
    },
    [updateParams]
  );

  const setSearch = useCallback(
    (q: string) => {
      updateParams(
        (next) => {
          if (q.trim() === '') next.delete('q');
          else next.set('q', q);
        },
        { replace: true }
      );
    },
    [updateParams]
  );

  const setLocations = useCallback(
    (locations: string[]) => {
      updateParams((next) => {
        if (locations.length === 0) next.delete('loc');
        else next.set('loc', locations.join(','));
      });
    },
    [updateParams]
  );

  const setSources = useCallback(
    (sources: ApplicationSource[]) => {
      updateParams((next) => {
        if (sources.length === 0) next.delete('src');
        else next.set('src', sources.join(','));
      });
    },
    [updateParams]
  );

  const setExperienceRange = useCallback(
    (minExp: number | null, maxExp: number | null) => {
      updateParams((next) => {
        if (minExp === null) next.delete('minExp');
        else next.set('minExp', String(minExp));
        if (maxExp === null) next.delete('maxExp');
        else next.set('maxExp', String(maxExp));
      });
    },
    [updateParams]
  );

  const setMaxNoticeDays = useCallback(
    (days: number | null) => {
      updateParams((next) => {
        if (days === null) next.delete('notice');
        else next.set('notice', String(days));
      });
    },
    [updateParams]
  );

  const setSort = useCallback(
    (sortBy: SortField, sortDir: SortDirection) => {
      updateParams((next) => {
        if (sortBy === 'appliedAt' && sortDir === 'desc') {
          next.delete('sort');
          next.delete('dir');
        } else {
          next.set('sort', sortBy);
          next.set('dir', sortDir);
        }
      });
    },
    [updateParams]
  );

  const setActiveView = useCallback(
    (view: WorkspaceView) => {
      updateParams(
        (next) => {
          if (view === 'table') next.delete('view');
          else next.set('view', view);
        },
        { transition: true }
      );
    },
    [updateParams]
  );

  const setOpenApplicationId = useCallback(
    (applicationId: string | null) => {
      updateParams(
        (next) => {
          if (!applicationId) next.delete('candidate');
          else next.set('candidate', applicationId);
        },
        { transition: true }
      );
    },
    [updateParams]
  );

  const clearAllFilters = useCallback(() => {
    updateParams((next) => {
      next.delete('q');
      next.delete('loc');
      next.delete('src');
      next.delete('minExp');
      next.delete('maxExp');
      next.delete('notice');
      next.delete('status');
    });
  }, [updateParams]);

  const applySavedView = useCallback(
    (view: SavedView) => {
      updateParams((next) => {
        next.set('job', view.jobId);
        if (view.status === 'all') next.delete('status');
        else next.set('status', view.status);
        if (!view.search) next.delete('q');
        else next.set('q', view.search);
        if (view.locations.length === 0) next.delete('loc');
        else next.set('loc', view.locations.join(','));
        if (view.sources.length === 0) next.delete('src');
        else next.set('src', view.sources.join(','));
        if (view.minExp === null) next.delete('minExp');
        else next.set('minExp', String(view.minExp));
        if (view.maxExp === null) next.delete('maxExp');
        else next.set('maxExp', String(view.maxExp));
        if (view.maxNoticeDays === null) next.delete('notice');
        else next.set('notice', String(view.maxNoticeDays));
        next.set('sort', view.sortBy);
        next.set('dir', view.sortDir);
      });
    },
    [updateParams]
  );

  const activeFilterCount =
    filters.locations.length +
    filters.sources.length +
    (filters.minExp !== null || filters.maxExp !== null ? 1 : 0) +
    (filters.maxNoticeDays !== null ? 1 : 0);

  return {
    filters,
    activeView,
    openApplicationId,
    activeFilterCount,
    setJobId,
    setStatus,
    setSearch,
    setLocations,
    setSources,
    setExperienceRange,
    setMaxNoticeDays,
    setSort,
    setActiveView,
    setOpenApplicationId,
    clearAllFilters,
    applySavedView,
  };
}
