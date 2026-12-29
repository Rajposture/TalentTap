import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSeedDataset } from '@/data/seed';
import { DEFAULT_FILTERS, enrichApplications, filterAndSortApplications } from '@/domain/selectors';
import { useUiStore } from '@/state/uiStore';
import { ApplicantsTable } from './ApplicantsTable';

describe('ApplicantsTable row selection', () => {
  beforeEach(() => {
    act(() => {
      useUiStore.getState().clearSelection();
    });
  });

  it('selects multiple rows and supports Shift-click range selection', async () => {
    const user = userEvent.setup();
    const dataset = createSeedDataset();
    const items = filterAndSortApplications(enrichApplications(dataset), DEFAULT_FILTERS).slice(
      0,
      5
    );

    render(
      <ApplicantsTable
        items={items}
        openApplicationId={null}
        sortBy="appliedAt"
        sortDir="desc"
        onSortChange={vi.fn()}
        onOpenCandidate={vi.fn()}
        onShortlist={vi.fn()}
        onHold={vi.fn()}
        onReject={vi.fn()}
        onSchedule={vi.fn()}
      />
    );

    const orderedIds = items.map((i) => i.application.id);
    const first = orderedIds[0] ?? '';
    const second = orderedIds[1] ?? '';

    act(() => {
      useUiStore.getState().toggleRowSelection(first, false, orderedIds);
      useUiStore.getState().toggleRowSelection(second, false, orderedIds);
    });
    expect(useUiStore.getState().selectedIds).toEqual([first, second]);

    // Shift-click range selection from first to fourth
    act(() => {
      useUiStore.getState().clearSelection();
      useUiStore.getState().toggleRowSelection(first, false, orderedIds);
      useUiStore.getState().toggleRowSelection(orderedIds[3] ?? '', true, orderedIds);
    });
    expect(useUiStore.getState().selectedIds).toHaveLength(4);

    // Header select-all checkbox in DOM
    act(() => {
      useUiStore.getState().clearSelection();
    });
    const selectAll = screen.getByLabelText('Select all visible candidates');
    await user.click(selectAll);
    expect(useUiStore.getState().selectedIds).toHaveLength(5);
  });
});
