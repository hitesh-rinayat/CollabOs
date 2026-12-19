import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, formatINR } from '../../lib/api';
import { Application } from '../../types';
import { Button, Card, EmptyState, ErrorState, MatchBadge, SampleDataBadge, Skeleton, StatusPill } from '../../components/ui';

export function BrandApplicationsPage() {
  const [status, setStatus] = useState('');
  const q = useQuery({
    queryKey: ['brand-all-applications', status],
    queryFn: () => api<{ items: Application[] }>(`/applications/brand${status ? `?status=${status}` : ''}`),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Inbound Pitches</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Campaign Applications</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ['', 'All'],
          ['applied', 'Applied'],
          ['shortlisted', 'Shortlisted'],
          ['negotiating', 'Negotiating'],
          ['accepted', 'Accepted'],
          ['rejected', 'Rejected'],
        ].map(([val, lbl]) => (
          <Button key={val} size="sm" variant={status === val ? 'primary' : 'ghost'} onClick={() => setStatus(val)}>
            {lbl}
          </Button>
        ))}
      </div>

      {q.isPending ? (
        <Skeleton className="h-56" />
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : !q.data?.items?.length ? (
        <EmptyState title="No applications found" description="Publish a campaign so regional creators can apply." />
      ) : (
        <div className="space-y-4">
          {q.data.items.map((a) => (
            <Card key={a.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-ink">{a.creator?.display_name}</span>
                  <StatusPill status={a.status} />
                  {a.is_sample && <SampleDataBadge />}
                </div>
                <p className="text-xs text-accent font-semibold">Campaign: {a.campaign?.title}</p>
                <p className="text-xs text-muted line-clamp-2">{a.content_concept}</p>
                <MatchBadge match={a.match} />
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <p className="text-xs text-muted">Proposed</p>
                  <p className="font-bold text-success">{formatINR(a.proposed_price)}</p>
                </div>
                <Link to={a.collaboration_id ? `/brand/collaborations/${a.collaboration_id}` : `/brand/campaigns/${a.campaign_id}`}>
                  <Button size="sm">{a.collaboration_id ? 'Open Room' : 'Review in Campaign'}</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
