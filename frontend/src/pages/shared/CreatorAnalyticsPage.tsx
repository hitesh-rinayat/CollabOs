import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, buildQuery, formatINR } from '../../lib/api';
import {
  CampaignComparisonBarChart,
  StatusMixDonutChart,
  ViewsEngagementLineChart,
} from '../../components/charts/AnalyticsCharts';
import { Card, ChartCard, DataTable, ErrorState, Input, KpiCard, SampleDataBadge, Skeleton, StatusPill } from '../../components/ui';

export function CreatorAnalyticsPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const q = useQuery({
    queryKey: ['analytics-creator', startDate, endDate],
    queryFn: () => api<any>(`/analytics/creator${buildQuery({ start_date: startDate, end_date: endDate })}`),
  });

  const s = q.data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Creator Metrics</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Creator Analytics</h1>
        </div>
        {q.data?.has_sample && <SampleDataBadge />}
      </div>

      <div className="p-3 rounded-xl bg-base border border-white/10 text-xs text-muted flex flex-wrap items-center justify-between gap-2">
        <span>{q.data?.disclaimer || 'Social platform APIs are not connected. All metrics are manually reported.'}</span>
        <span>Formula: {q.data?.engagement_formula || '(likes + comments + shares + saves) ÷ views × 100'}</span>
      </div>

      <Card className="grid sm:grid-cols-2 gap-3">
        <Input label="From date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <Input label="To date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
      </Card>

      {q.isPending ? (
        <Skeleton className="h-72" />
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Total Collaborations" value={s?.total_collaborations ?? 0} />
            <KpiCard label="Tracked Earnings" value={s?.total_earnings ?? 0} prefix="₹" />
            <KpiCard label="Pending Payments" value={s?.pending_payments ?? 0} prefix="₹" />
            <KpiCard label="Avg Engagement Rate" value={Math.round((s?.avg_engagement_rate ?? 0) * 10) / 10} suffix="%" />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <ChartCard title="Views & Engagement Trend" subtitle="Manually logged performance snapshots">
              <ViewsEngagementLineChart data={q.data?.time_series ?? []} />
            </ChartCard>

            <ChartCard title="Campaign Comparison">
              <CampaignComparisonBarChart data={q.data?.campaign_comparison ?? []} />
            </ChartCard>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <ChartCard title="Collaboration Status Mix">
              <StatusMixDonutChart data={q.data?.status_mix ?? []} />
            </ChartCard>

            <Card className="lg:col-span-2 space-y-3">
              <h3 className="font-bold text-base text-ink">Collaboration Performance Breakdown</h3>
              <DataTable
                rows={q.data?.campaign_comparison ?? []}
                columns={[
                  { key: 'title', header: 'Campaign', render: (r: any) => <span className="font-semibold text-ink">{r.title}</span> },
                  { key: 'brand', header: 'Brand', render: (r: any) => <span className="text-muted">{r.brand_name}</span> },
                  { key: 'status', header: 'Status', render: (r: any) => <StatusPill status={r.status} /> },
                  { key: 'views', header: 'Views', render: (r: any) => r.views.toLocaleString('en-IN') },
                  { key: 'er', header: 'Eng. Rate', render: (r: any) => `${r.engagement_rate}%` },
                  { key: 'earned', header: 'Paid', render: (r: any) => formatINR(r.earned) },
                ]}
              />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
