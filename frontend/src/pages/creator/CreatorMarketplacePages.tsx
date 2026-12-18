import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, BookmarkCheck, Calendar, MapPin, MessageSquare } from 'lucide-react';
import { api, buildQuery, formatDate, formatINR } from '../../lib/api';
import { resolveCampaignImage } from '../../config/images';
import { useAuth } from '../../lib/auth';
import { Application, Campaign, Collaboration } from '../../types';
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

export function CreatorCampaignsPage() {
  const qc = useQueryClient();
  const toast = useToast();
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
    if (savedIds.has(campId)) {
      await api(`/saved-campaigns?campaign_id=${campId}`, 'DELETE');
      toast.push('Removed from saved campaigns.', 'info');
    } else {
      await api('/saved-campaigns', 'POST', { campaign_id: campId });
      toast.push('Campaign saved!', 'success');
    }
    qc.invalidateQueries({ queryKey: ['saved-campaigns'] });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Campaign Marketplace</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Discover Campaigns</h1>
      </div>

      <Card className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <Input label="Search" placeholder="Title, brand, city..." value={q} onChange={(e) => setQ(e.target.value)} />
        <Input label="City" placeholder="Nagpur, Pune..." value={city} onChange={(e) => setCity(e.target.value)} />
        <Select
          label="Niche"
          value={niche}
          onChange={(e) => setNiche(e.target.value)}
          options={['', 'Food', 'Fashion', 'Fitness', 'Travel', 'Lifestyle', 'Beauty', 'Music & Entertainment'].map((n) => ({
            value: n,
            label: n || 'All niches',
          }))}
        />
        <Select
          label="Compensation"
          value={comp}
          onChange={(e) => setComp(e.target.value)}
          options={[
            { value: '', label: 'All types' },
            { value: 'fixed', label: 'Fixed' },
            { value: 'range', label: 'Range' },
            { value: 'paid_plus_product', label: 'Paid + Product' },
            { value: 'product', label: 'Product' },
            { value: 'negotiable', label: 'Negotiable' },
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
      ) : !campaignsQ.data?.items?.length ? (
        <EmptyState title="No campaigns match these filters" description="Try broadening your city or niche filters." />
      ) : (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {campaignsQ.data.items.map((c) => {
              const img = resolveCampaignImage(c.cover_image_key, c.industry);
              const isSaved = savedIds.has(c.id);
              return (
                <Card key={c.id} className="p-0 overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="relative">
                      <ImageWithFallback src={img.src} alt={img.alt} className="w-full h-40" />
                      <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap">
                        {c.is_sample && <SampleDataBadge />}
                        <Badge tone="primary">{c.preferred_niche}</Badge>
                        {c.application_status && <StatusPill status={c.application_status} />}
                      </div>
                      <button
                        type="button"
                        aria-label={isSaved ? 'Remove saved campaign' : 'Save campaign'}
                        onClick={() => toggleSave(c.id)}
                        className="absolute top-3 right-3 w-9 h-9 rounded-full bg-base/80 border border-white/15 flex items-center justify-center text-ink hover:text-accent"
                      >
                        {isSaved ? <BookmarkCheck className="w-4 h-4 text-accent" /> : <Bookmark className="w-4 h-4" />}
                      </button>
                    </div>
                    <div className="p-5 space-y-2.5">
                      <p className="text-xs font-semibold text-accent">{c.brand_name}</p>
                      <h3 className="font-bold text-base text-ink">{c.title}</h3>
                      <p className="text-xs text-muted line-clamp-2">{c.description}</p>
                      <MatchBadge match={c.match} />
                      <div className="flex flex-wrap gap-3 text-xs text-muted">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {c.city}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> Due {formatDate(c.application_deadline)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="px-5 pb-5 pt-3 border-t border-white/10 flex items-center justify-between">
                    <span className="text-sm font-bold text-success">{formatINR(c.budget_max)}</span>
                    <Link to={`/creator/campaigns/${c.id}`}>
                      <Button size="sm">{c.application_status ? 'View Application' : 'View & Apply'}</Button>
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

export function CreatorCampaignDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const toast = useToast();

  const [applyOpen, setApplyOpen] = useState(false);
  const [proposedPrice, setProposedPrice] = useState('5000');
  const [contentConcept, setContentConcept] = useState('');
  const [proposedDeliverables, setProposedDeliverables] = useState('');
  const [expectedTimeline, setExpectedTimeline] = useState('5 days');
  const [portfolioLinks, setPortfolioLinks] = useState('');
  const [busy, setBusy] = useState(false);

  const q = useQuery({
    queryKey: ['creator-campaign-detail', id],
    queryFn: () => api<Campaign>(`/campaigns/${id}`),
  });

  useEffect(() => {
    if (q.data) {
      setProposedPrice(String(q.data.budget_max || q.data.budget_min || 5000));
      setProposedDeliverables(
        q.data.deliverables.map((d) => `${d.quantity}x ${d.type.replace('_', ' ')}`).join(', ') || '1 IG Reel'
      );
    }
  }, [q.data]);

  const submitApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/campaigns/${id}/apply`, 'POST', {
        proposed_price: Number(proposedPrice) || 0,
        content_concept: contentConcept,
        proposed_deliverables: proposedDeliverables,
        expected_timeline: expectedTimeline,
        portfolio_links: portfolioLinks
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean),
      });
      setApplyOpen(false);
      qc.invalidateQueries({ queryKey: ['creator-campaign-detail', id] });
      qc.invalidateQueries({ queryKey: ['creator-applications'] });
      toast.push('Application submitted!', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async () => {
    if (!q.data?.application_id) return;
    await api(`/applications/${q.data.application_id}/withdraw`, 'POST');
    qc.invalidateQueries({ queryKey: ['creator-campaign-detail', id] });
    toast.push('Application withdrawn.', 'info');
  };

  if (q.isPending) return <Skeleton className="h-72" />;
  const c = q.data;
  if (!c) return <p className="text-danger">Campaign not found.</p>;
  const img = resolveCampaignImage(c.cover_image_key, c.industry);

  return (
    <div className="max-w-4xl space-y-6">
      <Card className="p-0 overflow-hidden">
        <ImageWithFallback src={img.src} alt={img.alt} className="w-full h-56" />
        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={c.status} />
            {c.is_sample && <SampleDataBadge />}
            <Badge tone="accent">{c.preferred_niche}</Badge>
            {c.application_status && <StatusPill status={c.application_status} />}
          </div>
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-accent">{c.brand_name}</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold">{c.title}</h1>
              <p className="text-xs text-muted mt-1">
                {c.city}, {c.state} · Platform: {c.platform} · Language: {c.language}
              </p>
            </div>
            <div className="text-left md:text-right">
              <p className="text-xs text-muted">Budget ({c.compensation_type.replace(/_/g, ' ')})</p>
              <p className="text-2xl font-extrabold text-success">
                {c.budget_max > 0 ? `${formatINR(c.budget_min)} – ${formatINR(c.budget_max)}` : 'Product Exchange'}
              </p>
            </div>
          </div>

          <MatchBadge match={c.match} />

          <p className="text-sm text-ink leading-relaxed">{c.description}</p>

          <div className="grid sm:grid-cols-2 gap-3 text-xs text-muted p-4 rounded-2xl bg-base border border-white/10">
            <p>Product / Service: {c.product_service || '—'}</p>
            <p>Target Audience: {c.target_audience || '—'}</p>
            <p>Application Deadline: {formatDate(c.application_deadline)}</p>
            <p>Submission Deadline: {formatDate(c.submission_deadline)}</p>
            <p>Publication Deadline: {formatDate(c.publication_deadline)}</p>
            <p>Min Followers: {c.min_followers.toLocaleString('en-IN')} · Min ER: {c.min_engagement_rate}%</p>
          </div>

          <div>
            <h2 className="text-sm font-bold mb-2">Expected Deliverables</h2>
            <ul className="list-disc pl-5 text-sm text-muted space-y-1">
              {c.deliverables.map((d, i) => (
                <li key={i}>
                  {d.quantity}x {d.type.replace('_', ' ')} — {d.description}
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-wrap gap-3">
            {!c.application_status && c.status === 'published' && (
              <Button onClick={() => setApplyOpen(true)}>Apply to Campaign</Button>
            )}
            {c.application_status && ['applied', 'shortlisted', 'negotiating'].includes(c.application_status) && (
              <>
                <Link to="/creator/applications">
                  <Button variant="secondary">Manage Application / Negotiate</Button>
                </Link>
                <Button variant="ghost" onClick={withdraw}>
                  Withdraw Application
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title={`Apply to ${c.title}`}>
        <form onSubmit={submitApply} className="space-y-4">
          <Input
            label="Proposed fee ₹"
            type="number"
            min={0}
            required
            value={proposedPrice}
            onChange={(e) => setProposedPrice(e.target.value)}
          />
          <Textarea
            label="Content concept & opening hook"
            required
            value={contentConcept}
            onChange={(e) => setContentConcept(e.target.value)}
            placeholder="Pitch your creative angle, 3-second hook, and local story..."
          />
          <Input
            label="Proposed deliverables"
            required
            value={proposedDeliverables}
            onChange={(e) => setProposedDeliverables(e.target.value)}
          />
          <Input
            label="Expected turnaround timeline"
            required
            value={expectedTimeline}
            onChange={(e) => setExpectedTimeline(e.target.value)}
          />
          <Input
            label="Portfolio links (comma separated https:// URLs)"
            value={portfolioLinks}
            onChange={(e) => setPortfolioLinks(e.target.value)}
            placeholder="https://instagram.com/reel/..."
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Submitting…' : 'Submit Proposal'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CreatorApplicationsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [negotiateApp, setNegotiateApp] = useState<Application | null>(null);
  const [amount, setAmount] = useState('');
  const [terms, setTerms] = useState('');
  const [message, setMessage] = useState('');

  const q = useQuery({
    queryKey: ['creator-applications'],
    queryFn: () => api<{ items: Application[] }>('/applications/mine'),
  });

  const proposalsQ = useQuery({
    queryKey: ['proposals', negotiateApp?.id],
    queryFn: () => api<{ items: any[] }>(`/applications/${negotiateApp?.id}/proposals`),
    enabled: Boolean(negotiateApp),
  });

  const withdraw = async (appId: number) => {
    await api(`/applications/${appId}/withdraw`, 'POST');
    qc.invalidateQueries({ queryKey: ['creator-applications'] });
    toast.push('Application withdrawn.', 'info');
  };

  const respondProposal = async (propId: number, action: 'accept' | 'decline') => {
    try {
      await api(`/proposals/${propId}/${action}`, 'POST');
      qc.invalidateQueries({ queryKey: ['proposals', negotiateApp?.id] });
      qc.invalidateQueries({ queryKey: ['creator-applications'] });
      toast.push(`Proposal ${action}ed.`, 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const sendCounter = async () => {
    if (!negotiateApp) return;
    try {
      await api(`/applications/${negotiateApp.id}/proposals`, 'POST', {
        amount: Number(amount),
        terms,
        message,
      });
      setMessage('');
      qc.invalidateQueries({ queryKey: ['proposals', negotiateApp.id] });
      toast.push('Proposal sent to brand!', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Applications & Negotiation</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Your Applications</h1>
      </div>

      {q.isPending ? (
        <Skeleton className="h-52" />
      ) : !q.data?.items?.length ? (
        <EmptyState
          title="No applications yet"
          description="Browse open campaigns and submit your first pitch."
          action={
            <Link to="/creator/campaigns">
              <Button>Discover Campaigns</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {q.data.items.map((a) => (
            <Card key={a.id} className="space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-lg">{a.campaign?.title}</h3>
                    <StatusPill status={a.status} />
                    {a.is_sample && <SampleDataBadge />}
                  </div>
                  <p className="text-xs text-muted">
                    {a.campaign?.brand_name} · Proposed {formatINR(a.proposed_price)} · {a.expected_timeline}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {a.collaboration_id ? (
                    <Link to={`/creator/collaborations/${a.collaboration_id}`}>
                      <Button size="sm">Open Collaboration Room</Button>
                    </Link>
                  ) : (
                    <>
                      {['applied', 'shortlisted', 'negotiating'].includes(a.status) && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setNegotiateApp(a);
                              setAmount(String(a.proposed_price));
                              setTerms(a.proposed_deliverables);
                            }}
                          >
                            <MessageSquare className="w-4 h-4" /> Negotiation Thread
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => withdraw(a.id)}>
                            Withdraw
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
              {a.rejection_reason && (
                <p className="text-xs text-danger bg-danger/10 p-2.5 rounded-xl">Feedback: {a.rejection_reason}</p>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(negotiateApp)} onClose={() => setNegotiateApp(null)} title="Negotiation History">
        <div className="space-y-3 max-h-60 overflow-y-auto">
          {(proposalsQ.data?.items ?? []).map((p) => (
            <div key={p.id} className="p-3 rounded-xl bg-base border border-white/10 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold capitalize text-accent">{p.author_role} offer</span>
                <StatusPill status={p.status} />
              </div>
              <p className="font-bold text-sm text-ink">{formatINR(p.amount)}</p>
              <p className="text-muted">Terms: {p.terms}</p>
              <p className="text-ink">{p.message}</p>
              {p.author_role === 'brand' && (p.status === 'proposed' || p.status === 'countered') && (
                <div className="flex gap-2 pt-1">
                  <Button size="sm" onClick={() => respondProposal(p.id, 'accept')}>
                    Accept Terms
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => respondProposal(p.id, 'decline')}>
                    Decline
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="space-y-3 pt-2 border-t border-white/10">
          <Input label="Counter amount ₹" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Input label="Deliverables / terms" value={terms} onChange={(e) => setTerms(e.target.value)} />
          <Textarea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} />
          <Button className="w-full" onClick={sendCounter}>
            Send Counter-Offer
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function CreatorInvitationsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({
    queryKey: ['creator-invitations'],
    queryFn: () => api<{ items: any[] }>('/invitations/mine'),
  });

  const respond = async (id: number, action: 'accept' | 'decline') => {
    await api(`/invitations/${id}/${action}`, 'POST');
    qc.invalidateQueries({ queryKey: ['creator-invitations'] });
    qc.invalidateQueries({ queryKey: ['creator-applications'] });
    toast.push(`Invitation ${action}ed.`, action === 'accept' ? 'success' : 'info');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Direct Outreach</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Brand Invitations</h1>
      </div>
      {q.isPending ? (
        <Skeleton className="h-48" />
      ) : !q.data?.items?.length ? (
        <EmptyState title="No invitations yet" description="Brands discovering your profile can send campaign invitations here." />
      ) : (
        <div className="space-y-4">
          {q.data.items.map((inv) => (
            <Card key={inv.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg">{inv.campaign_title}</h3>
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

export function CreatorCollaborationsPage() {
  const q = useQuery({
    queryKey: ['collaborations'],
    queryFn: () => api<{ items: Collaboration[] }>('/collaborations'),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Active Work</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Your Collaborations</h1>
      </div>
      {q.isPending ? (
        <Skeleton className="h-52" />
      ) : !q.data?.items?.length ? (
        <EmptyState
          title="No collaborations yet"
          description="Once a brand accepts your application, your shared collaboration room appears here."
          action={
            <Link to="/creator/campaigns">
              <Button>Discover Campaigns</Button>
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
                  <p className="text-xs text-muted">Brand: {col.brand?.business_name}</p>
                </div>
                <span className="font-bold text-success">{formatINR(col.agreed_amount)}</span>
              </div>
              <p className="text-xs text-muted">{col.deliverables_summary}</p>
              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <StatusPill status={col.payment_summary.status} />
                <Link to={`/creator/collaborations/${col.id}`}>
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

export function CreatorPortfolioPage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const p = user?.profile || {};

  const [displayName, setDisplayName] = useState(p.display_name || '');
  const [niche, setNiche] = useState(p.niche || 'Food');
  const [city, setCity] = useState(user?.city || 'Nagpur');
  const [state, setState] = useState(user?.state || 'Maharashtra');
  const [instagramUrl, setInstagramUrl] = useState(p.instagram_url || '');
  const [youtubeUrl, setYoutubeUrl] = useState(p.youtube_url || '');
  const [followers, setFollowers] = useState(String(p.followers ?? 0));
  const [avgViews, setAvgViews] = useState(String(p.avg_views ?? 0));
  const [engagementRate, setEngagementRate] = useState(String(p.engagement_rate ?? 0));
  const [startingBudget, setStartingBudget] = useState(p.starting_budget ? String(p.starting_budget) : '');
  const [languages, setLanguages] = useState((p.languages || []).join(', '));
  const [portfolioLinks, setPortfolioLinks] = useState((p.portfolio_links || []).join(', '));
  const [collabPreferences, setCollabPreferences] = useState(p.collab_preferences || '');
  const [bio, setBio] = useState(p.bio || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/creators/me', 'PUT', {
        display_name: displayName,
        niche,
        city,
        state,
        instagram_url: instagramUrl,
        youtube_url: youtubeUrl,
        followers: Number(followers) || 0,
        avg_views: Number(avgViews) || 0,
        engagement_rate: Number(engagementRate) || 0,
        starting_budget: startingBudget ? Number(startingBudget) : null,
        languages: languages
          .split(',')
          .map((x: string) => x.trim())
          .filter(Boolean),
        portfolio_links: portfolioLinks
          .split(',')
          .map((x: string) => x.trim())
          .filter(Boolean),
        collab_preferences: collabPreferences,
        bio,
      });
      await refreshUser();
      toast.push('Creator portfolio updated!', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Public Profile & Portfolio</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Creator Portfolio</h1>
        </div>
        <SelfReportedBadge />
      </div>

      <Card>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Display name" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            <Select
              label="Primary niche"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              options={['Food', 'Fashion', 'Fitness', 'Travel', 'Lifestyle', 'Beauty', 'Music & Entertainment', 'Tech & Gadgets']}
            />
            <Input label="City" required value={city} onChange={(e) => setCity(e.target.value)} />
            <Input label="State" required value={state} onChange={(e) => setState(e.target.value)} />
            <Input label="Instagram URL" value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} />
            <Input label="YouTube URL" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} />
            <Input label="Followers (self-reported)" type="number" min={0} value={followers} onChange={(e) => setFollowers(e.target.value)} />
            <Input label="Avg views (self-reported)" type="number" min={0} value={avgViews} onChange={(e) => setAvgViews(e.target.value)} />
            <Input label="Engagement rate % (self-reported)" type="number" step="0.1" min={0} value={engagementRate} onChange={(e) => setEngagementRate(e.target.value)} />
            <Input label="Starting budget ₹" type="number" min={0} value={startingBudget} onChange={(e) => setStartingBudget(e.target.value)} />
          </div>
          <Input label="Languages (comma separated)" value={languages} onChange={(e) => setLanguages(e.target.value)} />
          <Input label="Portfolio URLs (comma separated https://)" value={portfolioLinks} onChange={(e) => setPortfolioLinks(e.target.value)} />
          <Input label="Collaboration preferences" value={collabPreferences} onChange={(e) => setCollabPreferences(e.target.value)} />
          <Textarea label="Bio" value={bio} onChange={(e) => setBio(e.target.value)} />
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save Portfolio'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
