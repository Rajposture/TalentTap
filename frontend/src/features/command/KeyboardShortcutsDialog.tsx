import { ModalDialog } from '@/components/ui/Dialog';
import { useUiStore } from '@/state/uiStore';

const SHORTCUTS: readonly { keys: string[]; description: string }[] = [
  { keys: ['⌘', 'K'], description: 'Open command palette (Ctrl+K on Windows)' },
  { keys: ['/'], description: 'Focus candidate search' },
  { keys: ['J'], description: 'Move to next candidate row' },
  { keys: ['K'], description: 'Move to previous candidate row' },
  { keys: ['Enter'], description: 'Open focused candidate details' },
  { keys: ['S'], description: 'Shortlist focused or open candidate' },
  { keys: ['H'], description: 'Put focused or open candidate on hold' },
  { keys: ['I'], description: 'Schedule interview for focused or open candidate' },
  { keys: ['R'], description: 'Reject focused or open candidate' },
  { keys: ['Shift', 'Click'], description: 'Select a range of candidates for bulk actions' },
  { keys: ['Esc'], description: 'Close active drawer, dialog, or menu' },
  { keys: ['?'], description: 'Show keyboard shortcuts' },
];

export function KeyboardShortcutsDialog() {
  const open = useUiStore((s) => s.shortcutsHelpOpen);
  const setOpen = useUiStore((s) => s.setShortcutsHelpOpen);

  return (
    <ModalDialog
      open={open}
      onOpenChange={setOpen}
      title="Keyboard shortcuts"
      description="Single-key shortcuts pause automatically while typing in inputs or notes."
      size="sm"
    >
      <ul className="divide-y divide-border/75">
        {SHORTCUTS.map((item) => (
          <li
            key={item.description}
            className="flex items-center justify-between gap-4 py-2 text-xs"
          >
            <span className="text-ink">{item.description}</span>
            <span className="flex shrink-0 items-center gap-1">
              {item.keys.map((key) => (
                <kbd
                  key={key}
                  className="rounded-[6px] border border-border-strong bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink shadow-2xs"
                >
                  {key}
                </kbd>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </ModalDialog>
  );
}
