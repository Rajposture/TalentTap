import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { AlertTriangle, GripVertical, MoveRight, UserCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CareerTimeline } from '@/components/career/CareerTimeline';
import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/Primitives';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  APPLICATION_STATUS_ORDER,
  type ApplicationStatus,
  type EnrichedApplication,
  STATUS_META,
} from '@/domain/models';
import { formatCtcLpa, formatExperience, formatNoticePeriod } from '@/domain/selectors';
import { cn, getInitials } from '@/lib/utils';
import { useUiStore } from '@/state/uiStore';

export interface PipelineBoardProps {
  items: EnrichedApplication[];
  onOpenCandidate: (applicationId: string) => void;
  onMoveStage: (item: EnrichedApplication, targetStage: ApplicationStatus) => void;
}

function BoardCardContent({
  item,
  hideSensitiveDetails,
  isOverlay = false,
  onOpenCandidate,
  onMoveStage,
}: {
  item: EnrichedApplication;
  hideSensitiveDetails: boolean;
  isOverlay?: boolean;
  onOpenCandidate?: (applicationId: string) => void;
  onMoveStage?: (item: EnrichedApplication, targetStage: ApplicationStatus) => void;
}) {
  return (
    <SpotlightCard
      className={cn(
        'flex flex-col gap-2 rounded-[18px] p-3.5 text-left',
        isOverlay && 'rotate-[0.8deg] shadow-2xl ring-2 ring-primary/35'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenCandidate?.(item.application.id)}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface-subtle text-[11px] font-semibold text-ink"
          >
            {getInitials(item.candidate.fullName)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="truncate text-[13px] font-semibold text-ink">
                {item.candidate.fullName}
              </span>
              {item.duplicateCount > 0 ? (
                <AlertTriangle
                  className="h-3 w-3 shrink-0 text-status-hold-fg"
                  aria-label="Duplicate applicant"
                />
              ) : null}
            </div>
            <div className="truncate text-[11px] text-ink-secondary">
              {item.candidate.currentCompany}
            </div>
          </div>
        </button>

        {/* Keyboard & touch stage mover alternative to drag-and-drop */}
        {!isOverlay && onMoveStage ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="iconSm"
                aria-label={`Move ${item.candidate.fullName} to another stage`}
                title="Move stage"
              >
                <MoveRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuLabel>Move to stage</DropdownMenuLabel>
              {APPLICATION_STATUS_ORDER.filter((s) => s !== item.application.status).map(
                (stage) => (
                  <DropdownMenuItem
                    key={stage}
                    destructive={stage === 'rejected'}
                    onSelect={() => onMoveStage(item, stage)}
                  >
                    {STATUS_META[stage].label}
                  </DropdownMenuItem>
                )
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-ink-secondary tabular-nums">
        <span className="font-medium text-ink">
          {formatExperience(item.candidate.totalExperienceYears)}
        </span>
        <span>
          {hideSensitiveDetails ? 'CTC hidden' : formatCtcLpa(item.candidate.currentCtcLpa)}
        </span>
        <span>{formatNoticePeriod(item.candidate.noticePeriodDays)}</span>
      </div>

      {item.application.source === 'TimeTappers Referral' && item.application.referrerName ? (
        <div className="inline-flex w-fit items-center gap-1 rounded-[5px] bg-primary-soft px-1.5 py-0.5 text-[10px] font-medium text-primary">
          <UserCheck className="h-2.5 w-2.5" aria-hidden="true" />
          <span className="truncate">Ref: {item.application.referrerName}</span>
        </div>
      ) : null}

      <CareerTimeline workHistory={item.candidate.workHistory} variant="compact" />
    </SpotlightCard>
  );
}

function DraggableBoardCard({
  item,
  hideSensitiveDetails,
  onOpenCandidate,
  onMoveStage,
}: {
  item: EnrichedApplication;
  hideSensitiveDetails: boolean;
  onOpenCandidate: (applicationId: string) => void;
  onMoveStage: (item: EnrichedApplication, targetStage: ApplicationStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.application.id,
  });

  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn('group relative', isDragging && 'opacity-35')}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Drag ${item.candidate.fullName} to another stage`}
        className="absolute top-3 left-1 z-10 flex h-5 w-4 cursor-grab items-center justify-center rounded text-ink-muted opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 active:cursor-grabbing"
      >
        <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <BoardCardContent
        item={item}
        hideSensitiveDetails={hideSensitiveDetails}
        onOpenCandidate={onOpenCandidate}
        onMoveStage={onMoveStage}
      />
    </div>
  );
}

function StageColumn({
  status,
  items,
  hideSensitiveDetails,
  onOpenCandidate,
  onMoveStage,
}: {
  status: ApplicationStatus;
  items: EnrichedApplication[];
  hideSensitiveDetails: boolean;
  onOpenCandidate: (applicationId: string) => void;
  onMoveStage: (item: EnrichedApplication, targetStage: ApplicationStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <section
      ref={setNodeRef}
      aria-label={`${STATUS_META[status].label} stage (${items.length})`}
      className={cn(
        'crystal-well flex min-h-[420px] w-[284px] shrink-0 flex-col rounded-[22px] p-3 transition-all lg:w-auto lg:min-w-[234px] lg:flex-1',
        isOver && 'border-primary bg-primary-soft/60 ring-2 ring-primary/30'
      )}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
        <StatusBadge status={status} />
        <span className="rounded-full border border-white/85 bg-white/75 px-2 py-0.5 text-xs font-semibold text-ink-secondary tabular-nums shadow-2xs">
          {items.length}
        </span>
      </div>

      <div className="thin-scrollbar flex flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
        {items.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-[10px] border border-dashed border-border-strong p-4 text-center text-xs text-ink-muted">
            Drop candidates here
          </div>
        ) : (
          items.map((item) => (
            <DraggableBoardCard
              key={item.application.id}
              item={item}
              hideSensitiveDetails={hideSensitiveDetails}
              onOpenCandidate={onOpenCandidate}
              onMoveStage={onMoveStage}
            />
          ))
        )}
      </div>
    </section>
  );
}

/**
 * Lazy-loaded Pipeline Board supporting pointer drag-and-drop AND full keyboard
 * stage movement. Dropping on Rejected, On hold, or Scheduled triggers the same
 * validation dialogs as the table and drawer.
 */
export function PipelineBoard({ items, onOpenCandidate, onMoveStage }: PipelineBoardProps) {
  const hideSensitiveDetails = useUiStore((s) => s.hideSensitiveDetails);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const grouped = useMemo(() => {
    const map: Record<ApplicationStatus, EnrichedApplication[]> = {
      new: [],
      shortlisted: [],
      on_hold: [],
      scheduled: [],
      rejected: [],
    };
    for (const item of items) {
      map[item.application.status].push(item);
    }
    return map;
  }, [items]);

  const activeItem = activeId ? (items.find((i) => i.application.id === activeId) ?? null) : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const overId = event.over?.id;
    if (!overId) return;

    const targetStage = String(overId) as ApplicationStatus;
    if (!APPLICATION_STATUS_ORDER.includes(targetStage)) return;

    const dragged = items.find((i) => i.application.id === String(event.active.id));
    if (!dragged || dragged.application.status === targetStage) return;

    onMoveStage(dragged, targetStage);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-ink-secondary">
        Drag a candidate card into any column, or use the Move menu on each card for keyboard and
        touch access. Dropping on Scheduled or Rejected opens the required form before updating
        status.
      </p>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="thin-scrollbar flex gap-3 overflow-x-auto pb-2">
          {APPLICATION_STATUS_ORDER.map((status) => (
            <StageColumn
              key={status}
              status={status}
              items={grouped[status]}
              hideSensitiveDetails={hideSensitiveDetails}
              onOpenCandidate={onOpenCandidate}
              onMoveStage={onMoveStage}
            />
          ))}
        </div>

        <DragOverlay>
          {activeItem ? (
            <div className="w-[260px]">
              <BoardCardContent
                item={activeItem}
                hideSensitiveDetails={hideSensitiveDetails}
                isOverlay
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

export default PipelineBoard;
