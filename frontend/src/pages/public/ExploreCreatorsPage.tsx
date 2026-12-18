import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { api, buildQuery, formatCompactNumber, formatINR } from '../../lib/api';
import { resolveCreatorImage } from '../../config/images';
import { CreatorProfile } from '../../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ImageWithFallback,
  Input,
  Pagination,
  SampleDataBadge,
  Select,
  SelfReportedBadge,
  Skeleton,
} from '../../components/ui';

export function ExploreCreatorsPage() {
  const [sp] = useSearchParams();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [niche, setNiche] = useState(sp.get('niche') || '');
  const [platform, setPlatform] = useState('');
  const [sort, setSort] = useState('followers');
  const [page, setPage] = useState(1);

  const metaQ = useQuery({
    queryKey: ['meta-categories'],
    queryFn: () => api<{ niches: string[]; cities: Array<{ city: string; state: string }> }>('/meta/categories'),
  });

  const creatorsQ = useQuery({
    queryKey: ['public-creators', q, city, niche, platform, sort, page],
    queryFn: () =>
      api<{ items: CreatorProfile[]; total: number; page: number; page_size: number }>(
        `/creators${buildQuery({ q, city, niche, platform, sort, page, page_size: 9 })}`
      ),
  });

  const niches = ['', ...(metaQ.data?.niches ?? ['Food', 'Fashion', 'Fitness', 'Travel', 'Beauty', 'Lifestyle'])];
  const cities = ['', ...(metaQ.data?.cities ?? []).map((c) => c.city).filter((c) => c !== 'Remote / Any')];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Public Creator Directory</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Explore Regional Creators</h1>
          <p className="text-sm text-muted">
            Public directory shows creator portfolios and self-reported metrics. Sign in as a Brand to shortlist or invite creators.
          </p>
        </div>
        <Link to="/register?type=brand">
          <Button>Join as Brand to Invite</Button>
        </Link>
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
        <Card className="text-center py-8 space-y-3">
          <p className="text-danger text-sm">{(creatorsQ.error as Error).message}</p>
          <Button variant="secondary" onClick={() => creatorsQ.refetch()}>
            Retry
          </Button>
        </Card>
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
            {creatorsQ.data.items.map((cr) => {
              const img = resolveCreatorImage(cr.avatar_url, cr.niche);
              return (
                <Card key={cr.id} className="flex flex-col justify-between space-y-4 hover:border-primary/40">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <ImageWithFallback src={img.src} alt={cr.display_name} className="w-16 h-16 rounded-2xl shrink-0" />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-bold text-base text-ink truncate">{cr.display_name}</h3>
                          {cr.is_sample && <SampleDataBadge />}
                        </div>
                        <p className="text-xs text-muted">
                          {cr.niche} · {cr.city}, {cr.state}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {(cr.languages || []).map((l) => (
                            <Badge key={l} tone="neutral">
                              {l}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-muted line-clamp-2">{cr.bio || 'Regional content creator on CollabOS AI.'}</p>
                    <div className="grid grid-cols-3 gap-2 bg-base/70 rounded-xl p-2.5 text-center border border-white/5">
                      <div>
                        <p className="text-[10px] text-muted">Followers</p>
                        <p className="text-xs font-bold">{formatCompactNumber(cr.followers)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted">Avg Views</p>
                        <p className="text-xs font-bold">{formatCompactNumber(cr.avg_views)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted">Engagement</p>
                        <p className="text-xs font-bold text-accent">{cr.engagement_rate}%</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <SelfReportedBadge />
                      <span className="text-muted">
                        From <strong className="text-ink">{formatINR(cr.starting_budget)}</strong>
                      </span>
                    </div>
                  </div>

                  <Link to={`/login?return=${encodeURIComponent(`/brand/creators/${cr.user_id}`)}`}>
                    <Button variant="secondary" className="w-full" size="sm">
                      Sign in as Brand to Invite
                    </Button>
                  </Link>
                </Card>
              );
            })}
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
