import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, buildQuery, formatINR } from '../../lib/api';
import { Campaign } from '../../types';
import {
  CampaignComparisonBarChart,
  StatusMixDonutChart,
  ViewsEngagementLineChart,
} from '../../components/charts/AnalyticsCharts';
import {
  Badge,
  Card,
  ChartCard,
  DataTable,
  ErrorState,
  Input,
  KpiCard,
  SampleDataBadge,
  Select,
  Skeleton,
  StatusPill,
} from '../../components/ui';

export function BrandAnalyticsPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [campaignId, setCampaignId] = useState('');

  const campsQ = useQuery({
    queryKey: ['brand-campaigns', ''],
    queryFn: () => api<{ items: Campaign[] }>('/campaigns/mine'),
  });

  const q = useQuery({
    queryKey: ['analytics-brand', startDate, endDate, campaignId],
    queryFn: () =>
      api<any>(`/analytics/brand${buildQuery({ start_date: startDate, end_date: endDate, campaign_id: campaignId })}`),
  });

  const s = q.data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Performance & Spend</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Brand Analytics</h1>
        </div>
        {q.data?.has_sample && <SampleDataBadge />}
      </div>

      <div className="p-3 rounded-xl bg-base border border-white/10 text-xs text-muted flex flex-wrap items-center justify-between gap-2">
        <span>{q.data?.disclaimer || 'Social platform APIs are not connected. All metrics are manually reported.'}</span>
        <span>Formula: {q.data?.engagement_formula || '(likes + comments + shares + saves) ÷ views × 100'}</span>
      </div>

      <Card className="grid sm:grid-cols-3 gap-3">
        <Input label="From date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <Input label="To date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        <Select
          label="Filter by campaign"
          value={campaignId}
          onChange={(e) => setCampaignId(e.target.value)}
          options={[
            { value: '', label: 'All campaigns' },
            ...(campsQ.data?.items ?? []).map((c) => ({ value: String(c.id), label: c.title })),
          ]}
        />
      </Card>

      {q.isPending ? (
        <Skeleton className="h-72" />
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Total Expenditure" value={s?.total_expenditure ?? 0} prefix="₹" />
            <KpiCard label="Creators Collaborated" value={s?.creators_collaborated ?? 0} />
            <KpiCard label="Reported Views" value={s?.total_views ?? 0} />
            <KpiCard label="Avg Engagement Rate" value={Math.round((s?.avg_engagement_rate ?? 0) * 10) / 10} suffix="%" />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <ChartCard title="Views & Engagement Over Time" subtitle="Manually reported snapshots">
              <ViewsEngagementLineChart data={q.data?.time_series ?? []} />
            </ChartCard>

            <ChartCard title="Campaign Comparison" subtitle="Views & recorded spend by campaign">
              <CampaignComparisonBarChart data={q.data?.campaign_comparison ?? []} />
            </ChartCard>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <ChartCard title="Collaboration Status Mix">
              <StatusMixDonutChart data={q.data?.status_mix ?? []} />
            </ChartCard>

            <Card className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-ink">Campaign Performance Table</h3>
                <Badge tone="neutral">
                  Cost / Engagement: {s?.cost_per_engagement !== null && s?.cost_per_engagement !== undefined ? `₹${s.cost_per_engagement}` : 'N/A'}
                </Badge>
              </div>
              <DataTable
                rows={q.data?.campaign_comparison ?? []}
                columns={[
                  { key: 'title', header: 'Campaign', render: (r: any) => <span className="font-semibold text-ink">{r.title}</span> },
                  { key: 'status', header: 'Status', render: (r: any) => <StatusPill status={r.status} /> },
                  { key: 'views', header: 'Views', render: (r: any) => r.views.toLocaleString('en-IN') },
                  { key: 'er', header: 'Eng. Rate', render: (r: any) => `${r.engagement_rate}%` },
                  { key: 'spend', header: 'Spend', render: (r: any) => formatINR(r.spend) },
                ]}
              />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
