import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { api, buildQuery } from '../../lib/api';
import { useMetaCategories } from '../../hooks/useMetaCategories';
import { Campaign } from '../../types';
import { CampaignCard } from '../../components/cards/CampaignCard';
import { Button, Card, EmptyState, ErrorState, Input, Pagination, Select, Skeleton, useToast } from '../../components/ui';

export function CreatorCampaignsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const metaQ = useMetaCategories();

  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [niche, setNiche] = useState('');
  const [comp, setComp] = useState('');
  const [sort, setSort] = useState('best_match');
  const [page, setPage] = useState(1);

  const campaignsQ = useQuery({
    queryKey: ['creator-marketplace', q, city, niche, comp, sort, page],
    queryFn: () =>
      api<{ items: Campaign[]; total: number; page: number; page_size: number }>(
        `/campaigns${buildQuery({ q, city, niche, compensation_type: comp, sort, page, page_size: 9 })}`
      ),
  });

  const savedQ = useQuery({
    queryKey: ['saved-campaigns'],
    queryFn: () => api<{ items: Campaign[] }>('/saved-campaigns'),
  });

  const savedIds = new Set((savedQ.data?.items ?? []).map((c) => c.id));

  const toggleSave = async (campId: number) => {
    try {
      if (savedIds.has(campId)) {
        await api(`/saved-campaigns?campaign_id=${campId}`, 'DELETE');
        toast.push('Removed from saved campaigns.', 'info');
      } else {
        await api('/saved-campaigns', 'POST', { campaign_id: campId });
        toast.push('Campaign saved!', 'success');
      }
      qc.invalidateQueries({ queryKey: ['saved-campaigns'] });
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const niches = ['', ...(metaQ.data?.niches ?? ['Food', 'Fashion', 'Fitness', 'Travel', 'Lifestyle', 'Beauty', 'Music & Entertainment', 'Tech & Gadgets'])];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Campaign Marketplace</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Discover Campaigns</h1>
      </div>

      <Card className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <Input label="Search" placeholder="Title, brand, city..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <Input label="City" placeholder="Nagpur, Pune..." value={city} onChange={(e) => { setCity(e.target.value); setPage(1); }} />
        <Select
          label="Niche"
          value={niche}
          onChange={(e) => { setNiche(e.target.value); setPage(1); }}
          options={niches.map((n) => ({ value: n, label: n || 'All niches' }))}
        />
        <Select
          label="Compensation"
          value={comp}
          onChange={(e) => { setComp(e.target.value); setPage(1); }}
          options={[
            { value: '', label: 'All types' },
            ...(metaQ.data?.compensation_types ?? [
              { value: 'fixed', label: 'Fixed' },
              { value: 'range', label: 'Range' },
              { value: 'paid_plus_product', label: 'Paid + Product' },
              { value: 'product', label: 'Product' },
              { value: 'negotiable', label: 'Negotiable' },
            ]),
          ]}
        />
        <Select
          label="Sort"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          options={[
            { value: 'best_match', label: 'Best Match' },
            { value: 'newest', label: 'Newest' },
            { value: 'budget', label: 'Highest Budget' },
            { value: 'deadline', label: 'Soonest Deadline' },
          ]}
        />
      </Card>

      {campaignsQ.isPending ? (
        <div className="grid md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
      ) : campaignsQ.isError ? (
        <ErrorState message={(campaignsQ.error as Error).message} onRetry={() => campaignsQ.refetch()} />
      ) : !campaignsQ.data?.items?.length ? (
        <EmptyState title="No campaigns match these filters" description="Try broadening your city or niche filters." />
      ) : (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {campaignsQ.data.items.map((c) => {
              const isSaved = savedIds.has(c.id);
              return (
                <CampaignCard
                  key={c.id}
                  campaign={c}
                  showMatch
                  topRight={
                    <button
                      type="button"
                      aria-label={isSaved ? 'Remove saved campaign' : 'Save campaign'}
                      onClick={() => toggleSave(c.id)}
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-base/85 border border-white/15 flex items-center justify-center text-ink hover:text-accent"
                    >
                      {isSaved ? <BookmarkCheck className="w-4 h-4 text-accent" /> : <Bookmark className="w-4 h-4" />}
                    </button>
                  }
                  footer={
                    <Link to={`/creator/campaigns/${c.id}`}>
                      <Button size="sm">{c.application_status ? 'View Application' : 'View & Apply'}</Button>
                    </Link>
                  }
                />
              );
            })}
          </div>
          <Pagination
            page={campaignsQ.data.page}
            pageSize={campaignsQ.data.page_size}
            total={campaignsQ.data.total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
