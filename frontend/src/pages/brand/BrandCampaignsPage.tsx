import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Edit3, PlusCircle } from 'lucide-react';
import { api, formatINR } from '../../lib/api';
import { resolveCampaignImage } from '../../config/images';
import { Campaign } from '../../types';
import { Button, Card, EmptyState, ErrorState, ImageWithFallback, SampleDataBadge, Skeleton, StatusPill } from '../../components/ui';

export function BrandCampaignsPage() {
  const [filter, setFilter] = useState('');
  const q = useQuery({
    queryKey: ['brand-campaigns', filter],
    queryFn: () => api<{ items: Campaign[] }>(`/campaigns/mine${filter ? `?status=${filter}` : ''}`),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Campaign Management</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Your Campaigns</h1>
        </div>
        <Link to="/brand/campaigns/new">
          <Button>
            <PlusCircle className="w-4 h-4" /> Create Campaign
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ['', 'All'],
          ['published', 'Published'],
          ['draft', 'Drafts'],
          ['closed', 'Closed'],
        ].map(([val, lbl]) => (
          <Button key={val} size="sm" variant={filter === val ? 'primary' : 'ghost'} onClick={() => setFilter(val)}>
            {lbl}
          </Button>
        ))}
      </div>

      {q.isPending ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState
          title="No campaigns yet"
          description="Create your first 6-step campaign brief to start receiving creator pitches."
          action={
            <Link to="/brand/campaigns/new">
              <Button>Create Campaign</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {q.data.items.map((c) => {
            const img = resolveCampaignImage(c.cover_image_key, c.industry);
            return (
              <Card key={c.id} className="p-0 overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="relative">
                    <ImageWithFallback src={img.src} alt={img.alt} className="w-full h-40" />
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <StatusPill status={c.status} />
                      {c.is_sample && <SampleDataBadge />}
                    </div>
                  </div>
                  <div className="p-5 space-y-2">
                    <h3 className="font-bold text-lg text-ink">{c.title}</h3>
                    <p className="text-xs text-muted line-clamp-2">{c.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted pt-1">
                      <span>{c.preferred_niche} · {c.city}</span>
                      <span>Budget: {formatINR(c.budget_max)}</span>
                      <span>{c.applications_count ?? 0} applications</span>
                    </div>
                  </div>
                </div>
                <div className="px-5 pb-5 pt-3 border-t border-white/10 flex flex-wrap gap-2">
                  <Link to={`/brand/campaigns/${c.id}`}>
                    <Button size="sm">Manage & Applicants</Button>
                  </Link>
                  <Link to={`/brand/campaigns/${c.id}/edit`}>
                    <Button size="sm" variant="ghost">
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
