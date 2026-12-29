import { X } from 'lucide-react';
import { Dialog as RadixDialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './Button';

export interface ModalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Optional header badge/meta right next to title */
  headerMeta?: ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalDialogProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function ModalDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  headerMeta,
}: ModalDialogProps) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 bg-ink/28 backdrop-blur-[6px] data-[state=open]:animate-in data-[state=closed]:animate-out" />
        <RadixDialog.Content
          className={cn(
            'fixed top-1/2 left-1/2 z-50 w-[calc(100vw-24px)] -translate-x-1/2 -translate-y-1/2 focus:outline-none',
            SIZE_CLASSES[size]
          )}
        >
          <div className="glass-surface glass-surface-strong glass-rim flex max-h-[90dvh] flex-col overflow-hidden rounded-[24px]">
            {/* Water-clear translucent modal header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/55 bg-white/18 px-6 py-4 backdrop-blur-md">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <RadixDialog.Title className="text-base font-semibold tracking-tight text-ink">
                    {title}
                  </RadixDialog.Title>
                  {headerMeta}
                </div>
                {description ? (
                  <RadixDialog.Description className="mt-1 text-[13px] text-ink-secondary">
                    {description}
                  </RadixDialog.Description>
                ) : null}
              </div>
              <RadixDialog.Close asChild>
                <Button variant="ghost" size="icon" aria-label="Close dialog">
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </RadixDialog.Close>
            </div>

            <div className="thin-scrollbar flex-1 overflow-y-auto px-6 py-4">{children}</div>

            {footer ? (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/55 bg-white/18 px-6 py-3.5 backdrop-blur-md">
                {footer}
              </div>
            ) : null}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
