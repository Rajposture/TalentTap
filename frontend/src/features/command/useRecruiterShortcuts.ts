import { type RefObject, useEffect } from 'react';
import type { EnrichedApplication } from '@/domain/models';
import { isTypingTarget } from '@/lib/utils';
import { useUiStore } from '@/state/uiStore';

export interface UseRecruiterShortcutsOptions {
  items: EnrichedApplication[];
  openItem: EnrichedApplication | null;
  hasActiveModal: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onOpenCandidate: (applicationId: string) => void;
  onShortlist: (item: EnrichedApplication) => void;
  onHold: (item: EnrichedApplication) => void;
  onReject: (item: EnrichedApplication) => void;
  onSchedule: (item: EnrichedApplication) => void;
}

/**
 * Registers recruiter keyboard shortcuts (J/K, Enter, S, H, R, I, /, ?, Cmd/Ctrl+K).
 * Strictly disabled while typing inside inputs, textareas, selects, or modal forms.
 */
export function useRecruiterShortcuts({
  items,
  openItem,
  hasActiveModal,
  searchInputRef,
  onOpenCandidate,
  onShortlist,
  onHold,
  onReject,
  onSchedule,
}: UseRecruiterShortcutsOptions) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { focusedRowIndex, setFocusedRowIndex, setCommandPaletteOpen, setShortcutsHelpOpen } =
        useUiStore.getState();

      // Cmd/Ctrl + K always opens Command Palette
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      if (hasActiveModal) return;

      const key = event.key;
      const lower = key.toLowerCase();

      if (key === '/') {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (key === '?') {
        event.preventDefault();
        setShortcutsHelpOpen(true);
        return;
      }

      const activeCandidate = openItem ?? items[focusedRowIndex] ?? null;

      if (lower === 'j') {
        event.preventDefault();
        const nextIdx = Math.min(items.length - 1, focusedRowIndex + 1);
        if (nextIdx >= 0) {
          setFocusedRowIndex(nextIdx);
          const nextItem = items[nextIdx];
          if (openItem && nextItem) {
            onOpenCandidate(nextItem.application.id);
          } else if (nextItem) {
            const row = document.querySelector<HTMLElement>(
              `tr[data-application-id="${CSS.escape(nextItem.application.id)}"]`
            );
            row?.focus();
          }
        }
        return;
      }

      if (lower === 'k') {
        event.preventDefault();
        const prevIdx = Math.max(0, focusedRowIndex - 1);
        setFocusedRowIndex(prevIdx);
        const prevItem = items[prevIdx];
        if (openItem && prevItem) {
          onOpenCandidate(prevItem.application.id);
        } else if (prevItem) {
          const row = document.querySelector<HTMLElement>(
            `tr[data-application-id="${CSS.escape(prevItem.application.id)}"]`
          );
          row?.focus();
        }
        return;
      }

      if (key === 'Enter' && !openItem && activeCandidate) {
        event.preventDefault();
        onOpenCandidate(activeCandidate.application.id);
        return;
      }

      if (!activeCandidate) return;

      if (lower === 's') {
        event.preventDefault();
        onShortlist(activeCandidate);
      } else if (lower === 'h') {
        event.preventDefault();
        onHold(activeCandidate);
      } else if (lower === 'r') {
        event.preventDefault();
        onReject(activeCandidate);
      } else if (lower === 'i') {
        event.preventDefault();
        onSchedule(activeCandidate);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    items,
    openItem,
    hasActiveModal,
    searchInputRef,
    onOpenCandidate,
    onShortlist,
    onHold,
    onReject,
    onSchedule,
  ]);
}
