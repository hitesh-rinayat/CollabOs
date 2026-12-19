import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, buildQuery } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useMetaCategories } from '../../hooks/useMetaCategories';
import { Campaign } from '../../types';
import { CampaignCard } from '../../components/cards/CampaignCard';
import { Button, Card, EmptyState, ErrorState, Input, Pagination, Select, Skeleton } from '../../components/ui';

export function ExploreCampaignsPage() {
  const [sp] = useSearchParams();
  const { user } = useAuth();
  const highlightId = Number(sp.get('highlight') || '0');

  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [niche, setNiche] = useState('');
  const [comp, setComp] = useState('');
  const [page, setPage] = useState(1);

  const metaQ = useMetaCategories();

  const campaignsQ = useQuery({
    queryKey: ['public-campaigns', q, city, niche, comp, page],
    queryFn: () =>
      api<{ items: Campaign[]; total: number; page: number; page_size: number }>(
        `/campaigns${buildQuery({ q, city, niche, compensation_type: comp, page, page_size: 9 })}`
      ),
  });

  const niches = ['', ...(metaQ.data?.niches ?? [])];
  const cities = ['', ...(metaQ.data?.cities ?? []).map((c) => c.city)];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Campaign Marketplace</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">Discover Open Campaigns</h1>
          <p className="text-sm text-muted">
            Browse active local briefs. Sign in as a Creator to view your personalized match score and apply.
          </p>
        </div>
        {user?.role === 'creator' ? (
          <Link to="/creator/campaigns">
            <Button>Open Creator Marketplace</Button>
          </Link>
        ) : (
          <Link to="/register?type=creator">
            <Button>Join as Creator to Apply</Button>
          </Link>
        )}
      </div>

      <Card className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <Input
          label="Search campaigns"
          placeholder="Title, industry, city..."
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <Select
          label="City"
          value={city}
          onChange={(e) => {
            setCity(e.target.value);
            setPage(1);
          }}
          options={cities.map((c) => ({ value: c, label: c || 'All cities' }))}
        />
        <Select
          label="Niche"
          value={niche}
          onChange={(e) => {
            setNiche(e.target.value);
            setPage(1);
          }}
          options={niches.map((n) => ({ value: n, label: n || 'All niches' }))}
        />
        <Select
          label="Compensation"
          value={comp}
          onChange={(e) => {
            setComp(e.target.value);
            setPage(1);
          }}
          options={[
            { value: '', label: 'All compensation types' },
            ...(metaQ.data?.compensation_types ?? []),
          ]}
        />
      </Card>

      {campaignsQ.isPending ? (
        <div className="grid md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
      ) : campaignsQ.isError ? (
        <ErrorState message={(campaignsQ.error as Error).message} onRetry={() => campaignsQ.refetch()} />
      ) : !campaignsQ.data?.items.length ? (
        <EmptyState
          title="No open campaigns match your filters"
          description="Try resetting your city or niche filters to see all published briefs."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQ('');
                setCity('');
                setNiche('');
                setComp('');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {campaignsQ.data.items.map((c) => (
              <CampaignCard
                key={c.id}
                campaign={c}
                highlighted={highlightId === c.id}
                footer={
                  user?.role === 'creator' ? (
                    <Link to={`/creator/campaigns/${c.id}`}>
                      <Button size="sm">View & Apply</Button>
                    </Link>
                  ) : user?.role === 'brand' ? (
                    <Link to={`/brand/campaigns/${c.id}`}>
                      <Button size="sm" variant="secondary">
                        View Brief
                      </Button>
                    </Link>
                  ) : (
                    <Link to={`/login?return=${encodeURIComponent(`/creator/campaigns/${c.id}`)}`}>
                      <Button size="sm" variant="secondary">
                        Sign in to Apply
                      </Button>
                    </Link>
                  )
                }
              />
            ))}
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
