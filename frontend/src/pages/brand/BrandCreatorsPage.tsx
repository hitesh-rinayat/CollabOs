import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, Sparkles } from 'lucide-react';
import { api, buildQuery, formatINR } from '../../lib/api';
import { useMetaCategories } from '../../hooks/useMetaCategories';
import { Campaign, CreatorProfile } from '../../types';
import { CreatorCard } from '../../components/cards/CreatorCard';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  Skeleton,
  useToast,
} from '../../components/ui';

export function BrandCreatorsPage() {
  const toast = useToast();
  const metaQ = useMetaCategories();

  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [niche, setNiche] = useState('');
  const [platform, setPlatform] = useState('');
  const [language, setLanguage] = useState('');
  const [minFollowers, setMinFollowers] = useState('');
  const [maxFollowers, setMaxFollowers] = useState('');
  const [minViews, setMinViews] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [minEngagement, setMinEngagement] = useState('');
  const [campaignId, setCampaignId] = useState('');
  const [sort, setSort] = useState('followers');
  const [page, setPage] = useState(1);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [aiQuery, setAiQuery] = useState('');
  const [aiResult, setAiResult] = useState<any | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const myCampaignsQ = useQuery({
    queryKey: ['brand-campaigns', ''],
    queryFn: () => api<{ items: Campaign[] }>('/campaigns/mine'),
  });

  const creatorsQ = useQuery({
    queryKey: [
      'brand-creators',
      q,
      city,
      state,
      niche,
      platform,
      language,
      minFollowers,
      maxFollowers,
      minViews,
      maxBudget,
      minEngagement,
      campaignId,
      sort,
      page,
    ],
    queryFn: () =>
      api<{ items: CreatorProfile[]; total: number; page: number; page_size: number }>(
        `/creators${buildQuery({
          q,
          city,
          state,
          niche,
          platform,
          language,
          min_followers: minFollowers,
          max_followers: maxFollowers,
          min_views: minViews,
          max_budget: maxBudget,
          min_engagement: minEngagement,
          campaign_id: campaignId,
          sort,
          page,
          page_size: 9,
        })}`
      ),
  });

  const runAiMatch = async () => {
    if (!aiQuery.trim()) {
      toast.push('Enter a natural-language creator query first.', 'info');
      return;
    }
    setAiBusy(true);
    try {
      const res = await api('/ai/match-creators', 'POST', {
        query: aiQuery,
        campaign_id: campaignId ? Number(campaignId) : null,
      });
      setAiResult(res);
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setAiBusy(false);
    }
  };

  const niches = ['', ...(metaQ.data?.niches ?? ['Food', 'Fashion', 'Fitness', 'Travel', 'Lifestyle', 'Beauty', 'Music & Entertainment', 'Tech & Gadgets'])];
  const languages = ['', ...(metaQ.data?.languages ?? ['Hindi', 'Marathi', 'English', 'Hinglish'])];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Creator Discovery</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Find Regional Creators</h1>
      </div>

      {/* AI Natural Language Creator Matching */}
      <Card className="space-y-3 border-primary/30">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <Sparkles className="w-4 h-4 text-accent" /> AI Creator Matching Assistant
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <Input
              placeholder='e.g. "Find food creators in Nagpur under ₹6000 on Instagram"'
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
            />
          </div>
          <Button disabled={aiBusy} onClick={runAiMatch}>
            {aiBusy ? 'Matching…' : 'Match with AI'}
          </Button>
        </div>
        {aiResult && (
          <div className="p-3 rounded-xl bg-base border border-white/10 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-accent">{aiResult.message}</span>
              <Badge tone="warning">{aiResult.mode === 'live' ? 'Live AI' : 'Demo Mode'}</Badge>
            </div>
            {aiResult.matches?.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-2 pt-1">
                {aiResult.matches.map((m: any) => (
                  <Link
                    key={m.creator_user_id}
                    to={`/brand/creators/${m.creator_user_id}`}
                    className="p-2.5 rounded-xl bg-surface border border-white/10 hover:border-accent/50 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-ink">{m.display_name}</p>
                      <p className="text-muted">
                        {m.niche} · {m.city} · {formatINR(m.starting_budget)}
                      </p>
                    </div>
                    <Badge tone="success">{m.match.score}% Match</Badge>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Filters */}
      <Card className="space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <Input label="Search" placeholder="Name, niche, city..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          <Input label="City" placeholder="e.g. Nagpur, Pune" value={city} onChange={(e) => { setCity(e.target.value); setPage(1); }} />
          <Select
            label="Niche"
            value={niche}
            onChange={(e) => { setNiche(e.target.value); setPage(1); }}
            options={niches.map((n) => ({ value: n, label: n || 'All niches' }))}
          />
          <Select
            label="Match against campaign"
            value={campaignId}
            onChange={(e) => {
              setCampaignId(e.target.value);
              if (e.target.value) setSort('best_match');
              setPage(1);
            }}
            options={[
              { value: '', label: 'None selected' },
              ...(myCampaignsQ.data?.items ?? []).map((c) => ({ value: String(c.id), label: c.title })),
            ]}
          />
          <Select
            label="Platform"
            value={platform}
            onChange={(e) => { setPlatform(e.target.value); setPage(1); }}
            options={[
              { value: '', label: 'All platforms' },
              { value: 'instagram', label: 'Instagram' },
              { value: 'youtube', label: 'YouTube' },
              { value: 'both', label: 'Both' },
            ]}
          />
          <Select
            label="Language"
            value={language}
            onChange={(e) => { setLanguage(e.target.value); setPage(1); }}
            options={languages.map((l) => ({ value: l, label: l || 'All languages' }))}
          />
          <Input label="Max budget ₹" type="number" min={0} value={maxBudget} onChange={(e) => { setMaxBudget(e.target.value); setPage(1); }} />
          <Select
            label="Sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            options={[
              { value: 'followers', label: 'Followers' },
              { value: 'engagement', label: 'Engagement Rate' },
              { value: 'views', label: 'Avg Views' },
              { value: 'budget', label: 'Starting Budget' },
              ...(campaignId ? [{ value: 'best_match', label: 'Best Campaign Match' }] : []),
            ]}
          />
        </div>

        <div className="flex items-center justify-between pt-1">
          <Button type="button" size="sm" variant="ghost" onClick={() => setShowMoreFilters(!showMoreFilters)}>
            <SlidersHorizontal className="w-3.5 h-3.5" /> {showMoreFilters ? 'Hide Advanced Filters' : 'More Filters (Followers, Views, State, ER)'}
          </Button>
          {(q || city || state || niche || platform || language || minFollowers || maxFollowers || minViews || maxBudget || minEngagement) && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setQ('');
                setCity('');
                setState('');
                setNiche('');
                setPlatform('');
                setLanguage('');
                setMinFollowers('');
                setMaxFollowers('');
                setMinViews('');
                setMaxBudget('');
                setMinEngagement('');
                setPage(1);
              }}
            >
              Reset All
            </Button>
          )}
        </div>

        {showMoreFilters && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-white/10">
            <Input label="State" placeholder="Maharashtra" value={state} onChange={(e) => { setState(e.target.value); setPage(1); }} />
            <Input label="Min followers" type="number" min={0} value={minFollowers} onChange={(e) => { setMinFollowers(e.target.value); setPage(1); }} />
            <Input label="Max followers" type="number" min={0} value={maxFollowers} onChange={(e) => { setMaxFollowers(e.target.value); setPage(1); }} />
            <Input label="Min avg views" type="number" min={0} value={minViews} onChange={(e) => { setMinViews(e.target.value); setPage(1); }} />
            <Input label="Min engagement %" type="number" step="0.1" min={0} value={minEngagement} onChange={(e) => { setMinEngagement(e.target.value); setPage(1); }} />
          </div>
        )}
      </Card>

      {creatorsQ.isPending ? (
        <div className="grid md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : creatorsQ.isError ? (
        <ErrorState message={(creatorsQ.error as Error).message} onRetry={() => creatorsQ.refetch()} />
      ) : !creatorsQ.data?.items.length ? (
        <EmptyState title="No creators found" description="Adjust your filters to see matching creators." />
      ) : (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {creatorsQ.data.items.map((cr) => (
              <CreatorCard
                key={cr.id}
                creator={cr}
                showMatch
                footer={
                  <Link to={`/brand/creators/${cr.user_id}${campaignId ? `?campaign_id=${campaignId}` : ''}`}>
                    <Button size="sm" className="w-full">
                      View Profile & Invite
                    </Button>
                  </Link>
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
