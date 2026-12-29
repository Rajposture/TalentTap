import { CheckCircle2, Clock, Sparkles, TrendingUp, UserCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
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

const STAGE_VISUALS: Record<
  ApplicationStatus,
  { stroke: string; glow: string; dot: string; labelText: string }
> = {
  new: {
    stroke: '#5C7FA8',
    glow: 'rgba(92, 127, 168, 0.35)',
    dot: 'bg-[#5C7FA8]',
    labelText: 'Awaiting review',
  },
  shortlisted: {
    stroke: '#1E8A58',
    glow: 'rgba(30, 138, 88, 0.35)',
    dot: 'bg-[#1E8A58]',
    labelText: 'Ready for interview',
  },
  on_hold: {
    stroke: '#C88412',
    glow: 'rgba(200, 132, 18, 0.35)',
    dot: 'bg-[#C88412]',
    labelText: 'Paused for follow-up',
  },
  scheduled: {
    stroke: '#1E4C80',
    glow: 'rgba(30, 76, 128, 0.38)',
    dot: 'bg-[#1E4C80]',
    labelText: 'Interview booked',
  },
  rejected: {
    stroke: '#B93842',
    glow: 'rgba(185, 56, 66, 0.32)',
    dot: 'bg-[#B93842]',
    labelText: 'Closed with reason',
  },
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
    <div className="glass-surface glass-surface-strong rounded-[16px] px-3.5 py-2.5 text-xs text-ink shadow-xl">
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

/**
 * Precision animated circular micro-ring gauge for sourcing channel cards.
 */
function ChannelRingGauge({
  percent,
  isTopSignal,
  reducedMotion,
  delay,
}: {
  percent: number;
  isTopSignal: boolean;
  reducedMotion: boolean;
  delay: number;
}) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const targetOffset = circumference * (1 - clamped / 100);

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="ringTopGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E446E" />
            <stop offset="55%" stopColor="#D4A12A" />
            <stop offset="100%" stopColor="#F2C864" />
          </linearGradient>
          <linearGradient id="ringSapphire" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5C8CC2" />
            <stop offset="100%" stopColor="#1D436E" />
          </linearGradient>
        </defs>
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.55)"
          strokeWidth="5"
        />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="rgba(24, 58, 98, 0.1)"
          strokeWidth="5"
        />
        <motion.circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke={isTopSignal ? 'url(#ringTopGold)' : 'url(#ringSapphire)'}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={
            reducedMotion ? { strokeDashoffset: targetOffset } : { strokeDashoffset: circumference }
          }
          animate={{ strokeDashoffset: targetOffset }}
          transition={{
            type: 'spring',
            stiffness: 110,
            damping: 20,
            delay: reducedMotion ? 0 : delay,
          }}
        />
      </svg>
      <span className="absolute text-[12px] font-semibold tracking-tight text-ink tabular-nums">
        {percent}%
      </span>
    </div>
  );
}

/**
 * Build a smooth Catmull-Rom-like cubic Bezier SVG path through points.
 */
function buildSmoothWavePath(points: readonly { x: number; y: number }[]): string {
  const first = points[0];
  if (!first) return '';
  if (points.length === 1) return `M ${first.x} ${first.y}`;

  let d = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    if (!p0 || !p1) continue;
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX.toFixed(1)} ${p0.y.toFixed(1)}, ${midX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Executive Recruiting Insights — 100% live computed analytics with zero generic bar charts:
 * 1. Smooth Dual-Wave Spline Velocity Curve
 * 2. Interactive Apple-Style Concentric Orbital Rings (Pipeline Funnel)
 * 3. Smooth Horizon Wave + Floating Water-Crystal Droplets (Stage Dwell Rhythm)
 * 4. Channel Resonance Grid with Precision Circular Micro-Ring Gauges
 */
export function InsightsView({ items, jobId }: InsightsViewProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [velocityMode, setVelocityMode] = useState<VelocityMode>('all');
  const [hoveredStage, setHoveredStage] = useState<ApplicationStatus | null>(null);
  const [hoveredDwellStage, setHoveredDwellStage] = useState<ApplicationStatus | null>(null);

  const insights = computeInsights(items, jobId);
  const bottleneckStage = insights.stageTime.reduce(
    (slowest, cur) => (cur.avgDays > slowest.avgDays ? cur : slowest),
    insights.stageTime[0] ?? {
      stage: 'new' as ApplicationStatus,
      label: 'New',
      avgDays: 0,
      count: 0,
    }
  );

  const activeOrbitStage =
    hoveredStage !== null ? (insights.funnel.find((f) => f.stage === hoveredStage) ?? null) : null;

  // Stage Dwell Rhythm geometry (responsive SVG viewBox 460 x 235)
  const dwellMax = Math.max(2, ...insights.stageTime.map((s) => s.avgDays));
  const chartLeft = 42;
  const chartRight = 422;
  const chartTop = 34;
  const chartBottom = 186;
  const chartSpanX = chartRight - chartLeft;
  const chartSpanY = chartBottom - chartTop;

  const dwellPoints = insights.stageTime.map((entry, idx) => {
    const ratioX = insights.stageTime.length > 1 ? idx / (insights.stageTime.length - 1) : 0.5;
    const x = chartLeft + ratioX * chartSpanX;
    const y = chartBottom - (entry.avgDays / (dwellMax * 1.15)) * chartSpanY;
    return {
      ...entry,
      x,
      y,
      isPeak: entry.stage === bottleneckStage.stage && entry.avgDays > 0,
    };
  });

  const waveLinePath = buildSmoothWavePath(dwellPoints);
  const firstDwell = dwellPoints[0];
  const lastDwell = dwellPoints[dwellPoints.length - 1];
  const waveAreaPath =
    firstDwell && lastDwell
      ? `${waveLinePath} L ${lastDwell.x.toFixed(1)} ${chartBottom} L ${firstDwell.x.toFixed(1)} ${chartBottom} Z`
      : '';

  const activeDwellPoint =
    dwellPoints.find((p) => p.stage === hoveredDwellStage) ??
    dwellPoints.find((p) => p.isPeak) ??
    dwellPoints[0] ??
    null;

  // Concentric Orbital Ring geometry (5 stages, outermost -> innermost)
  const orbitRadii = [94, 79, 64, 49, 34] as const;

  return (
    <div className="flex flex-col gap-4.5">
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

      {/* Hero Spline Card — Pure Liquid Water-Glass Wave */}
      <SpotlightCard as="section" className="rounded-[26px] p-5.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold tracking-[-0.018em] text-ink">
              Pipeline velocity
            </h3>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Applicant inflow and stage progression across the last 14 days
            </p>
          </div>

          <fieldset className="tactile-track m-0 inline-flex items-center rounded-[12px] p-0.5">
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
                    'cursor-pointer rounded-[10px] px-3 py-1 text-xs font-medium transition-all duration-150',
                    active ? 'tactile-control text-ink' : 'text-ink-secondary hover:text-ink'
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </fieldset>
        </div>

        <div className="mt-4 h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={insights.velocity}
              margin={{ top: 12, right: 14, bottom: 4, left: -16 }}
            >
              <defs>
                <linearGradient id="ttNavyArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1E4C80" stopOpacity={0.32} />
                  <stop offset="55%" stopColor="#94BCE8" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="ttGoldArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D4A12A" stopOpacity={0.3} />
                  <stop offset="60%" stopColor="#F5C451" stopOpacity={0.12} />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="ttMidnightArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14243A" stopOpacity={0.28} />
                  <stop offset="65%" stopColor="#94BCE8" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 5"
                stroke="rgba(255,255,255,0.65)"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#354D6B', fontWeight: 500 }}
                interval={2}
                dy={8}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#4A6382' }}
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
                    stroke="#1E4C80"
                    strokeWidth={2.75}
                    fill="url(#ttNavyArea)"
                    activeDot={{
                      r: 6,
                      fill: '#14243A',
                      stroke: '#FFFFFF',
                      strokeWidth: 2.5,
                    }}
                    isAnimationActive={!prefersReducedMotion}
                    animationDuration={850}
                    animationEasing="ease-out"
                  />
                  <Area
                    type="monotone"
                    dataKey="progressed"
                    name="Progressed"
                    stroke="#D4A12A"
                    strokeWidth={2.4}
                    fill="url(#ttGoldArea)"
                    activeDot={{
                      r: 6,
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

        {/* Cozy floating water-glass KPI pills underneath curve */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/55 pt-4 sm:grid-cols-3">
          <SpotlightCard tone="subtle" className="flex items-center gap-3 rounded-[18px] px-4 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-status-shortlisted-border bg-status-shortlisted-bg/85 text-status-shortlisted-fg shadow-2xs">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-[17px] font-semibold tracking-tight text-ink tabular-nums">
                <CountUp value={insights.progressedRate} suffix="%" />
              </div>
              <div className="truncate text-xs text-ink-secondary">Progression rate</div>
            </div>
          </SpotlightCard>

          <SpotlightCard tone="subtle" className="flex items-center gap-3 rounded-[18px] px-4 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#EAD39C] bg-gold-soft/85 text-[#9A6E0E] shadow-2xs">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-[17px] font-semibold tracking-tight text-ink tabular-nums">
                {insights.avgDecisionDays} days
              </div>
              <div className="truncate text-xs text-ink-secondary">Avg. time in stage</div>
            </div>
          </SpotlightCard>

          <SpotlightCard tone="subtle" className="flex items-center gap-3 rounded-[18px] px-4 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary-border bg-ice/85 text-primary shadow-2xs">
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

      {/* Row 2: Concentric Orbital Rings (Pipeline Funnel) + Floating Droplet Rhythm (Stage Dwell) */}
      <div className="grid grid-cols-1 gap-4.5 xl:grid-cols-2">
        {/* Card 2A: Apple-Inspired Concentric Orbital Rings (zero horizontal bars!) */}
        <SpotlightCard as="section" className="flex flex-col gap-4 rounded-[26px] p-5.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.018em] text-ink">
                Pipeline funnel
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Concentric stage rings — hover a ring or stage pill to inspect share
              </p>
            </div>
            <span className="rounded-full border border-white/80 bg-white/40 px-3 py-1 text-xs font-semibold text-ink tabular-nums shadow-2xs backdrop-blur-sm">
              {insights.total} total
            </span>
          </div>

          <div className="grid flex-1 grid-cols-1 items-center gap-5 sm:grid-cols-[220px_minmax(0,1fr)]">
            {/* Concentric SVG Orbital Rings */}
            <div className="relative mx-auto flex h-[220px] w-[220px] items-center justify-center">
              <svg
                viewBox="0 0 220 220"
                className="h-[220px] w-[220px] -rotate-90"
                role="img"
                aria-label={`Pipeline stage distribution across ${insights.total} total applicants`}
              >
                {insights.funnel.map((entry, idx) => {
                  const r = orbitRadii[idx] ?? 34;
                  const circumference = 2 * Math.PI * r;
                  const share = insights.total > 0 ? entry.count / insights.total : 0;
                  // Ensure non-zero stages draw a cozy visible arc (at least 6% sweep)
                  const visualSweep = entry.count > 0 ? Math.max(0.06, share) : 0;
                  const dashOffset = circumference * (1 - visualSweep);
                  const visual = STAGE_VISUALS[entry.stage];
                  const isFocused = hoveredStage === entry.stage;
                  const isDimmed = hoveredStage !== null && hoveredStage !== entry.stage;

                  return (
                    <g
                      key={entry.stage}
                      className="transition-opacity duration-200"
                      style={{ opacity: isDimmed ? 0.28 : 1 }}
                    >
                      {/* Frosted glass ring track */}
                      <circle
                        cx="110"
                        cy="110"
                        r={r}
                        fill="none"
                        stroke="rgba(255, 255, 255, 0.55)"
                        strokeWidth={isFocused ? 11 : 9.5}
                      />
                      <circle
                        cx="110"
                        cy="110"
                        r={r}
                        fill="none"
                        stroke="rgba(20, 48, 86, 0.08)"
                        strokeWidth={isFocused ? 11 : 9.5}
                      />
                      {/* Animated liquid arc */}
                      <motion.circle
                        cx="110"
                        cy="110"
                        r={r}
                        fill="none"
                        stroke={visual.stroke}
                        strokeWidth={isFocused ? 11 : 9.5}
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        initial={
                          prefersReducedMotion
                            ? { strokeDashoffset: dashOffset }
                            : { strokeDashoffset: circumference }
                        }
                        animate={{ strokeDashoffset: dashOffset }}
                        transition={{
                          type: 'spring',
                          stiffness: 115,
                          damping: 22,
                          delay: prefersReducedMotion ? 0 : idx * 0.06,
                        }}
                        style={{
                          filter: isFocused ? `drop-shadow(0 0 6px ${visual.glow})` : undefined,
                        }}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Center luminous readout */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                {activeOrbitStage ? (
                  <>
                    <span className="text-[22px] leading-none font-semibold tracking-tight text-ink tabular-nums">
                      {activeOrbitStage.percent}%
                    </span>
                    <span className="mt-1 text-[11px] font-semibold text-ink">
                      {activeOrbitStage.label}
                    </span>
                    <span className="text-[10px] text-ink-secondary tabular-nums">
                      {activeOrbitStage.count} candidates
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[22px] leading-none font-semibold tracking-tight text-ink tabular-nums">
                      {insights.total}
                    </span>
                    <span className="mt-1 text-[10px] font-medium tracking-wide text-ink-secondary uppercase">
                      In pipeline
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Interactive Cozy Stage Legend Chips */}
            <div className="flex flex-col gap-2">
              {insights.funnel.map((entry) => {
                const visual = STAGE_VISUALS[entry.stage];
                const isFocused = hoveredStage === entry.stage;
                const isDimmed = hoveredStage !== null && hoveredStage !== entry.stage;

                return (
                  <button
                    key={entry.stage}
                    type="button"
                    onMouseEnter={() => setHoveredStage(entry.stage)}
                    onMouseLeave={() => setHoveredStage(null)}
                    onFocus={() => setHoveredStage(entry.stage)}
                    onBlur={() => setHoveredStage(null)}
                    className={cn(
                      'crystal-well flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] px-3.5 py-2.5 text-left transition-all duration-150',
                      isFocused && 'border-white bg-white/55 shadow-md',
                      isDimmed && 'opacity-50'
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className={cn('h-2.5 w-2.5 shrink-0 rounded-full shadow-xs', visual.dot)}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-ink">{entry.label}</div>
                        <div className="truncate text-[10.5px] text-ink-secondary">
                          {visual.labelText}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 tabular-nums">
                      <span className="text-xs font-semibold text-ink">{entry.count}</span>
                      <span className="rounded-full border border-white/75 bg-white/45 px-2 py-0.5 text-[10.5px] font-semibold text-ink-secondary">
                        {entry.percent}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </SpotlightCard>

        {/* Card 2B: Stage Dwell Rhythm — Smooth Horizon Wave + Floating Crystal Droplets (zero vertical bars!) */}
        <SpotlightCard as="section" className="flex flex-col gap-3 rounded-[26px] p-5.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.018em] text-ink">
                Average time in current stage
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Floating dwell rhythm — longest wait glows in brushed champagne gold
              </p>
            </div>
            {bottleneckStage.avgDays > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#EAD39C]/90 bg-gold-soft/85 px-2.5 py-1 text-[11px] font-semibold text-[#8A6108] backdrop-blur-sm">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>
                  Peak: {bottleneckStage.label} ({bottleneckStage.avgDays}d)
                </span>
              </span>
            ) : null}
          </div>

          <div className="relative flex-1">
            <svg
              viewBox="0 0 460 232"
              className="h-[235px] w-full overflow-visible"
              role="img"
              aria-label="Average dwell time in days across each pipeline stage"
            >
              <defs>
                <linearGradient id="dwellWaveFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B6FA6" stopOpacity={0.28} />
                  <stop offset="65%" stopColor="#A6C8EE" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="dwellWaveStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#5C8CC2" />
                  <stop offset="65%" stopColor="#1E4C80" />
                  <stop offset="100%" stopColor="#C89116" />
                </linearGradient>
                <radialGradient id="orbSapphire" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#9EC6F2" />
                  <stop offset="45%" stopColor="#2B5D94" />
                  <stop offset="100%" stopColor="#112947" />
                </radialGradient>
                <radialGradient id="orbGold" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FCE7A8" />
                  <stop offset="48%" stopColor="#D89E22" />
                  <stop offset="100%" stopColor="#8F620A" />
                </radialGradient>
              </defs>

              {/* Soft frosted horizontal horizon guides */}
              {[0.25, 0.5, 0.75, 1].map((fraction) => {
                const gy = chartBottom - fraction * chartSpanY;
                const labelVal = (dwellMax * 1.15 * fraction).toFixed(0);
                return (
                  <g key={fraction}>
                    <line
                      x1={chartLeft - 14}
                      y1={gy}
                      x2={chartRight + 14}
                      y2={gy}
                      stroke="rgba(255, 255, 255, 0.65)"
                      strokeDasharray="3 5"
                      strokeWidth="1"
                    />
                    <text
                      x={chartLeft - 22}
                      y={gy + 3.5}
                      textAnchor="end"
                      className="fill-[#4E6684] text-[10px] font-medium tabular-nums"
                    >
                      {labelVal}d
                    </text>
                  </g>
                );
              })}

              {/* Baseline glass rail */}
              <line
                x1={chartLeft - 14}
                y1={chartBottom}
                x2={chartRight + 14}
                y2={chartBottom}
                stroke="rgba(255, 255, 255, 0.85)"
                strokeWidth="1.5"
              />

              {/* Smooth misty horizon wave */}
              {waveAreaPath ? (
                <motion.path
                  d={waveAreaPath}
                  fill="url(#dwellWaveFill)"
                  initial={prefersReducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6 }}
                />
              ) : null}
              {waveLinePath ? (
                <motion.path
                  d={waveLinePath}
                  fill="none"
                  stroke="url(#dwellWaveStroke)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  initial={prefersReducedMotion ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.85, ease: 'easeOut' }}
                />
              ) : null}

              {/* Floating luminous crystal stems + water droplets */}
              {dwellPoints.map((pt, idx) => {
                const isActive = hoveredDwellStage === pt.stage;
                const orbRadius = pt.isPeak ? (isActive ? 13.5 : 11.5) : isActive ? 11.5 : 9;

                return (
                  <g key={pt.stage}>
                    {/* Delicate frosted vertical tether */}
                    <motion.line
                      x1={pt.x}
                      y1={chartBottom}
                      x2={pt.x}
                      y2={pt.y}
                      stroke={pt.isPeak ? 'rgba(212, 161, 42, 0.55)' : 'rgba(36, 74, 117, 0.3)'}
                      strokeWidth={isActive ? 2.5 : 1.75}
                      strokeDasharray={pt.isPeak ? undefined : '2 3'}
                      initial={prefersReducedMotion ? false : { y2: chartBottom }}
                      animate={{ y2: pt.y }}
                      transition={{
                        type: 'spring',
                        stiffness: 160,
                        damping: 22,
                        delay: prefersReducedMotion ? 0 : idx * 0.06,
                      }}
                    />

                    {/* Soft outer halo ring on peak or hovered stage */}
                    {pt.isPeak || isActive ? (
                      <motion.circle
                        cx={pt.x}
                        cy={pt.y}
                        r={orbRadius + 6}
                        fill={pt.isPeak ? 'rgba(232, 184, 68, 0.24)' : 'rgba(43, 93, 148, 0.18)'}
                        initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 220, damping: 20 }}
                      />
                    ) : null}

                    {/* Sculpted 3D water-crystal orb */}
                    <motion.circle
                      cx={pt.x}
                      cy={pt.y}
                      r={orbRadius}
                      fill={pt.isPeak ? 'url(#orbGold)' : 'url(#orbSapphire)'}
                      stroke="rgba(255, 255, 255, 0.92)"
                      strokeWidth="2"
                      initial={prefersReducedMotion ? false : { cy: chartBottom, scale: 0.4 }}
                      animate={{ cy: pt.y, scale: 1 }}
                      transition={{
                        type: 'spring',
                        stiffness: 170,
                        damping: 20,
                        delay: prefersReducedMotion ? 0 : idx * 0.06,
                      }}
                    />

                    {/* Specular pearl highlight inside droplet */}
                    <circle
                      cx={pt.x - orbRadius * 0.3}
                      cy={pt.y - orbRadius * 0.32}
                      r={orbRadius * 0.24}
                      fill="rgba(255, 255, 255, 0.85)"
                      className="pointer-events-none"
                    />

                    {/* Crisp day value floating cleanly above orb */}
                    <text
                      x={pt.x}
                      y={pt.y - orbRadius - 8}
                      textAnchor="middle"
                      className={cn(
                        'text-[11px] font-semibold tabular-nums',
                        pt.isPeak ? 'fill-[#8A6108]' : 'fill-[#0F223B]'
                      )}
                    >
                      {pt.avgDays}d
                    </text>

                    {/* Stage X-axis label */}
                    <text
                      x={pt.x}
                      y={chartBottom + 20}
                      textAnchor="middle"
                      className={cn(
                        'text-[11.5px] font-medium',
                        isActive || pt.isPeak ? 'fill-[#0B192C] font-semibold' : 'fill-[#3D5573]'
                      )}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Cozy interactive stage selector pills + live dwell summary */}
            <div className="mt-1 grid grid-cols-5 gap-1.5">
              {dwellPoints.map((pt) => {
                const isActive = activeDwellPoint?.stage === pt.stage;
                return (
                  <button
                    key={pt.stage}
                    type="button"
                    onMouseEnter={() => setHoveredDwellStage(pt.stage)}
                    onMouseLeave={() => setHoveredDwellStage(null)}
                    onFocus={() => setHoveredDwellStage(pt.stage)}
                    onBlur={() => setHoveredDwellStage(null)}
                    className={cn(
                      'crystal-well flex cursor-pointer flex-col items-center rounded-[12px] px-1.5 py-1.5 text-center transition-all duration-150',
                      isActive && 'border-white bg-white/55 shadow-sm',
                      pt.isPeak && 'border-[#EAD39C]/90'
                    )}
                  >
                    <span className="truncate text-[10.5px] font-medium text-ink-secondary">
                      {pt.label}
                    </span>
                    <span
                      className={cn(
                        'text-xs font-semibold tabular-nums',
                        pt.isPeak ? 'text-[#8A6108]' : 'text-ink'
                      )}
                    >
                      {pt.avgDays}d · {pt.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </SpotlightCard>
      </div>

      {/* Row 3: Channel Resonance — Cozy Liquid-Glass Cards with Circular Micro-Ring Gauges (zero bars!) */}
      <SpotlightCard as="section" className="flex flex-col gap-4 rounded-[26px] p-5.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold tracking-[-0.018em] text-ink">
              Sources &amp; progression rate
            </h3>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Conversion rings showing the share of applicants from each channel advancing to
              Shortlisted or Scheduled
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {insights.sources.map((src, idx) => {
            const isReferral = src.source === 'TimeTappers Referral';
            return (
              <SpotlightCard
                key={src.source}
                tone="subtle"
                className={cn(
                  'flex flex-col justify-between gap-3 rounded-[20px] p-4',
                  isReferral && 'border-[#EBD49D]/90'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13px] leading-snug font-semibold text-ink">
                      {src.source}
                    </div>
                    {isReferral ? (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#EAD39C]/90 bg-gold-soft/85 px-2 py-0.5 text-[10px] font-semibold text-[#8A6108]">
                        <UserCheck className="h-3 w-3" aria-hidden="true" />
                        Top signal
                      </span>
                    ) : (
                      <span className="mt-1 inline-block text-[11px] text-ink-secondary">
                        Sourcing channel
                      </span>
                    )}
                  </div>

                  <ChannelRingGauge
                    percent={src.conversionRate}
                    isTopSignal={isReferral}
                    reducedMotion={prefersReducedMotion}
                    delay={idx * 0.05}
                  />
                </div>

                <div className="flex items-center justify-between border-t border-white/55 pt-2.5 text-[11.5px] tabular-nums">
                  <span className="text-ink-secondary">
                    <span className="font-semibold text-ink">{src.total}</span> applied
                  </span>
                  <span className="text-ink-secondary">
                    <span className="font-semibold text-ink">{src.progressed}</span> progressed
                  </span>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </SpotlightCard>
    </div>
  );
}

export default InsightsView;
