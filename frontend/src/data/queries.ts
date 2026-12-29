import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Application, SavedView } from '@/domain/models';
import { recruiterRepository as repository } from './index';
import type {
  BulkStatusPayload,
  ImportCandidateEntry,
  ScheduleInterviewPayload,
  StatusTransitionPayload,
} from './repository';

export const WORKSPACE_QUERY_KEY = ['talenttap', 'workspace'] as const;

export function useWorkspaceDataset() {
  return useQuery({
    queryKey: WORKSPACE_QUERY_KEY,
    queryFn: () => repository.getDataset(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useUpdateStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: StatusTransitionPayload) => repository.updateApplicationStatus(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: WORKSPACE_QUERY_KEY });
    },
  });
}

export function useBulkUpdateStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: BulkStatusPayload) => repository.bulkUpdateApplicationStatus(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: WORKSPACE_QUERY_KEY });
    },
  });
}

export function useRestoreApplicationsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ snapshots, summary }: { snapshots: Application[]; summary: string }) =>
      repository.restoreApplications(snapshots, summary),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: WORKSPACE_QUERY_KEY });
    },
  });
}

export function useScheduleInterviewMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ScheduleInterviewPayload) => repository.scheduleInterview(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: WORKSPACE_QUERY_KEY });
    },
  });
}

export function useSaveNoteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ applicationId, content }: { applicationId: string; content: string }) =>
      repository.saveNote(applicationId, content),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: WORKSPACE_QUERY_KEY });
    },
  });
}

export function useImportCandidatesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ jobId, entries }: { jobId: string; entries: ImportCandidateEntry[] }) =>
      repository.importCandidates(jobId, entries),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: WORKSPACE_QUERY_KEY });
    },
  });
}

export function useSaveViewMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (view: Omit<SavedView, 'id'>) => repository.saveView(view),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: WORKSPACE_QUERY_KEY });
    },
  });
}

export function useDeleteViewMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (viewId: string) => repository.deleteView(viewId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: WORKSPACE_QUERY_KEY });
    },
  });
}

export function useResetSampleDataMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => repository.resetSampleData(),
    onSuccess: (fresh) => {
      queryClient.setQueryData(WORKSPACE_QUERY_KEY, fresh);
    },
  });
}
