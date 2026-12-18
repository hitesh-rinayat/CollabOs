import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Edit3, Lock, MessageSquare, PlusCircle, Send, X } from 'lucide-react';
import { api, formatCompactNumber, formatDate, formatINR } from '../../lib/api';
import { resolveCampaignImage } from '../../config/images';
import { Application, Campaign, CreatorProfile } from '../../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ImageWithFallback,
  Input,
  MatchBadge,
  Modal,
  SampleDataBadge,
  SelfReportedBadge,
  Skeleton,
  StatusPill,
  Tabs,
  Textarea,
  useToast,
} from '../../components/ui';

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
          <h1 className="text-2xl sm:text-3xl font-extrabold">Your Campaigns</h1>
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

export function BrandCampaignDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState('applicants');

  const [rejectModalApp, setRejectModalApp] = useState<Application | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [negotiateApp, setNegotiateApp] = useState<Application | null>(null);
  const [propAmount, setPropAmount] = useState('');
  const [propTerms, setPropTerms] = useState('');
  const [propMessage, setPropMessage] = useState('');

  const [acceptModalApp, setAcceptModalApp] = useState<Application | null>(null);
  const [agreedAmount, setAgreedAmount] = useState('');
  const [advanceAmount, setAdvanceAmount] = useState('0');
  const [delivSummary, setDelivSummary] = useState('');

  const campQ = useQuery({
    queryKey: ['brand-campaign', id],
    queryFn: () => api<Campaign>(`/campaigns/${id}`),
  });

  const appsQ = useQuery({
    queryKey: ['campaign-applications', id],
    queryFn: () => api<{ items: Application[] }>(`/campaigns/${id}/applications`),
  });

  const matchesQ = useQuery({
    queryKey: ['campaign-matches', id],
    queryFn: () => api<{ items: CreatorProfile[] }>(`/campaigns/${id}/matches`),
  });

  const proposalsQ = useQuery({
    queryKey: ['proposals', negotiateApp?.id],
    queryFn: () => api<{ items: any[] }>(`/applications/${negotiateApp?.id}/proposals`),
    enabled: Boolean(negotiateApp),
  });

  const c = campQ.data;

  const publishNow = async () => {
    await api(`/campaigns/${id}/publish`, 'POST');
    qc.invalidateQueries({ queryKey: ['brand-campaign', id] });
    toast.push('Campaign published!', 'success');
  };

  const closeNow = async () => {
    await api(`/campaigns/${id}/close`, 'POST');
    qc.invalidateQueries({ queryKey: ['brand-campaign', id] });
    toast.push('Campaign closed.', 'info');
  };

  const shortlistApp = async (appId: number) => {
    await api(`/applications/${appId}/shortlist`, 'POST');
    qc.invalidateQueries({ queryKey: ['campaign-applications', id] });
    toast.push('Applicant shortlisted.', 'success');
  };

  const submitReject = async () => {
    if (!rejectModalApp) return;
    try {
      await api(`/applications/${rejectModalApp.id}/reject`, 'POST', { reason: rejectReason });
      setRejectModalApp(null);
      setRejectReason('');
      qc.invalidateQueries({ queryKey: ['campaign-applications', id] });
      toast.push('Application rejected.', 'info');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const sendProposal = async () => {
    if (!negotiateApp) return;
    try {
      await api(`/applications/${negotiateApp.id}/proposals`, 'POST', {
        amount: Number(propAmount),
        terms: propTerms,
        message: propMessage,
      });
      setPropMessage('');
      qc.invalidateQueries({ queryKey: ['proposals', negotiateApp.id] });
      qc.invalidateQueries({ queryKey: ['campaign-applications', id] });
      toast.push('Counter-proposal sent!', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const respondProposal = async (propId: number, action: 'accept' | 'decline') => {
    try {
      await api(`/proposals/${propId}/${action}`, 'POST');
      qc.invalidateQueries({ queryKey: ['proposals', negotiateApp?.id] });
      qc.invalidateQueries({ queryKey: ['campaign-applications', id] });
      toast.push(`Proposal ${action}ed.`, 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const confirmAccept = async () => {
    if (!acceptModalApp) return;
    try {
      const res = await api<{ collaboration: { id: number } }>(`/applications/${acceptModalApp.id}/accept`, 'POST', {
        agreed_amount: Number(agreedAmount),
        advance_amount: Number(advanceAmount) || 0,
        deliverables_summary: delivSummary,
      });
      setAcceptModalApp(null);
      toast.push('Creator accepted! Opening collaboration workspace.', 'success');
      nav(`/brand/collaborations/${res.collaboration.id}`);
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  if (campQ.isPending) return <Skeleton className="h-64" />;
  if (!c) return <p className="text-danger">Campaign not found.</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={c.status} />
            {c.is_sample && <SampleDataBadge />}
            <Badge tone="accent">{c.preferred_niche}</Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{c.title}</h1>
          <p className="text-sm text-muted">
            {c.city}, {c.state} · Platform: {c.platform} · Budget: {formatINR(c.budget_min)} – {formatINR(c.budget_max)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {c.status === 'draft' && (
            <Button onClick={publishNow}>
              <Send className="w-4 h-4" /> Publish Campaign
            </Button>
          )}
          {c.status === 'published' && (
            <Button variant="danger" onClick={closeNow}>
              <Lock className="w-4 h-4" /> Close Campaign
            </Button>
          )}
          <Link to={`/brand/campaigns/${c.id}/edit`}>
            <Button variant="secondary">
              <Edit3 className="w-4 h-4" /> Edit Brief
            </Button>
          </Link>
        </div>
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'applicants', label: 'Applicants', count: appsQ.data?.items?.length ?? 0 },
          { id: 'matches', label: 'Recommended Creators', count: matchesQ.data?.items?.length ?? 0 },
          { id: 'brief', label: 'Campaign Brief' },
        ]}
      />

      {tab === 'applicants' && (
        <div className="space-y-4">
          {!appsQ.data?.items?.length ? (
            <EmptyState
              title="No applications yet"
              description="Check the Recommended Creators tab to invite matching creators directly."
              action={
                <Button variant="secondary" onClick={() => setTab('matches')}>
                  View Recommended Creators
                </Button>
              }
            />
          ) : (
            appsQ.data.items.map((a) => (
              <Card key={a.id} className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/brand/creators/${a.creator_id}`} className="font-bold text-lg text-ink hover:text-accent">
                        {a.creator?.display_name || `Creator #${a.creator_id}`}
                      </Link>
                      <StatusPill status={a.status} />
                      <SelfReportedBadge />
                    </div>
                    <p className="text-xs text-muted">
                      {a.creator?.niche} · {a.creator?.city} · {formatCompactNumber(a.creator?.followers)} followers · {a.creator?.engagement_rate}% ER
                    </p>
                    <MatchBadge match={a.match} />
                  </div>
                  <div className="text-left md:text-right">
                    <p className="text-xs text-muted">Proposed Fee</p>
                    <p className="text-xl font-extrabold text-success">{formatINR(a.proposed_price)}</p>
                    <p className="text-xs text-muted">Timeline: {a.expected_timeline}</p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-base/70 border border-white/5 text-sm space-y-1">
                  <p className="font-semibold text-xs uppercase tracking-wider text-muted">Pitch & Deliverables</p>
                  <p className="text-ink">{a.content_concept}</p>
                  <p className="text-xs text-accent">Deliverables: {a.proposed_deliverables}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {a.collaboration_id ? (
                    <Link to={`/brand/collaborations/${a.collaboration_id}`}>
                      <Button size="sm">Open Collaboration Workspace</Button>
                    </Link>
                  ) : (
                    <>
                      {a.status === 'applied' && (
                        <Button size="sm" variant="secondary" onClick={() => shortlistApp(a.id)}>
                          Shortlist
                        </Button>
                      )}
                      {['applied', 'shortlisted', 'negotiating'].includes(a.status) && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setNegotiateApp(a);
                              setPropAmount(String(a.proposed_price));
                              setPropTerms(a.proposed_deliverables);
                            }}
                          >
                            <MessageSquare className="w-4 h-4" /> Negotiate
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => {
                              setAcceptModalApp(a);
                              setAgreedAmount(String(a.proposed_price));
                              setDelivSummary(a.proposed_deliverables);
                            }}
                          >
                            <Check className="w-4 h-4" /> Accept & Create Room
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => setRejectModalApp(a)}>
                            <X className="w-4 h-4" /> Reject
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'matches' && (
        <div className="grid md:grid-cols-2 gap-4">
          {(matchesQ.data?.items ?? []).map((cr) => (
            <Card key={cr.user_id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base">{cr.display_name}</h3>
                  <p className="text-xs text-muted">
                    {cr.niche} · {cr.city} · {formatCompactNumber(cr.followers)} followers
                  </p>
                </div>
                <SelfReportedBadge />
              </div>
              <MatchBadge match={cr.match} />
              <div className="flex justify-between items-center pt-2 border-t border-white/10">
                <span className="text-xs text-muted">Starting {formatINR(cr.starting_budget)}</span>
                <Link to={`/brand/creators/${cr.user_id}?campaign_id=${c.id}`}>
                  <Button size="sm" variant="secondary">
                    View & Invite
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'brief' && (
        <Card className="space-y-4 text-sm">
          <p className="text-ink leading-relaxed">{c.description}</p>
          <div className="grid sm:grid-cols-2 gap-3 text-xs text-muted pt-2 border-t border-white/10">
            <p>Product / Service: {c.product_service || '—'}</p>
            <p>Target Audience: {c.target_audience || '—'}</p>
            <p>Application Deadline: {formatDate(c.application_deadline)}</p>
            <p>Submission Deadline: {formatDate(c.submission_deadline)}</p>
            <p>Publication Deadline: {formatDate(c.publication_deadline)}</p>
            <p>Min Followers: {c.min_followers.toLocaleString('en-IN')}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Deliverables</p>
            <ul className="list-disc pl-5 text-xs text-muted space-y-1">
              {c.deliverables.map((d, i) => (
                <li key={i}>
                  {d.quantity}x {d.type.replace('_', ' ')} — {d.description}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      )}

      {/* Reject Modal */}
      <Modal open={Boolean(rejectModalApp)} onClose={() => setRejectModalApp(null)} title="Reject Application">
        <Textarea
          label="Rejection reason (required)"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Explain respectfully why this application was not selected..."
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setRejectModalApp(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={submitReject}>
            Confirm Rejection
          </Button>
        </div>
      </Modal>

      {/* Negotiation Modal */}
      <Modal open={Boolean(negotiateApp)} onClose={() => setNegotiateApp(null)} title="Negotiation Thread">
        <div className="space-y-3 max-h-60 overflow-y-auto">
          {(proposalsQ.data?.items ?? []).map((p) => (
            <div key={p.id} className="p-3 rounded-xl bg-base border border-white/10 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold capitalize text-accent">{p.author_role} offer</span>
                <StatusPill status={p.status} />
              </div>
              <p className="font-bold text-sm text-ink">{formatINR(p.amount)}</p>
              <p className="text-muted">Terms: {p.terms}</p>
              <p className="text-ink">{p.message}</p>
              {p.author_role === 'creator' && (p.status === 'proposed' || p.status === 'countered') && (
                <div className="flex gap-2 pt-1">
                  <Button size="sm" onClick={() => respondProposal(p.id, 'accept')}>
                    Accept Offer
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
          <Input label="Counter amount ₹" type="number" value={propAmount} onChange={(e) => setPropAmount(e.target.value)} />
          <Input label="Proposed deliverables / terms" value={propTerms} onChange={(e) => setPropTerms(e.target.value)} />
          <Textarea label="Message" value={propMessage} onChange={(e) => setPropMessage(e.target.value)} placeholder="Explain your counter offer..." />
          <Button className="w-full" onClick={sendProposal}>
            Send Counter-Proposal
          </Button>
        </div>
      </Modal>

      {/* Accept & Create Collaboration Modal */}
      <Modal open={Boolean(acceptModalApp)} onClose={() => setAcceptModalApp(null)} title="Accept Creator & Open Workspace">
        <Input label="Agreed total fee ₹" type="number" value={agreedAmount} onChange={(e) => setAgreedAmount(e.target.value)} />
        <Input label="Planned advance ₹" type="number" value={advanceAmount} onChange={(e) => setAdvanceAmount(e.target.value)} />
        <Textarea label="Agreed deliverables summary" value={delivSummary} onChange={(e) => setDelivSummary(e.target.value)} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setAcceptModalApp(null)}>
            Cancel
          </Button>
          <Button onClick={confirmAccept}>Accept & Create Workspace</Button>
        </div>
      </Modal>
    </div>
  );
}
