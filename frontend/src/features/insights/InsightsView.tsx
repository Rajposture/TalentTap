import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ApplicationStatus, EnrichedApplication } from '@/domain/models';
import { computeInsights } from '@/domain/selectors';

export interface InsightsViewProps {
  items: EnrichedApplication[];
  jobId: string;
}

const STAGE_COLORS: Record<ApplicationStatus, string> = {
  new: '#64748B',
  shortlisted: '#15803D',
  on_hold: '#B45309',
  scheduled: '#1D4ED8',
  rejected: '#B91C1C',
};

/**
 * Lazy-loaded Recruiting Insights built on Recharts.
 * All counts, conversion rates, and stage durations are computed live from records.
 */
export function InsightsView({ items, jobId }: InsightsViewProps) {
  const insights = computeInsights(items, jobId);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-ink">Pipeline insights</h2>
          <p className="text-xs text-ink-secondary">
            Computed live from {insights.total} applications — {insights.progressedRate}% progressed
            to Shortlisted or Scheduled, {insights.referralShare}% from TimeTappers referrals.
          </p>
        </div>
      </div>

      {/* Funnel + Time in Stage */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className="surface-content flex flex-col gap-3 rounded-[14px] p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-ink">Pipeline funnel</h3>
              <p className="text-xs text-ink-secondary">Distribution of applicants across stages</p>
            </div>
            <span className="text-xs font-semibold text-ink tabular-nums">
              {insights.total} total
            </span>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={insights.funnel}
                layout="vertical"
                margin={{ top: 4, right: 20, bottom: 4, left: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#526079' }}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={84}
                  tick={{ fontSize: 12, fill: '#0F1B2D' }}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #D9E0EA',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Candidates" radius={[0, 6, 6, 0]} barSize={22}>
                  {insights.funnel.map((entry) => (
                    <Cell key={entry.stage} fill={STAGE_COLORS[entry.stage]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-content flex flex-col gap-3 rounded-[14px] p-4">
          <div>
            <h3 className="text-sm font-semibold text-ink">Average time in current stage</h3>
            <p className="text-xs text-ink-secondary">
              Days since last stage update (spot bottlenecks early)
            </p>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={insights.stageTime}
                margin={{ top: 8, right: 16, bottom: 4, left: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#0F1B2D' }} />
                <YAxis unit="d" tick={{ fontSize: 12, fill: '#526079' }} width={42} />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #D9E0EA',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="avgDays"
                  name="Avg days"
                  fill="#1D4ED8"
                  radius={[6, 6, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Candidate Sources & Conversion Table */}
      <section className="surface-content flex flex-col gap-3 rounded-[14px] p-4">
        <div>
          <h3 className="text-sm font-semibold text-ink">Sources &amp; progression rate</h3>
          <p className="text-xs text-ink-secondary">
            Applicants by channel and share progressing to Shortlisted or Scheduled
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-ink-secondary">
                <th className="py-2 pr-4 font-semibold">Source</th>
                <th className="py-2 pr-4 font-semibold">Applicants</th>
                <th className="py-2 pr-4 font-semibold">Progressed</th>
                <th className="py-2 font-semibold">Progression rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/75">
              {insights.sources.map((src) => (
                <tr key={src.source}>
                  <td className="py-2.5 pr-4 font-medium text-ink">{src.source}</td>
                  <td className="py-2.5 pr-4 tabular-nums text-ink">{src.total}</td>
                  <td className="py-2.5 pr-4 tabular-nums text-ink">{src.progressed}</td>
                  <td className="py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-surface-inset">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${src.conversionRate}%` }}
                        />
                      </div>
                      <span className="font-semibold text-ink tabular-nums">
                        {src.conversionRate}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default InsightsView;
