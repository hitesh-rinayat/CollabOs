import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, ExternalLink, Send, Sparkles } from 'lucide-react';
import { api, buildQuery, formatCompactNumber, formatINR } from '../../lib/api';
import { resolveCreatorImage } from '../../config/images';
import { Application, Campaign, Collaboration, CreatorProfile } from '../../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ImageWithFallback,
  Input,
  MatchBadge,
  Modal,
  Pagination,
  SampleDataBadge,
  Select,
  SelfReportedBadge,
  Skeleton,
  StatusPill,
  Textarea,
  useToast,
} from '../../components/ui';

export function BrandCreatorsPage() {
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [niche, setNiche] = useState('');
  const [platform, setPlatform] = useState('');
  const [language, setLanguage] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [minEngagement, setMinEngagement] = useState('');
  const [campaignId, setCampaignId] = useState('');
  const [sort, setSort] = useState('followers');
  const [page, setPage] = useState(1);

  const [aiQuery, setAiQuery] = useState('');
  const [aiResult, setAiResult] = useState<any | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const myCampaignsQ = useQuery({
    queryKey: ['brand-campaigns', ''],
    queryFn: () => api<{ items: Campaign[] }>('/campaigns/mine'),
  });

  const creatorsQ = useQuery({
    queryKey: ['brand-creators', q, city, niche, platform, language, maxBudget, minEngagement, campaignId, sort, page],
    queryFn: () =>
      api<{ items: CreatorProfile[]; total: number; page: number; page_size: number }>(
        `/creators${buildQuery({
          q,
          city,
          niche,
          platform,
          language,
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
    if (!aiQuery.trim()) return;
    setAiBusy(true);
    try {
      const res = await api('/ai/match-creators', 'POST', {
        query: aiQuery,
        campaign_id: campaignId ? Number(campaignId) : null,
      });
      setAiResult(res);
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Creator Discovery</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Find Regional Creators</h1>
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
            <div className="flex items-center justify-between">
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
      <Card className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <Input label="Search" placeholder="Name, niche, city..." value={q} onChange={(e) => setQ(e.target.value)} />
        <Input label="City" placeholder="e.g. Nagpur, Pune" value={city} onChange={(e) => setCity(e.target.value)} />
        <Select
          label="Niche"
          value={niche}
          onChange={(e) => setNiche(e.target.value)}
          options={['', 'Food', 'Fashion', 'Fitness', 'Travel', 'Lifestyle', 'Beauty', 'Music & Entertainment', 'Tech & Gadgets'].map(
            (n) => ({ value: n, label: n || 'All niches' })
          )}
        />
        <Select
          label="Match against campaign"
          value={campaignId}
          onChange={(e) => {
            setCampaignId(e.target.value);
            if (e.target.value) setSort('best_match');
          }}
          options={[
            { value: '', label: 'None selected' },
            ...(myCampaignsQ.data?.items ?? []).map((c) => ({ value: String(c.id), label: c.title })),
          ]}
        />
        <Select
          label="Platform"
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
          options={[
            { value: '', label: 'All platforms' },
            { value: 'instagram', label: 'Instagram' },
            { value: 'youtube', label: 'YouTube' },
            { value: 'both', label: 'Both' },
          ]}
        />
        <Input label="Language" placeholder="Hindi, Marathi..." value={language} onChange={(e) => setLanguage(e.target.value)} />
        <Input label="Max budget ₹" type="number" min={0} value={maxBudget} onChange={(e) => setMaxBudget(e.target.value)} />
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
      </Card>

      {creatorsQ.isPending ? (
        <div className="grid md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : !creatorsQ.data?.items.length ? (
        <EmptyState title="No creators found" description="Adjust your filters to see matching creators." />
      ) : (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {creatorsQ.data.items.map((cr) => {
              const img = resolveCreatorImage(cr.avatar_url, cr.niche);
              return (
                <Card key={cr.id} className="flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <ImageWithFallback src={img.src} alt={cr.display_name} className="w-14 h-14 rounded-2xl shrink-0" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-bold text-ink truncate">{cr.display_name}</h3>
                          {cr.is_sample && <SampleDataBadge />}
                        </div>
                        <p className="text-xs text-muted">
                          {cr.niche} · {cr.city}
                        </p>
                      </div>
                    </div>
                    {cr.match && <MatchBadge match={cr.match} />}
                    <p className="text-xs text-muted line-clamp-2">{cr.bio}</p>
                    <div className="grid grid-cols-3 gap-2 text-center bg-base/70 p-2 rounded-xl text-xs">
                      <div>
                        <p className="text-[10px] text-muted">Followers</p>
                        <p className="font-bold">{formatCompactNumber(cr.followers)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted">Avg Views</p>
                        <p className="font-bold">{formatCompactNumber(cr.avg_views)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted">Eng. Rate</p>
                        <p className="font-bold text-accent">{cr.engagement_rate}%</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <SelfReportedBadge />
                      <span className="text-muted">From {formatINR(cr.starting_budget)}</span>
                    </div>
                  </div>
                  <Link to={`/brand/creators/${cr.user_id}${campaignId ? `?campaign_id=${campaignId}` : ''}`}>
                    <Button size="sm" className="w-full">
                      View Profile & Invite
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

export function BrandCreatorDetailPage() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const toast = useToast();
  const qc = useQueryClient();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [campaignId, setCampaignId] = useState(sp.get('campaign_id') || '');
  const [offeredAmount, setOfferedAmount] = useState('5000');
  const [inviteMessage, setInviteMessage] = useState('');

  const creatorQ = useQuery({
    queryKey: ['brand-creator-detail', id, sp.get('campaign_id')],
    queryFn: () =>
      api<CreatorProfile>(`/creators/${id}${sp.get('campaign_id') ? `?campaign_id=${sp.get('campaign_id')}` : ''}`),
  });

  const myCampaignsQ = useQuery({
    queryKey: ['brand-campaigns', 'published'],
    queryFn: () => api<{ items: Campaign[] }>('/campaigns/mine?status=published'),
  });

  const saveShortlist = async () => {
    if (!creatorQ.data) return;
    await api('/shortlist', 'POST', { creator_id: creatorQ.data.user_id, note: 'Saved from profile' });
    qc.invalidateQueries({ queryKey: ['shortlist'] });
    toast.push('Creator saved to your shortlist.', 'success');
  };

  const sendInvite = async () => {
    if (!creatorQ.data || !campaignId) {
      toast.push('Select a published campaign first.', 'error');
      return;
    }
    try {
      await api('/invitations', 'POST', {
        campaign_id: Number(campaignId),
        creator_id: creatorQ.data.user_id,
        offered_amount: Number(offeredAmount) || 0,
        message: inviteMessage,
      });
      setInviteOpen(false);
      setInviteMessage('');
      toast.push('Invitation sent to creator!', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  if (creatorQ.isPending) return <Skeleton className="h-72" />;
  const cr = creatorQ.data;
  if (!cr) return <p className="text-danger">Creator not found.</p>;
  const img = resolveCreatorImage(cr.avatar_url, cr.niche);

  return (
    <div className="max-w-4xl space-y-6">
      <Card className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <ImageWithFallback src={img.src} alt={cr.display_name} className="w-20 h-20 rounded-2xl shrink-0" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold">{cr.display_name}</h1>
                {cr.is_sample && <SampleDataBadge />}
                <SelfReportedBadge />
              </div>
              <p className="text-sm text-muted">
                {cr.niche} · {cr.city}, {cr.state}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {cr.languages.map((l) => (
                  <Badge key={l}>{l}</Badge>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={saveShortlist}>
              <Bookmark className="w-4 h-4" /> Save to Shortlist
            </Button>
            <Button
              onClick={() => {
                if (!campaignId && myCampaignsQ.data?.items?.[0]) {
                  setCampaignId(String(myCampaignsQ.data.items[0].id));
                }
                setInviteOpen(true);
              }}
            >
              <Send className="w-4 h-4" /> Send Invitation
            </Button>
          </div>
        </div>

        {cr.match && <MatchBadge match={cr.match} />}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-base/70 p-4 rounded-2xl border border-white/5 text-center">
          <div>
            <p className="text-xs text-muted">Followers</p>
            <p className="text-lg font-extrabold">{formatCompactNumber(cr.followers)}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Avg Views</p>
            <p className="text-lg font-extrabold">{formatCompactNumber(cr.avg_views)}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Engagement Rate</p>
            <p className="text-lg font-extrabold text-accent">{cr.engagement_rate}%</p>
          </div>
          <div>
            <p className="text-xs text-muted">Starting Rate</p>
            <p className="text-lg font-extrabold text-success">{formatINR(cr.starting_budget)}</p>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <h2 className="font-bold">About Creator</h2>
          <p className="text-muted">{cr.bio || 'No bio provided.'}</p>
          {cr.collab_preferences && (
            <p className="text-xs text-accent">Preferences: {cr.collab_preferences}</p>
          )}
        </div>

        {cr.portfolio_links?.length > 0 && (
          <div className="space-y-2">
            <h2 className="font-bold text-sm">Portfolio Links</h2>
            <div className="flex flex-wrap gap-2">
              {cr.portfolio_links.map((link, i) => (
                <a
                  key={i}
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-base border border-white/10 text-xs text-accent hover:border-accent"
                >
                  Portfolio #{i + 1} <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title={`Invite ${cr.display_name}`}>
        <Select
          label="Select published campaign"
          value={campaignId}
          onChange={(e) => setCampaignId(e.target.value)}
          options={(myCampaignsQ.data?.items ?? []).map((c) => ({ value: String(c.id), label: c.title }))}
        />
        <Input label="Offered amount ₹" type="number" value={offeredAmount} onChange={(e) => setOfferedAmount(e.target.value)} />
        <Textarea
          label="Invitation message"
          value={inviteMessage}
          onChange={(e) => setInviteMessage(e.target.value)}
          placeholder="Tell the creator why you think they are a great fit..."
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setInviteOpen(false)}>
            Cancel
          </Button>
          <Button onClick={sendInvite}>Send Invitation</Button>
        </div>
      </Modal>
    </div>
  );
}

export function BrandShortlistPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({
    queryKey: ['shortlist'],
    queryFn: () => api<{ items: CreatorProfile[] }>('/shortlist'),
  });

  const remove = async (creatorId: number) => {
    await api(`/shortlist?creator_id=${creatorId}`, 'DELETE');
    qc.invalidateQueries({ queryKey: ['shortlist'] });
    toast.push('Removed from shortlist.', 'info');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Saved Creators</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Your Shortlist</h1>
      </div>
      {q.isPending ? (
        <Skeleton className="h-48" />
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
                  <h3 className="font-bold">{cr.display_name}</h3>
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

export function BrandApplicationsPage() {
  const q = useQuery({
    queryKey: ['brand-all-applications'],
    queryFn: () => api<{ items: Application[] }>('/applications/brand'),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Inbound Pitches</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Campaign Applications</h1>
      </div>

      {q.isPending ? (
        <Skeleton className="h-56" />
      ) : !q.data?.items?.length ? (
        <EmptyState title="No applications received yet" description="Publish a campaign so regional creators can apply." />
      ) : (
        <div className="space-y-4">
          {q.data.items.map((a) => (
            <Card key={a.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-ink">{a.creator?.display_name}</span>
                  <StatusPill status={a.status} />
                  {a.is_sample && <SampleDataBadge />}
                </div>
                <p className="text-xs text-accent font-semibold">Campaign: {a.campaign?.title}</p>
                <p className="text-xs text-muted line-clamp-2">{a.content_concept}</p>
                <MatchBadge match={a.match} />
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <p className="text-xs text-muted">Proposed</p>
                  <p className="font-bold text-success">{formatINR(a.proposed_price)}</p>
                </div>
                <Link to={a.collaboration_id ? `/brand/collaborations/${a.collaboration_id}` : `/brand/campaigns/${a.campaign_id}`}>
                  <Button size="sm">{a.collaboration_id ? 'Open Room' : 'Review in Campaign'}</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function BrandCollaborationsPage() {
  const q = useQuery({
    queryKey: ['collaborations'],
    queryFn: () => api<{ items: Collaboration[] }>('/collaborations'),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Active Workspaces</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Collaborations</h1>
      </div>

      {q.isPending ? (
        <Skeleton className="h-56" />
      ) : !q.data?.items?.length ? (
        <EmptyState
          title="No collaborations yet"
          description="Accept a creator application to open a shared collaboration workspace."
          action={
            <Link to="/brand/applications">
              <Button>Review Applications</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {q.data.items.map((col) => (
            <Card key={col.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusPill status={col.status} />
                    {col.is_sample && <SampleDataBadge />}
                  </div>
                  <h3 className="font-bold text-lg mt-1.5">{col.campaign?.title}</h3>
                  <p className="text-xs text-muted">Creator: {col.creator?.display_name}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted">Agreed</p>
                  <p className="font-bold text-success">{formatINR(col.agreed_amount)}</p>
                </div>
              </div>
              <p className="text-xs text-muted">{col.deliverables_summary}</p>
              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <StatusPill status={col.payment_summary.status} />
                <Link to={`/brand/collaborations/${col.id}`}>
                  <Button size="sm">Open Workspace</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function BrandMessagesPage() {
  const q = useQuery({
    queryKey: ['collaborations'],
    queryFn: () => api<{ items: Collaboration[] }>('/collaborations'),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Communication</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Collaboration Message Threads</h1>
      </div>
      {!q.data?.items?.length ? (
        <EmptyState title="No active threads" description="Messages are organized inside each collaboration workspace." />
      ) : (
        <div className="space-y-3">
          {q.data.items.map((col) => (
            <Card key={col.id} className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold">{col.campaign?.title}</h3>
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
