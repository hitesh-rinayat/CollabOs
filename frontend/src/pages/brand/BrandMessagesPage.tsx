import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Collaboration } from '../../types';
import { Button, Card, EmptyState, ErrorState, Skeleton } from '../../components/ui';

export function BrandMessagesPage() {
  const q = useQuery({
    queryKey: ['collaborations'],
    queryFn: () => api<{ items: Collaboration[] }>('/collaborations'),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Communication</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Collaboration Message Threads</h1>
      </div>
      {q.isPending ? (
        <Skeleton className="h-48" />
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : !q.data?.items?.length ? (
        <EmptyState title="No active threads" description="Messages are organized inside each collaboration workspace." />
      ) : (
        <div className="space-y-3">
          {q.data.items.map((col) => (
            <Card key={col.id} className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-ink">{col.campaign?.title}</h3>
                <p className="text-xs text-muted">Thread with {col.creator?.display_name}</p>
              </div>
              <Link to={`/brand/collaborations/${col.id}?tab=messages`}>
                <Button size="sm" variant="secondary">
                  Open Thread
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
