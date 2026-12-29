import { CheckCircle2, Clock, Sparkles, TrendingUp, UserCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CountUp } from '@/components/ui/CountUp';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import type { ApplicationStatus, EnrichedApplication } from '@/domain/models';
import { type ActivityVelocityDatum, computeInsights } from '@/domain/selectors';
import { cn } from '@/lib/utils';

export interface InsightsViewProps {
  items: EnrichedApplication[];
  jobId: string;
}

type VelocityMode = 'all' | 'progressed' | 'referrals';

const STAGE_PALETTE: Record<ApplicationStatus, { bar: string; soft: string; text: string }> = {
  new: { bar: '#5F7896', soft: '#EEF3F9', text: '#2C3E55' },
  shortlisted: { bar: '#18794E', soft: '#E9F7EF', text: '#116635' },
  on_hold: { bar: '#C2780A', soft: '#FEF6E6', text: '#9A5508' },
  scheduled: { bar: '#244A75', soft: '#DCE8F5', text: '#1D436E' },
  rejected: { bar: '#B22B32', soft: '#FDEEEF', text: '#A31D24' },
};

interface TooltipEntry {
  name?: string;
  value?: number;
  color?: string;
  payload?: ActivityVelocityDatum;
}

function VelocityGlassTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;

  return (
    <div className="glass-surface glass-surface-strong rounded-[12px] px-3.5 py-2.5 text-xs text-ink shadow-xl">
      <div className="mb-1.5 font-semibold tracking-tight text-ink">{label}</div>
      <div className="flex flex-col gap-1 tabular-nums">
        <div className="flex items-center justify-between gap-5">
          <span className="inline-flex items-center gap-1.5 text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-[#244A75]" />
            <span>Applications</span>
          </span>
          <span className="font-semibold text-ink">{point?.applied ?? 0}</span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="inline-flex items-center gap-1.5 text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-[#D4A12A]" />
            <span>Progressed</span>
          </span>
          <span className="font-semibold text-ink">{point?.progressed ?? 0}</span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="inline-flex items-center gap-1.5 text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-[#14243A]" />
            <span>TimeTappers referrals</span>
          </span>
          <span className="font-semibold text-ink">{point?.referrals ?? 0}</span>
        </div>
      </div>
    </div>
  );
}

function StageTimeTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value?: number; payload?: { count: number } }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const avgDays = payload[0]?.value ?? 0;
  const count = payload[0]?.payload?.count ?? 0;

  return (
    <div className="glass-surface glass-surface-strong rounded-[12px] px-3.5 py-2.5 text-xs text-ink shadow-xl">
      <div className="font-semibold text-ink">{label}</div>
      <div className="mt-1 flex items-center justify-between gap-4 tabular-nums">
        <span className="text-ink-secondary">Average dwell time</span>
        <span className="font-semibold text-ink">{avgDays} days</span>
      </div>
      <div className="mt-0.5 flex items-center justify-between gap-4 tabular-nums">
        <span className="text-ink-secondary">Candidates in stage</span>
        <span className="font-semibold text-ink">{count}</span>
      </div>
    </div>
  );
}

/**
 * Executive Recruiting Insights powered by live computed metrics,
 * animated smooth spline curves, proportional interactive funnel,
 * and warm champagne-gold spotlight cards.
 */
export function InsightsView({ items, jobId }: InsightsViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [velocityMode, setVelocityMode] = useState<VelocityMode>('all');
  const [hoveredStage, setHoveredStage] = useState<ApplicationStatus | null>(null);

  const insights = computeInsights(items, jobId);
  const maxFunnelCount = Math.max(1, ...insights.funnel.map((f) => f.count));
  const bottleneckStage = insights.stageTime.reduce(
    (slowest, cur) => (cur.avgDays > slowest.avgDays ? cur : slowest),
    insights.stageTime[0] ?? {
      stage: 'new' as ApplicationStatus,
      label: 'New',
      avgDays: 0,
      count: 0,
    }
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-semibold tracking-[-0.024em] text-ink">
            Pipeline insights
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Live executive analytics computed from {insights.total} candidate records — zero static
            estimates.
          </p>
        </div>
      </div>

      {/* Hero Spline Card — inspired by Apple precision & clean smooth cubic curves */}
      <SpotlightCard as="section" className="rounded-[18px] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold tracking-[-0.018em] text-ink">
              Pipeline velocity
            </h3>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Applicant inflow and stage progression across the last 14 days
            </p>
          </div>

          {/* Tactile Segmented Series Filter */}
          <fieldset className="tactile-track m-0 inline-flex items-center rounded-[10px] p-0.5">
            <legend className="sr-only">Velocity chart series</legend>
            {(
              [
                { id: 'all', label: 'All flow' },
                { id: 'progressed', label: 'Progressed' },
                { id: 'referrals', label: 'Referrals' },
              ] as const
            ).map((opt) => {
              const active = velocityMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVelocityMode(opt.id)}
                  aria-pressed={active}
                  className={cn(
                    'cursor-pointer rounded-[8px] px-2.5 py-1 text-xs font-medium transition-all duration-100',
                    active ? 'tactile-control text-ink' : 'text-ink-secondary hover:text-ink'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </fieldset>
        </div>

        <div className="mt-4 h-[255px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={insights.velocity}
              margin={{ top: 12, right: 14, bottom: 4, left: -16 }}
            >
              <defs>
                <linearGradient id="ttNavyArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#244A75" stopOpacity={0.28} />
                  <stop offset="55%" stopColor="#DCE8F5" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="ttGoldArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D4A12A" stopOpacity={0.26} />
                  <stop offset="65%" stopColor="#F5C451" stopOpacity={0.08} />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="ttMidnightArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14243A" stopOpacity={0.24} />
                  <stop offset="70%" stopColor="#DCE8F5" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 4" stroke="#DCE5F0" vertical={false} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#5F728B', fontWeight: 500 }}
                interval={2}
                dy={8}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#5F728B' }}
              />
              <Tooltip
                cursor={{
                  stroke: '#D4A12A',
                  strokeWidth: 1.5,
                  strokeDasharray: '3 3',
                }}
                content={<VelocityGlassTooltip />}
              />

              {velocityMode === 'all' ? (
                <>
                  <Area
                    type="monotone"
                    dataKey="applied"
                    name="Applications"
                    stroke="#244A75"
                    strokeWidth={2.5}
                    fill="url(#ttNavyArea)"
                    activeDot={{
                      r: 5.5,
                      fill: '#14243A',
                      stroke: '#FFFFFF',
                      strokeWidth: 2.5,
                    }}
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={800}
                    animationEasing="ease-out"
                  />
                  <Area
                    type="monotone"
                    dataKey="progressed"
                    name="Progressed"
                    stroke="#D4A12A"
                    strokeWidth={2.25}
                    fill="url(#ttGoldArea)"
                    activeDot={{
                      r: 5.5,
                      fill: '#D4A12A',
                      stroke: '#FFFFFF',
                      strokeWidth: 2.5,
                    }}
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={950}
                    animationEasing="ease-out"
                  />
                </>
              ) : velocityMode === 'progressed' ? (
                <Area
                  type="monotone"
                  dataKey="progressed"
                  name="Progressed"
                  stroke="#D4A12A"
                  strokeWidth={2.75}
                  fill="url(#ttGoldArea)"
                  activeDot={{
                    r: 6,
                    fill: '#D4A12A',
                    stroke: '#FFFFFF',
                    strokeWidth: 2.5,
                  }}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={750}
                />
              ) : (
                <Area
                  type="monotone"
                  dataKey="referrals"
                  name="TimeTappers referrals"
                  stroke="#14243A"
                  strokeWidth={2.75}
                  fill="url(#ttMidnightArea)"
                  activeDot={{
                    r: 6,
                    fill: '#14243A',
                    stroke: '#FFFFFF',
                    strokeWidth: 2.5,
                  }}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={750}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Serene inset metric strip underneath curve (harmonized with reference aesthetic) */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-border/70 pt-4 sm:grid-cols-3">
          <SpotlightCard
            tone="subtle"
            className="flex items-center gap-3 rounded-[12px] px-3.5 py-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-status-shortlisted-border bg-status-shortlisted-bg text-status-shortlisted-fg">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-[17px] font-semibold tracking-tight text-ink tabular-nums">
                <CountUp value={insights.progressedRate} suffix="%" />
              </div>
              <div className="truncate text-xs text-ink-secondary">Progression rate</div>
            </div>
          </SpotlightCard>

          <SpotlightCard
            tone="subtle"
            className="flex items-center gap-3 rounded-[12px] px-3.5 py-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#EAD39C] bg-gold-soft text-[#9A6E0E]">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-[17px] font-semibold tracking-tight text-ink tabular-nums">
                {insights.avgDecisionDays} days
              </div>
              <div className="truncate text-xs text-ink-secondary">Avg. time in stage</div>
            </div>
          </SpotlightCard>

          <SpotlightCard
            tone="subtle"
            className="flex items-center gap-3 rounded-[12px] px-3.5 py-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-primary-border bg-ice text-primary">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-[17px] font-semibold tracking-tight text-ink tabular-nums">
                <CountUp value={insights.referralShare} suffix="%" />
              </div>
              <div className="truncate text-xs text-ink-secondary">TimeTappers referral share</div>
            </div>
          </SpotlightCard>
        </div>
      </SpotlightCard>

      {/* Row 2: Interactive Animated Funnel + Stage Dwell Bottleneck Chart */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Bespoke Animated Pipeline Funnel */}
        <SpotlightCard as="section" className="flex flex-col gap-3.5 rounded-[18px] p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.018em] text-ink">
                Pipeline funnel
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Live stage distribution and share of total applicants
              </p>
            </div>
            <span className="rounded-[8px] border border-border bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink tabular-nums">
              {insights.total} total
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-center gap-3 pt-1">
            {insights.funnel.map((entry, idx) => {
              const palette = STAGE_PALETTE[entry.stage];
              const barPercent = Math.max(6, Math.round((entry.count / maxFunnelCount) * 100));
              const isDimmed = hoveredStage !== null && hoveredStage !== entry.stage;

              return (
                <button
                  type="button"
                  key={entry.stage}
                  onMouseEnter={() => setHoveredStage(entry.stage)}
                  onMouseLeave={() => setHoveredStage(null)}
                  onFocus={() => setHoveredStage(entry.stage)}
                  onBlur={() => setHoveredStage(null)}
                  className={cn(
                    'flex w-full cursor-pointer flex-col gap-1.5 rounded-[10px] p-1.5 text-left transition-opacity duration-150',
                    isDimmed && 'opacity-45'
                  )}
                >
                  <div className="flex w-full items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink">{entry.label}</span>
                    <span className="tabular-nums">
                      <span className="font-semibold text-ink">{entry.count}</span>
                      <span className="ml-1.5 text-ink-secondary">({entry.percent}%)</span>
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-surface-inset">
                    <motion.div
                      initial={prefersReducedMotion ? false : { width: 0 }}
                      animate={{ width: `${barPercent}%` }}
                      transition={{
                        type: 'spring',
                        stiffness: 260,
                        damping: 30,
                        delay: prefersReducedMotion ? 0 : idx * 0.05,
                      }}
                      style={{ backgroundColor: palette.bar }}
                      className="h-full rounded-full shadow-2xs"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </SpotlightCard>

        {/* Stage Dwell Velocity with Gold Bottleneck Highlight */}
        <SpotlightCard as="section" className="flex flex-col gap-3 rounded-[18px] p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.018em] text-ink">
                Average time in current stage
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Longest dwell highlighted in gold to surface bottlenecks early
              </p>
            </div>
            {bottleneckStage.avgDays > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-[8px] border border-[#EAD39C] bg-gold-soft px-2 py-1 text-[11px] font-semibold text-[#8A6108]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>
                  Peak: {bottleneckStage.label} ({bottleneckStage.avgDays}d)
                </span>
              </span>
            ) : null}
          </div>

          <div className="h-[245px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={insights.stageTime}
                margin={{ top: 12, right: 12, bottom: 4, left: -12 }}
              >
                <defs>
                  <linearGradient id="ttNavyPillar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#14243A" />
                    <stop offset="100%" stopColor="#3B689B" />
                  </linearGradient>
                  <linearGradient id="ttGoldPillar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C89116" />
                    <stop offset="100%" stopColor="#F1C75B" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 4" stroke="#DCE5F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11.5, fill: '#14243A', fontWeight: 500 }}
                  dy={6}
                />
                <YAxis
                  unit="d"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#5F728B' }}
                  width={42}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(220, 232, 245, 0.45)', radius: 8 }}
                  content={<StageTimeTooltip />}
                />
                <Bar
                  dataKey="avgDays"
                  name="Avg days"
                  radius={[8, 8, 2, 2]}
                  barSize={34}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={800}
                >
                  {insights.stageTime.map((entry) => (
                    <Cell
                      key={entry.stage}
                      fill={
                        entry.stage === bottleneckStage.stage && entry.avgDays > 0
                          ? 'url(#ttGoldPillar)'
                          : 'url(#ttNavyPillar)'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>
      </div>

      {/* Row 3: Channel Quality & Referral Conversion */}
      <SpotlightCard as="section" className="flex flex-col gap-3 rounded-[18px] p-5">
        <div>
          <h3 className="text-[15px] font-semibold tracking-[-0.018em] text-ink">
            Sources &amp; progression rate
          </h3>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Applicants by channel and share progressing to Shortlisted or Scheduled
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-ink-secondary">
                <th className="py-2.5 pr-4 font-semibold">Source</th>
                <th className="py-2.5 pr-4 font-semibold">Applicants</th>
                <th className="py-2.5 pr-4 font-semibold">Progressed</th>
                <th className="py-2.5 font-semibold">Progression rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/75">
              {insights.sources.map((src, idx) => {
                const isReferral = src.source === 'TimeTappers Referral';
                return (
                  <tr key={src.source} className="transition-colors hover:bg-surface-subtle/80">
                    <td className="py-3 pr-4 font-medium text-ink">
                      <span className="inline-flex items-center gap-2">
                        <span>{src.source}</span>
                        {isReferral ? (
                          <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#EAD39C] bg-gold-soft px-1.5 py-0.5 text-[10px] font-semibold text-[#8A6108]">
                            <UserCheck className="h-3 w-3" aria-hidden="true" />
                            Top signal
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-medium tabular-nums text-ink">{src.total}</td>
                    <td className="py-3 pr-4 font-medium tabular-nums text-ink">
                      {src.progressed}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-2.5 w-36 overflow-hidden rounded-full bg-surface-inset">
                          <motion.div
                            initial={prefersReducedMotion ? false : { width: 0 }}
                            animate={{ width: `${src.conversionRate}%` }}
                            transition={{
                              type: 'spring',
                              stiffness: 240,
                              damping: 28,
                              delay: prefersReducedMotion ? 0 : idx * 0.04,
                            }}
                            className={cn(
                              'h-full rounded-full',
                              isReferral
                                ? 'bg-gradient-to-r from-[#244A75] to-[#D4A12A]'
                                : 'bg-primary'
                            )}
                          />
                        </div>
                        <span className="font-semibold text-ink tabular-nums">
                          {src.conversionRate}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SpotlightCard>
    </div>
  );
}

export default InsightsView;
