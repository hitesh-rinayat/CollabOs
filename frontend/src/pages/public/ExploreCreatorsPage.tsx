import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { api, buildQuery } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useMetaCategories } from '../../hooks/useMetaCategories';
import { CreatorProfile } from '../../types';
import { CreatorCard } from '../../components/cards/CreatorCard';
import { Button, Card, EmptyState, ErrorState, Input, Pagination, Select, Skeleton } from '../../components/ui';

export function ExploreCreatorsPage() {
  const [sp] = useSearchParams();
  const { user } = useAuth();
  const highlightId = Number(sp.get('highlight') || '0');

  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [niche, setNiche] = useState(sp.get('niche') || '');
  const [platform, setPlatform] = useState('');
  const [sort, setSort] = useState('followers');
  const [page, setPage] = useState(1);

  const metaQ = useMetaCategories();

  const creatorsQ = useQuery({
    queryKey: ['public-creators', q, city, niche, platform, sort, page],
    queryFn: () =>
      api<{ items: CreatorProfile[]; total: number; page: number; page_size: number }>(
        `/creators${buildQuery({ q, city, niche, platform, sort, page, page_size: 9 })}`
      ),
  });

  const niches = ['', ...(metaQ.data?.niches ?? [])];
  const cities = ['', ...(metaQ.data?.cities ?? []).map((c) => c.city).filter((c) => c !== 'Remote / Any')];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Public Creator Directory</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">Explore Regional Creators</h1>
          <p className="text-sm text-muted">
            Public directory shows creator portfolios and self-reported metrics. Sign in as a Brand to shortlist or invite creators.
          </p>
        </div>
        {user?.role === 'brand' ? (
          <Link to="/brand/creators">
            <Button>Open Brand Creator Discovery</Button>
          </Link>
        ) : (
          <Link to="/register?type=brand">
            <Button>Join as Brand to Invite</Button>
          </Link>
        )}
      </div>

      {/* Filters */}
      <Card className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <Input
          label="Search"
          placeholder="Name, niche, city..."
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
          label="Platform"
          value={platform}
          onChange={(e) => {
            setPlatform(e.target.value);
            setPage(1);
          }}
          options={[
            { value: '', label: 'All platforms' },
            { value: 'instagram', label: 'Instagram' },
            { value: 'youtube', label: 'YouTube' },
            { value: 'both', label: 'Both' },
          ]}
        />
        <Select
          label="Sort by"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          options={[
            { value: 'followers', label: 'Followers' },
            { value: 'engagement', label: 'Engagement rate' },
            { value: 'views', label: 'Avg views' },
            { value: 'budget', label: 'Starting budget (low-high)' },
          ]}
        />
      </Card>

      {creatorsQ.isPending ? (
        <div className="grid md:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : creatorsQ.isError ? (
        <ErrorState message={(creatorsQ.error as Error).message} onRetry={() => creatorsQ.refetch()} />
      ) : !creatorsQ.data?.items.length ? (
        <EmptyState
          title="No creators matched those filters"
          description="Try clearing the city or niche filter to explore all creators."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQ('');
                setCity('');
                setNiche('');
                setPlatform('');
              }}
            >
              <Search className="w-4 h-4" /> Clear Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {creatorsQ.data.items.map((cr) => (
              <CreatorCard
                key={cr.id}
                creator={cr}
                highlighted={highlightId === cr.user_id || highlightId === cr.id}
                footer={
                  user?.role === 'brand' ? (
                    <Link to={`/brand/creators/${cr.user_id}`}>
                      <Button className="w-full" size="sm">
                        View Profile & Invite
                      </Button>
                    </Link>
                  ) : (
                    <Link to={`/login?return=${encodeURIComponent(`/brand/creators/${cr.user_id}`)}`}>
                      <Button variant="secondary" className="w-full" size="sm">
                        Sign in as Brand to Invite
                      </Button>
                    </Link>
                  )
                }
              />
            ))}
          </div>
          <Pagination
            page={creatorsQ.data.page}
            pageSize={creatorsQ.data.page_size}
            total={creatorsQ.data.total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
