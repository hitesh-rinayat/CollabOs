import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { CreatorProfile } from '../../types';
import { Button, Card, EmptyState, ErrorState, SampleDataBadge, Skeleton, useToast } from '../../components/ui';

export function BrandShortlistPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({
    queryKey: ['shortlist'],
    queryFn: () => api<{ items: CreatorProfile[] }>('/shortlist'),
  });

  const remove = async (creatorId: number) => {
    try {
      await api(`/shortlist?creator_id=${creatorId}`, 'DELETE');
      qc.invalidateQueries({ queryKey: ['shortlist'] });
      toast.push('Removed from shortlist.', 'info');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Saved Creators</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Your Shortlist</h1>
      </div>
      {q.isPending ? (
        <Skeleton className="h-48" />
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : !q.data?.items?.length ? (
        <EmptyState
          title="No shortlisted creators yet"
          description="Browse the creator directory and save creators you want to invite."
          action={
            <Link to="/brand/creators">
              <Button>Find Creators</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {q.data.items.map((cr) => (
            <Card key={cr.user_id} className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-ink">{cr.display_name}</h3>
                  <p className="text-xs text-muted">
                    {cr.niche} · {cr.city}
                  </p>
                </div>
                {cr.is_sample && <SampleDataBadge />}
              </div>
              {cr.note && <p className="text-xs text-accent">Note: {cr.note}</p>}
              <div className="flex gap-2">
                <Link to={`/brand/creators/${cr.user_id}`} className="flex-1">
                  <Button size="sm" className="w-full">
                    Open Profile
                  </Button>
                </Link>
                <Button size="sm" variant="ghost" onClick={() => remove(cr.user_id)}>
                  Remove
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
