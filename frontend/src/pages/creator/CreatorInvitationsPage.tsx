import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, formatINR } from '../../lib/api';
import { Button, Card, EmptyState, ErrorState, SampleDataBadge, Skeleton, StatusPill, useToast } from '../../components/ui';

export function CreatorInvitationsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({
    queryKey: ['creator-invitations'],
    queryFn: () => api<{ items: any[] }>('/invitations/mine'),
  });

  const respond = async (id: number, action: 'accept' | 'decline') => {
    try {
      await api(`/invitations/${id}/${action}`, 'POST');
      qc.invalidateQueries({ queryKey: ['creator-invitations'] });
      qc.invalidateQueries({ queryKey: ['creator-applications'] });
      toast.push(`Invitation ${action}ed.`, action === 'accept' ? 'success' : 'info');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Direct Outreach</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Brand Invitations</h1>
      </div>
      {q.isPending ? (
        <Skeleton className="h-48" />
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : !q.data?.items?.length ? (
        <EmptyState title="No invitations yet" description="Brands discovering your profile can send campaign invitations here." />
      ) : (
        <div className="space-y-4">
          {q.data.items.map((inv) => (
            <Card key={inv.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg text-ink">{inv.campaign_title}</h3>
                    <StatusPill status={inv.status} />
                    {inv.is_sample && <SampleDataBadge />}
                  </div>
                  <p className="text-xs text-muted">
                    From {inv.brand_name} · {inv.city}
                  </p>
                </div>
                <span className="font-extrabold text-success text-lg">{formatINR(inv.offered_amount)}</span>
              </div>
              <p className="text-sm text-ink">{inv.message}</p>
              {inv.status === 'pending' && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => respond(inv.id, 'accept')}>
                    Accept & Shortlist
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => respond(inv.id, 'decline')}>
                    Decline
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
