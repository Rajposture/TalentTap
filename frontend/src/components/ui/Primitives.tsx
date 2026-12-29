import { Check } from 'lucide-react';
import {
  Checkbox as RadixCheckbox,
  ContextMenu as RadixContextMenu,
  DropdownMenu as RadixDropdownMenu,
  Popover as RadixPopover,
  Switch as RadixSwitch,
} from 'radix-ui';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/* ==================== Tactile Switch ==================== */
export interface TactileSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  id?: string;
  'aria-label'?: string;
  disabled?: boolean;
}

export function TactileSwitch({
  checked,
  onCheckedChange,
  id,
  'aria-label': ariaLabel,
  disabled,
}: TactileSwitchProps) {
  return (
    <RadixSwitch.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-45',
        checked ? 'border-primary bg-primary shadow-inner' : 'tactile-track border-border-strong'
      )}
    >
      <RadixSwitch.Thumb
        className={cn(
          'pointer-events-none block h-3.5 w-3.5 rounded-full border border-white/80 bg-white/95 shadow-sm transition-transform duration-150',
          checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
        )}
      />
    </RadixSwitch.Root>
  );
}

/* ==================== Tactile Checkbox ==================== */
export interface TactileCheckboxProps {
  id?: string;
  checked: boolean | 'indeterminate';
  onCheckedChange?: (checked: boolean | 'indeterminate') => void;
  onClick?: ComponentPropsWithoutRef<'button'>['onClick'];
  'aria-label': string;
  className?: string;
}

export function TactileCheckbox({
  id,
  checked,
  onCheckedChange,
  onClick,
  'aria-label': ariaLabel,
  className,
}: TactileCheckboxProps) {
  return (
    <RadixCheckbox.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      onClick={onClick}
      aria-label={ariaLabel}
      className={cn(
        'flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-[6px] border transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        checked === true || checked === 'indeterminate'
          ? 'border-primary bg-primary text-white shadow-xs'
          : 'border-white/85 bg-white/45 ring-1 ring-primary/15 backdrop-blur-sm hover:border-primary/70 hover:bg-white/70',
        className
      )}
    >
      <RadixCheckbox.Indicator>
        {checked === 'indeterminate' ? (
          <span className="block h-0.5 w-2 rounded-full bg-white" />
        ) : (
          <Check className="h-3 w-3 stroke-[2.75]" aria-hidden="true" />
        )}
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  );
}

/* ==================== Liquid Glass Popover ==================== */
export const Popover = RadixPopover.Root;
export const PopoverTrigger = RadixPopover.Trigger;

export function PopoverContent({
  className,
  align = 'end',
  sideOffset = 6,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof RadixPopover.Content>) {
  return (
    <RadixPopover.Portal>
      <RadixPopover.Content
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'glass-surface glass-surface-strong glass-rim z-50 w-72 rounded-[18px] p-3.5 text-ink focus:outline-none',
          className
        )}
        {...props}
      >
        {children}
      </RadixPopover.Content>
    </RadixPopover.Portal>
  );
}

/* ==================== Liquid Glass Dropdown Menu ==================== */
export const DropdownMenu = RadixDropdownMenu.Root;
export const DropdownMenuTrigger = RadixDropdownMenu.Trigger;

export function DropdownMenuContent({
  className,
  align = 'end',
  sideOffset = 6,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof RadixDropdownMenu.Content>) {
  return (
    <RadixDropdownMenu.Portal>
      <RadixDropdownMenu.Content
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'glass-surface glass-surface-strong glass-rim z-50 min-w-48 rounded-[16px] p-1.5 text-ink focus:outline-none',
          className
        )}
        {...props}
      >
        {children}
      </RadixDropdownMenu.Content>
    </RadixDropdownMenu.Portal>
  );
}

export function DropdownMenuItem({
  className,
  inset,
  destructive = false,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof RadixDropdownMenu.Item> & {
  inset?: boolean;
  destructive?: boolean;
}) {
  return (
    <RadixDropdownMenu.Item
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium outline-none select-none transition-colors duration-75',
        destructive
          ? 'text-status-rejected-fg focus:bg-status-rejected-bg'
          : 'text-ink focus:bg-primary-soft focus:text-primary',
        inset && 'pl-8',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
        className
      )}
      {...props}
    >
      {children}
    </RadixDropdownMenu.Item>
  );
}

export function DropdownMenuSeparator({ className }: { className?: string }) {
  return <RadixDropdownMenu.Separator className={cn('my-1 h-px bg-border/80', className)} />;
}

export function DropdownMenuLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <RadixDropdownMenu.Label
      className={cn(
        'px-2.5 py-1 text-[11px] font-semibold tracking-wide text-ink-secondary uppercase',
        className
      )}
    >
      {children}
    </RadixDropdownMenu.Label>
  );
}

/* ==================== Liquid Glass Context Menu ==================== */
export const ContextMenu = RadixContextMenu.Root;
export const ContextMenuTrigger = RadixContextMenu.Trigger;

export function ContextMenuContent({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof RadixContextMenu.Content>) {
  return (
    <RadixContextMenu.Portal>
      <RadixContextMenu.Content
        className={cn(
          'glass-surface glass-surface-strong glass-rim z-50 min-w-48 rounded-[16px] p-1.5 text-ink focus:outline-none',
          className
        )}
        {...props}
      >
        {children}
      </RadixContextMenu.Content>
    </RadixContextMenu.Portal>
  );
}

export function ContextMenuItem({
  className,
  destructive = false,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof RadixContextMenu.Item> & { destructive?: boolean }) {
  return (
    <RadixContextMenu.Item
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium outline-none select-none transition-colors duration-75',
        destructive
          ? 'text-status-rejected-fg focus:bg-status-rejected-bg'
          : 'text-ink focus:bg-primary-soft focus:text-primary',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
        className
      )}
      {...props}
    >
      {children}
    </RadixContextMenu.Item>
  );
}

export function ContextMenuSeparator({ className }: { className?: string }) {
  return <RadixContextMenu.Separator className={cn('my-1 h-px bg-border/80', className)} />;
}
