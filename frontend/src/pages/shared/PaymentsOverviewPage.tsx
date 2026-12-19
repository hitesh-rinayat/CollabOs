import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, formatINR } from '../../lib/api';
import { Button, Card, DataTable, EmptyState, ErrorState, KpiCard, SampleDataBadge, Skeleton, StatusPill } from '../../components/ui';

export function PaymentsOverviewPage({ role }: { role: 'brand' | 'creator' }) {
  const q = useQuery({
    queryKey: ['payments-overview'],
    queryFn: () => api<{ totals: any; disclaimer: string; items: any[] }>('/payments/overview'),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Payment Tracker</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">{role === 'brand' ? 'Campaign Payments' : 'Creator Earnings'}</h1>
      </div>

      <div className="p-3 rounded-xl bg-warning/10 border border-warning/30 text-xs text-warning font-medium">
        {q.data?.disclaimer || 'CollabOS AI tracks payments recorded by users. It does not process or transfer money.'}
      </div>

      {q.isPending ? (
        <Skeleton className="h-52" />
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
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
                        <span className="font-semibold text-ink">{r.campaign_title}</span>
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
