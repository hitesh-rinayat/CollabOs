import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, MapPin } from 'lucide-react';
import { api, buildQuery, formatDate, formatINR } from '../../lib/api';
import { resolveCampaignImage } from '../../config/images';
import { Campaign } from '../../types';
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
  Skeleton,
} from '../../components/ui';

export function ExploreCampaignsPage() {
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [niche, setNiche] = useState('');
  const [comp, setComp] = useState('');
  const [page, setPage] = useState(1);

  const metaQ = useQuery({
    queryKey: ['meta-categories'],
    queryFn: () => api<{ niches: string[]; cities: Array<{ city: string; state: string }> }>('/meta/categories'),
  });

  const campaignsQ = useQuery({
    queryKey: ['public-campaigns', q, city, niche, comp, page],
    queryFn: () =>
      api<{ items: Campaign[]; total: number; page: number; page_size: number }>(
        `/campaigns${buildQuery({ q, city, niche, compensation_type: comp, page, page_size: 9 })}`
      ),
  });

  const niches = ['', ...(metaQ.data?.niches ?? ['Food', 'Fashion', 'Fitness', 'Travel', 'Beauty'])];
  const cities = ['', ...(metaQ.data?.cities ?? []).map((c) => c.city)];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Campaign Marketplace</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Discover Open Campaigns</h1>
          <p className="text-sm text-muted">
            Browse active local briefs. Sign in as a Creator to view your personalized match score and apply.
          </p>
        </div>
        <Link to="/register?type=creator">
          <Button>Join as Creator to Apply</Button>
        </Link>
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
            { value: 'fixed', label: 'Fixed budget' },
            { value: 'range', label: 'Budget range' },
            { value: 'paid_plus_product', label: 'Paid + product' },
            { value: 'product', label: 'Product exchange' },
            { value: 'negotiable', label: 'Negotiable' },
          ]}
        />
      </Card>

      {campaignsQ.isPending ? (
        <div className="grid md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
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
            {campaignsQ.data.items.map((c) => {
              const img = resolveCampaignImage(c.cover_image_key, c.industry);
              return (
                <Card key={c.id} className="p-0 overflow-hidden flex flex-col justify-between hover:border-primary/40">
                  <div>
                    <div className="relative">
                      <ImageWithFallback src={img.src} alt={img.alt} className="w-full aspect-video" />
                      <div className="absolute top-3 left-3 flex gap-1.5">
                        {c.is_sample && <SampleDataBadge />}
                        <Badge tone="primary">{c.preferred_niche}</Badge>
                      </div>
                    </div>
                    <div className="p-5 space-y-2.5">
                      <p className="text-xs font-semibold text-accent">{c.brand_name}</p>
                      <h3 className="font-bold text-base text-ink line-clamp-2">{c.title}</h3>
                      <p className="text-xs text-muted line-clamp-2">{c.description}</p>
                      <div className="flex flex-wrap gap-3 text-xs text-muted pt-1">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {c.city}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> Due {formatDate(c.application_deadline)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="px-5 pb-5 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-success">
                      {c.budget_max > 0 ? formatINR(c.budget_max) : c.compensation_type.replace(/_/g, ' ')}
                    </span>
                    <Link to={`/login?return=${encodeURIComponent(`/creator/campaigns/${c.id}`)}`}>
                      <Button size="sm" variant="secondary">
                        Sign in to Apply
                      </Button>
                    </Link>
                  </div>
                </Card>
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
