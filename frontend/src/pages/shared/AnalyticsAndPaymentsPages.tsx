import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, buildQuery, formatINR } from '../../lib/api';
import { Campaign } from '../../types';
import {
  Badge,
  Button,
  Card,
  ChartCard,
  DataTable,
  EmptyState,
  Input,
  KpiCard,
  SampleDataBadge,
  Select,
  Skeleton,
  StatusPill,
} from '../../components/ui';

const PIE_COLORS = ['#7657FF', '#35C8E8', '#35C98A', '#F5B544', '#F0586B'];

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
          <h1 className="text-2xl sm:text-3xl font-extrabold">Brand Analytics</h1>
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
              {q.data?.time_series?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={q.data.time_series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" />
                    <XAxis dataKey="date" stroke="#9299AE" fontSize={12} />
                    <YAxis stroke="#9299AE" fontSize={12} />
                    <Tooltip contentStyle={{ background: '#11172A', border: '1px solid #ffffff20', borderRadius: 12 }} />
                    <Legend />
                    <Line type="monotone" dataKey="views" stroke="#35C8E8" strokeWidth={2} />
                    <Line type="monotone" dataKey="engagement" stroke="#7657FF" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted pt-16 text-center">No data recorded yet.</p>
              )}
            </ChartCard>

            <ChartCard title="Campaign Comparison" subtitle="Views & recorded spend by campaign">
              {q.data?.campaign_comparison?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={q.data.campaign_comparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" />
                    <XAxis dataKey="title" stroke="#9299AE" fontSize={11} hide />
                    <YAxis stroke="#9299AE" fontSize={12} />
                    <Tooltip contentStyle={{ background: '#11172A', border: '1px solid #ffffff20', borderRadius: 12 }} />
                    <Legend />
                    <Bar dataKey="views" fill="#7657FF" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="engagement" fill="#35C8E8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted pt-16 text-center">No campaign comparison data yet.</p>
              )}
            </ChartCard>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <ChartCard title="Collaboration Status Mix">
              {q.data?.status_mix?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={q.data.status_mix} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85}>
                      {q.data.status_mix.map((_: any, idx: number) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#11172A', border: '1px solid #ffffff20', borderRadius: 12 }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted pt-16 text-center">No collaborations yet.</p>
              )}
            </ChartCard>

            <Card className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base">Campaign Performance Table</h3>
                <Badge tone="neutral">
                  Cost / Engagement: {s?.cost_per_engagement !== null && s?.cost_per_engagement !== undefined ? `₹${s.cost_per_engagement}` : 'N/A'}
                </Badge>
              </div>
              <DataTable
                rows={q.data?.campaign_comparison ?? []}
                columns={[
                  { key: 'title', header: 'Campaign', render: (r: any) => <span className="font-semibold">{r.title}</span> },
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
          <h1 className="text-2xl sm:text-3xl font-extrabold">Creator Analytics</h1>
        </div>
        {q.data?.has_sample && <SampleDataBadge />}
      </div>

      <div className="p-3 rounded-xl bg-base border border-white/10 text-xs text-muted">
        {q.data?.disclaimer || 'Social platform APIs are not connected. All metrics are manually reported.'}
      </div>

      <Card className="grid sm:grid-cols-2 gap-3">
        <Input label="From date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <Input label="To date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
      </Card>

      {q.isPending ? (
        <Skeleton className="h-72" />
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
              {q.data?.time_series?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={q.data.time_series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" />
                    <XAxis dataKey="date" stroke="#9299AE" fontSize={12} />
                    <YAxis stroke="#9299AE" fontSize={12} />
                    <Tooltip contentStyle={{ background: '#11172A', border: '1px solid #ffffff20', borderRadius: 12 }} />
                    <Legend />
                    <Line type="monotone" dataKey="views" stroke="#35C8E8" strokeWidth={2} />
                    <Line type="monotone" dataKey="engagement" stroke="#35C98A" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted pt-16 text-center">No metrics recorded yet.</p>
              )}
            </ChartCard>

            <ChartCard title="Campaign Comparison">
              {q.data?.campaign_comparison?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={q.data.campaign_comparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" />
                    <XAxis dataKey="title" hide />
                    <YAxis stroke="#9299AE" fontSize={12} />
                    <Tooltip contentStyle={{ background: '#11172A', border: '1px solid #ffffff20', borderRadius: 12 }} />
                    <Legend />
                    <Bar dataKey="views" fill="#7657FF" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="engagement" fill="#35C8E8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted pt-16 text-center">No collaboration metrics yet.</p>
              )}
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}

export function PaymentsOverviewPage({ role }: { role: 'brand' | 'creator' }) {
  const q = useQuery({
    queryKey: ['payments-overview'],
    queryFn: () => api<{ totals: any; disclaimer: string; items: any[] }>('/payments/overview'),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Payment Tracker</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">{role === 'brand' ? 'Campaign Payments' : 'Creator Earnings'}</h1>
      </div>

      <div className="p-3 rounded-xl bg-warning/10 border border-warning/30 text-xs text-warning font-medium">
        {q.data?.disclaimer || 'CollabOS AI tracks payments recorded by users. It does not process or transfer money.'}
      </div>

      {q.isPending ? (
        <Skeleton className="h-52" />
      ) : (
        <>
          <div className="grid sm:grid-cols-3 gap-4">
            <KpiCard label="Total Agreed" value={q.data?.totals?.agreed ?? 0} prefix="₹" />
            <KpiCard label={role === 'brand' ? 'Total Recorded Paid' : 'Tracked Earnings'} value={q.data?.totals?.paid ?? 0} prefix="₹" />
            <KpiCard label="Outstanding Balance" value={q.data?.totals?.outstanding ?? 0} prefix="₹" />
          </div>

          {!q.data?.items?.length ? (
            <EmptyState title="No payment records yet" description="Payments are tracked inside each active collaboration workspace." />
          ) : (
            <Card>
              <DataTable
                rows={q.data.items}
                columns={[
                  {
                    key: 'title',
                    header: 'Campaign',
                    render: (r: any) => (
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{r.campaign_title}</span>
                        {r.is_sample && <SampleDataBadge />}
                      </div>
                    ),
                  },
                  { key: 'agreed', header: 'Agreed', render: (r: any) => formatINR(r.agreed_amount) },
                  { key: 'paid', header: 'Paid', render: (r: any) => formatINR(r.paid_amount) },
                  { key: 'out', header: 'Outstanding', render: (r: any) => formatINR(r.outstanding_balance) },
                  { key: 'status', header: 'Payment Status', render: (r: any) => <StatusPill status={r.status} /> },
                  {
                    key: 'action',
                    header: 'Workspace',
                    render: (r: any) => (
                      <Link to={`/${role}/collaborations/${r.collaboration_id}?tab=payments`}>
                        <Button size="sm" variant="secondary">
                          Manage
                        </Button>
                      </Link>
                    ),
                  },
                ]}
              />
            </Card>
          )}
        </>
      )}
    </div>
  );
}
