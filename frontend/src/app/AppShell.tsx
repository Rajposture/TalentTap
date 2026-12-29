import {
  BarChart3,
  Briefcase,
  Command,
  Contrast,
  Eye,
  EyeOff,
  GitCompareArrows,
  HelpCircle,
  Home,
  Kanban,
  Layers,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Table2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { GlassSurface } from '@/components/ui/GlassSurface';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  TactileSwitch,
} from '@/components/ui/Primitives';
import { isRemoteApiMode } from '@/data';
import type { Job } from '@/domain/models';
import type { WorkspaceView } from '@/features/applicants/useApplicantUrlState';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/state/authStore';
import { useUiStore } from '@/state/uiStore';

export interface AppShellProps {
  jobs: Job[];
  jobCounts: Record<string, number>;
  activeJobId: string;
  activeView: WorkspaceView;
  compareCount: number;
  resetting: boolean;
  enableExtras?: boolean;
  onSelectJob: (jobId: string) => void;
  onSelectView: (view: WorkspaceView) => void;
  onResetSampleData: () => void;
  children: ReactNode;
}

const NAV_ITEMS: readonly {
  id: WorkspaceView;
  label: string;
  icon: typeof Table2;
}[] = [
  { id: 'table', label: 'Applicants', icon: Table2 },
  { id: 'board', label: 'Board', icon: Kanban },
  { id: 'compare', label: 'Compare', icon: GitCompareArrows },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
];

export function AppShell({
  jobs,
  jobCounts,
  activeJobId,
  activeView,
  compareCount,
  resetting,
  enableExtras = false,
  onSelectJob,
  onSelectView,
  onResetSampleData,
  children,
}: AppShellProps) {
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const setSidebarCollapsed = useUiStore((s) => s.setSidebarCollapsed);
  const hideSensitiveDetails = useUiStore((s) => s.hideSensitiveDetails);
  const setHideSensitiveDetails = useUiStore((s) => s.setHideSensitiveDetails);
  const reducedTransparency = useUiStore((s) => s.reducedTransparency);
  const setReducedTransparency = useUiStore((s) => s.setReducedTransparency);
  const highContrast = useUiStore((s) => s.highContrast);
  const setHighContrast = useUiStore((s) => s.setHighContrast);
  const setCommandPaletteOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const setShortcutsHelpOpen = useUiStore((s) => s.setShortcutsHelpOpen);
  const admin = useAuthStore((s) => s.admin);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout();
    toast.success('Signed out of TalentTap.');
    navigate('/', { replace: true });
  };

  const visibleNavItems = enableExtras
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) => item.id === 'table');

  const activeJob = jobs.find((j) => j.id === activeJobId) ?? null;
  const totalCount = Object.values(jobCounts).reduce((a, b) => a + b, 0);

  return (
    <div
      data-reduced-transparency={reducedTransparency ? 'true' : undefined}
      data-high-contrast={highContrast ? 'true' : undefined}
      className="min-h-dvh bg-transparent text-ink"
    >
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[8px] focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to applicants
      </a>

      <div className="flex min-h-dvh">
        {/* Desktop Liquid-Glass Sidebar */}
        <aside
          aria-label="Workspace navigation"
          className={cn(
            'sticky top-0 hidden h-dvh shrink-0 p-3 transition-[width] duration-200 lg:flex',
            sidebarCollapsed ? 'w-[80px]' : 'w-[240px]'
          )}
        >
          <GlassSurface
            refraction
            className="flex h-full w-full flex-col justify-between overflow-hidden rounded-[24px] p-3.5"
          >
            <div className="flex min-h-0 flex-1 flex-col gap-5">
              {/* Brand header with custom TalentTap emblem — stacks vertically when collapsed so logo and expand button never overlap */}
              <div
                className={cn(
                  'flex gap-2 px-0.5',
                  sidebarCollapsed
                    ? 'flex-col items-center'
                    : 'flex-row items-center justify-between'
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[11px] border border-white/90 bg-white p-0.5 shadow-sm ring-1 ring-primary/10">
                    <img
                      src={`${import.meta.env.BASE_URL}logo.png`}
                      alt="TalentTap logo"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  {!sidebarCollapsed ? (
                    <div className="min-w-0">
                      <div className="truncate text-[15px] font-semibold tracking-[-0.022em] text-ink">
                        TalentTap
                      </div>
                      <div className="truncate text-[11px] font-medium text-ink-secondary">
                        TimeTappers Recruiting
                      </div>
                    </div>
                  ) : null}
                </div>
                <Button
                  variant={sidebarCollapsed ? 'tactile' : 'ghost'}
                  size="iconSm"
                  onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                  aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="h-4 w-4 text-primary" aria-hidden="true" />
                  ) : (
                    <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                  )}
                </Button>
              </div>

              {/* Primary views */}
              <nav aria-label="Workspace views" className="flex flex-col gap-1">
                {!sidebarCollapsed ? (
                  <div className="px-2 pb-1 text-[11px] font-semibold tracking-wide text-ink-secondary uppercase">
                    Workspace
                  </div>
                ) : null}
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectView(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={cn(
                        'flex cursor-pointer items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-[13px] font-medium transition-all duration-120',
                        sidebarCollapsed && 'justify-center px-0',
                        isActive
                          ? 'tactile-control text-ink'
                          : 'text-ink-secondary hover:bg-white/55 hover:text-ink'
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isActive ? 'text-primary' : 'text-ink-secondary'
                        )}
                        aria-hidden="true"
                      />
                      {!sidebarCollapsed ? (
                        <>
                          <span className="flex-1 truncate text-left">{item.label}</span>
                          {item.id === 'compare' && compareCount > 0 ? (
                            <span className="rounded-[5px] bg-primary-soft px-1.5 py-0.5 text-[11px] font-semibold text-primary tabular-nums">
                              {compareCount}
                            </span>
                          ) : null}
                        </>
                      ) : null}
                    </button>
                  );
                })}
              </nav>

              {/* Openings switcher */}
              {!sidebarCollapsed ? (
                <div className="flex min-h-0 flex-1 flex-col gap-1">
                  <div className="px-2 pb-1 text-[11px] font-semibold tracking-wide text-ink-secondary uppercase">
                    Openings
                  </div>
                  <div className="thin-scrollbar flex flex-1 flex-col gap-1 overflow-y-auto pr-0.5">
                    <button
                      type="button"
                      onClick={() => onSelectJob('all')}
                      className={cn(
                        'flex cursor-pointer items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-left text-[13px] transition-colors',
                        activeJobId === 'all'
                          ? 'bg-primary-soft font-semibold text-primary'
                          : 'font-medium text-ink-secondary hover:bg-surface/75 hover:text-ink'
                      )}
                    >
                      <span className="truncate">All openings</span>
                      <span className="text-xs tabular-nums">{totalCount}</span>
                    </button>
                    {jobs.map((job) => {
                      const isSelected = activeJobId === job.id;
                      return (
                        <button
                          key={job.id}
                          type="button"
                          onClick={() => onSelectJob(job.id)}
                          className={cn(
                            'flex cursor-pointer flex-col gap-0.5 rounded-[10px] px-2.5 py-2 text-left transition-colors',
                            isSelected
                              ? 'bg-primary-soft text-primary'
                              : 'text-ink hover:bg-surface/75'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-medium">{job.title}</span>
                            <span className="shrink-0 text-xs font-semibold tabular-nums">
                              {jobCounts[job.id] ?? 0}
                            </span>
                          </div>
                          <span className="truncate text-[11px] text-ink-secondary">
                            {job.location} · {job.workMode}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Footer: Sample Data status + Privacy / Display preferences */}
            <div className="mt-3 flex flex-col gap-2 border-t border-border/80 pt-3">
              {!sidebarCollapsed ? (
                <>
                  <div className="flex items-center justify-between gap-2 px-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                      <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                      {isRemoteApiMode ? 'API mode' : 'Sample data'}
                    </span>
                    <button
                      type="button"
                      disabled={resetting}
                      onClick={onResetSampleData}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-primary hover:underline disabled:opacity-50"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  </div>

                  <div className="crystal-well flex flex-col gap-2 rounded-[16px] p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="pref-privacy" className="cursor-pointer text-ink">
                        Hide salary &amp; contact
                      </label>
                      <TactileSwitch
                        id="pref-privacy"
                        checked={hideSensitiveDetails}
                        onCheckedChange={setHideSensitiveDetails}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="pref-transparency" className="cursor-pointer text-ink">
                        Reduced transparency
                      </label>
                      <TactileSwitch
                        id="pref-transparency"
                        checked={reducedTransparency}
                        onCheckedChange={setReducedTransparency}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="pref-contrast" className="cursor-pointer text-ink">
                        High contrast
                      </label>
                      <TactileSwitch
                        id="pref-contrast"
                        checked={highContrast}
                        onCheckedChange={setHighContrast}
                      />
                    </div>
                  </div>

                  {/* Admin Account & Portal Actions */}
                  <div className="flex items-center justify-between gap-2 px-1 pt-0.5 text-xs">
                    <Link
                      to="/"
                      className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink-secondary hover:text-ink"
                      title={admin?.email ?? 'Portal home'}
                    >
                      <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{admin?.name ?? 'Admin'}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-medium text-ink-secondary hover:text-status-rejected-fg"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onResetSampleData}
                    aria-label="Reset sample data"
                    title="Reset sample data"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => void handleSignOut()}
                    aria-label="Sign out"
                    title="Sign out"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              )}
            </div>
          </GlassSurface>
        </aside>

        {/* Main workspace column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Floating Liquid-Glass Top Toolbar */}
          <header className="sticky top-0 z-30 px-3 pt-3 pb-1.5 sm:px-5">
            <GlassSurface
              intensity="strong"
              refraction
              className="flex flex-nowrap items-center justify-between gap-2 rounded-[22px] px-3 py-2.5 sm:px-4.5 sm:py-3"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {/* Mobile Brand + Job Dropdown */}
                <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[9px] border border-border/90 bg-white/50 p-0.5 shadow-xs backdrop-blur-sm lg:hidden">
                  <img
                    src={`${import.meta.env.BASE_URL}logo.png`}
                    alt="TalentTap logo"
                    className="h-full w-full object-contain"
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {/* Mobile & Tablet Opening Switcher */}
                    <div className="lg:hidden">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            className="crystal-well inline-flex max-w-[175px] cursor-pointer items-center gap-1.5 rounded-[11px] px-2.5 py-1 text-left text-xs font-semibold text-ink sm:max-w-[300px] sm:text-sm"
                          >
                            <Briefcase
                              className="h-3.5 w-3.5 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {activeJob ? activeJob.title : 'All openings'}
                            </span>
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-64">
                          <DropdownMenuLabel>Job openings</DropdownMenuLabel>
                          <DropdownMenuItem onSelect={() => onSelectJob('all')}>
                            <span className="flex-1">All openings</span>
                            <span className="text-xs tabular-nums">{totalCount}</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {jobs.map((job) => (
                            <DropdownMenuItem key={job.id} onSelect={() => onSelectJob(job.id)}>
                              <span className="flex-1 truncate">{job.title}</span>
                              <span className="text-xs tabular-nums">{jobCounts[job.id] ?? 0}</span>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Desktop Opening Title */}
                    <h1 className="hidden truncate text-[18px] font-semibold tracking-[-0.025em] text-ink lg:block">
                      {activeJob ? activeJob.title : 'All job openings'}
                    </h1>

                    <span className="hidden rounded-full border border-white/85 bg-white/65 px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary shadow-2xs sm:inline-flex">
                      {isRemoteApiMode ? 'REST API' : 'Sample data'}
                    </span>
                  </div>

                  {activeJob ? (
                    <p className="hidden text-xs text-ink-secondary lg:block">
                      {activeJob.department} · {activeJob.location} ({activeJob.workMode}) · Band ₹
                      {activeJob.minCtcLpa}–{activeJob.maxCtcLpa} LPA · HM:{' '}
                      {activeJob.hiringManager}
                    </p>
                  ) : (
                    <p className="hidden text-xs text-ink-secondary lg:block">
                      Showing applicants across all {jobs.length} active openings
                    </p>
                  )}
                </div>
              </div>

              {/* Right utility controls */}
              <div className="flex items-center gap-1.5">
                <Button
                  variant="tactile"
                  size="sm"
                  onClick={() => setHideSensitiveDetails(!hideSensitiveDetails)}
                  aria-pressed={hideSensitiveDetails}
                  title="Hide salary and personal details"
                  className="hidden sm:inline-flex"
                >
                  {hideSensitiveDetails ? (
                    <EyeOff className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                  )}
                  <span className="hidden xl:inline">
                    {hideSensitiveDetails ? 'Details hidden' : 'Privacy'}
                  </span>
                </Button>

                {enableExtras ? (
                  <Button
                    variant="tactile"
                    size="sm"
                    onClick={() => setCommandPaletteOpen(true)}
                    aria-label="Open command palette"
                  >
                    <Command className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                    <span className="hidden md:inline">Commands</span>
                    <kbd className="hidden rounded border border-border bg-surface-subtle px-1 py-0.2 text-[10px] font-medium text-ink-secondary md:inline">
                      ⌘K
                    </kbd>
                  </Button>
                ) : null}

                {/* Mobile display settings popover */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="tactile"
                      size="icon"
                      aria-label="Display and sample data settings"
                      className="lg:hidden"
                    >
                      <Layers className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>Preferences</DropdownMenuLabel>
                    <DropdownMenuItem
                      onSelect={() => setHideSensitiveDetails(!hideSensitiveDetails)}
                    >
                      {hideSensitiveDetails ? (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {hideSensitiveDetails ? 'Show salary & contact' : 'Hide salary & contact'}
                      </span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setReducedTransparency(!reducedTransparency)}>
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {reducedTransparency ? 'Enable glass chrome' : 'Reduced transparency'}
                      </span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setHighContrast(!highContrast)}>
                      <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{highContrast ? 'Standard contrast' : 'High contrast'}</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={onResetSampleData}>
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset sample data</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => navigate('/')}>
                      <Home className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Portal home</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem destructive onSelect={() => void handleSignOut()}>
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {enableExtras ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShortcutsHelpOpen(true)}
                    aria-label="Keyboard shortcuts"
                    title="Keyboard shortcuts (?)"
                    className="hidden sm:inline-flex"
                  >
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  </Button>
                ) : null}
              </div>
            </GlassSurface>
          </header>

          {/* Main scrollable workspace content */}
          <main
            id="main-workspace"
            className="flex min-w-0 flex-1 flex-col gap-3.5 px-3 pt-2 pb-20 sm:px-5 lg:pb-6"
          >
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Liquid-Glass Bottom Navigation Bar */}
      {enableExtras ? (
        <nav
          aria-label="Mobile navigation"
          className="fixed right-3 bottom-3 left-3 z-30 lg:hidden"
        >
          <GlassSurface intensity="strong" className="grid grid-cols-4 gap-1 rounded-[16px] p-1.5">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[10px] py-1.5 text-[11px] font-medium transition-colors',
                    isActive ? 'tactile-control text-primary' : 'text-ink-secondary'
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.id === 'compare' && compareCount > 0 ? (
                    <span className="absolute top-1 right-2 rounded-full bg-primary px-1 text-[9px] font-bold text-white tabular-nums">
                      {compareCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </GlassSurface>
        </nav>
      ) : null}
    </div>
  );
}
