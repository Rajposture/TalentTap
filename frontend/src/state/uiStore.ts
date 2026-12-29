import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { TableDensity } from '@/domain/models';

export type OptionalColumnKey =
  | 'experience'
  | 'currentCompany'
  | 'designation'
  | 'location'
  | 'ctc'
  | 'tenure'
  | 'reasonForChange'
  | 'status';

export const DEFAULT_VISIBLE_COLUMNS: Record<OptionalColumnKey, boolean> = {
  experience: true,
  currentCompany: true,
  designation: true,
  location: true,
  ctc: true,
  tenure: true,
  reasonForChange: true,
  status: true,
};

interface UiPreferencesState {
  reducedTransparency: boolean;
  highContrast: boolean;
  hideSensitiveDetails: boolean;
  density: TableDensity;
  sidebarCollapsed: boolean;
  visibleColumns: Record<OptionalColumnKey, boolean>;
  compareIds: string[];

  // Non-persisted session UI state
  selectedIds: string[];
  lastSelectedId: string | null;
  focusedRowIndex: number;
  commandPaletteOpen: boolean;
  shortcutsHelpOpen: boolean;
  csvImportOpen: boolean;

  setReducedTransparency: (value: boolean) => void;
  setHighContrast: (value: boolean) => void;
  setHideSensitiveDetails: (value: boolean) => void;
  setDensity: (density: TableDensity) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleColumn: (column: OptionalColumnKey) => void;
  resetColumns: () => void;

  setSelectedIds: (ids: string[], lastId?: string | null) => void;
  toggleRowSelection: (id: string, shiftKey: boolean, orderedIds: readonly string[]) => void;
  clearSelection: () => void;
  setFocusedRowIndex: (index: number) => void;

  toggleCompareId: (applicationId: string) => void;
  removeCompareId: (applicationId: string) => void;
  clearCompareIds: () => void;

  setCommandPaletteOpen: (open: boolean) => void;
  setShortcutsHelpOpen: (open: boolean) => void;
  setCsvImportOpen: (open: boolean) => void;
}

export const useUiStore = create<UiPreferencesState>()(
  persist(
    (set, get) => ({
      reducedTransparency: false,
      highContrast: false,
      hideSensitiveDetails: false,
      density: 'compact',
      sidebarCollapsed: false,
      visibleColumns: { ...DEFAULT_VISIBLE_COLUMNS },
      compareIds: [],

      selectedIds: [],
      lastSelectedId: null,
      focusedRowIndex: 0,
      commandPaletteOpen: false,
      shortcutsHelpOpen: false,
      csvImportOpen: false,

      setReducedTransparency: (reducedTransparency) => set({ reducedTransparency }),
      setHighContrast: (highContrast) => set({ highContrast }),
      setHideSensitiveDetails: (hideSensitiveDetails) => set({ hideSensitiveDetails }),
      setDensity: (density) => set({ density }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),

      toggleColumn: (column) =>
        set((state) => ({
          visibleColumns: {
            ...state.visibleColumns,
            [column]: !state.visibleColumns[column],
          },
        })),

      resetColumns: () => set({ visibleColumns: { ...DEFAULT_VISIBLE_COLUMNS } }),

      setSelectedIds: (selectedIds, lastId = null) =>
        set({ selectedIds, lastSelectedId: lastId }),

      toggleRowSelection: (id, shiftKey, orderedIds) => {
        const { selectedIds, lastSelectedId } = get();
        const selectedSet = new Set(selectedIds);

        if (shiftKey && lastSelectedId) {
          const startIdx = orderedIds.indexOf(lastSelectedId);
          const endIdx = orderedIds.indexOf(id);
          if (startIdx !== -1 && endIdx !== -1) {
            const [from, to] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
            for (let i = from; i <= to; i += 1) {
              const rowId = orderedIds[i];
              if (rowId) selectedSet.add(rowId);
            }
            set({ selectedIds: Array.from(selectedSet), lastSelectedId: id });
            return;
          }
        }

        if (selectedSet.has(id)) {
          selectedSet.delete(id);
        } else {
          selectedSet.add(id);
        }
        set({ selectedIds: Array.from(selectedSet), lastSelectedId: id });
      },

      clearSelection: () => set({ selectedIds: [], lastSelectedId: null }),
      setFocusedRowIndex: (focusedRowIndex) => set({ focusedRowIndex }),

      toggleCompareId: (applicationId) =>
        set((state) => {
          if (state.compareIds.includes(applicationId)) {
            return { compareIds: state.compareIds.filter((id) => id !== applicationId) };
          }
          if (state.compareIds.length >= 3) {
            return { compareIds: [...state.compareIds.slice(1), applicationId] };
          }
          return { compareIds: [...state.compareIds, applicationId] };
        }),

      removeCompareId: (applicationId) =>
        set((state) => ({
          compareIds: state.compareIds.filter((id) => id !== applicationId),
        })),

      clearCompareIds: () => set({ compareIds: [] }),

      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      setShortcutsHelpOpen: (shortcutsHelpOpen) => set({ shortcutsHelpOpen }),
      setCsvImportOpen: (csvImportOpen) => set({ csvImportOpen }),
    }),
    {
      name: 'talenttap.ui.v1',
      partialize: (state) => ({
        reducedTransparency: state.reducedTransparency,
        highContrast: state.highContrast,
        hideSensitiveDetails: state.hideSensitiveDetails,
        density: state.density,
        sidebarCollapsed: state.sidebarCollapsed,
        visibleColumns: state.visibleColumns,
        compareIds: state.compareIds,
      }),
    }
  )
);
