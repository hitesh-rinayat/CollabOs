import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, formatINR } from '../../lib/api';
import { Collaboration } from '../../types';
import { Button, Card, EmptyState, ErrorState, SampleDataBadge, Skeleton, StatusPill } from '../../components/ui';

export function CreatorCollaborationsPage() {
  const q = useQuery({
    queryKey: ['collaborations'],
    queryFn: () => api<{ items: Collaboration[] }>('/collaborations'),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Active Work</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Your Collaborations</h1>
      </div>
      {q.isPending ? (
        <Skeleton className="h-52" />
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : !q.data?.items?.length ? (
        <EmptyState
          title="No collaborations yet"
          description="Once a brand accepts your application, your shared collaboration room appears here."
          action={
            <Link to="/creator/campaigns">
              <Button>Discover Campaigns</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {q.data.items.map((col) => (
            <Card key={col.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill status={col.status} />
                    {col.is_sample && <SampleDataBadge />}
                  </div>
                  <h3 className="font-bold text-lg text-ink mt-1.5">{col.campaign?.title}</h3>
                  <p className="text-xs text-muted">Brand: {col.brand?.business_name}</p>
                </div>
                <span className="font-bold text-success">{formatINR(col.agreed_amount)}</span>
              </div>
              <p className="text-xs text-muted">{col.deliverables_summary}</p>
              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <StatusPill status={col.payment_summary.status} />
                <Link to={`/creator/collaborations/${col.id}`}>
                  <Button size="sm">Open Workspace</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
