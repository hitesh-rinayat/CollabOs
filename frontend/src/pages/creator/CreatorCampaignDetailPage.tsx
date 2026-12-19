import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, formatDate, formatINR } from '../../lib/api';
import { resolveCampaignImage } from '../../config/images';
import { Campaign } from '../../types';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  ImageWithFallback,
  Input,
  MatchBadge,
  Modal,
  SampleDataBadge,
  Skeleton,
  StatusPill,
  Textarea,
  useToast,
} from '../../components/ui';

export function CreatorCampaignDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const toast = useToast();

  const [applyOpen, setApplyOpen] = useState(false);
  const [withdrawConfirm, setWithdrawConfirm] = useState(false);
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
    try {
      await api(`/applications/${q.data.application_id}/withdraw`, 'POST');
      setWithdrawConfirm(false);
      qc.invalidateQueries({ queryKey: ['creator-campaign-detail', id] });
      qc.invalidateQueries({ queryKey: ['creator-applications'] });
      toast.push('Application withdrawn.', 'info');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  if (q.isPending) return <Skeleton className="h-72" />;
  if (q.isError) return <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />;
  const c = q.data;
  if (!c) return <ErrorState message="Campaign not found." />;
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
              <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">{c.title}</h1>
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
            <p>
              Min Followers: {c.min_followers.toLocaleString('en-IN')} · Min ER: {c.min_engagement_rate}%
            </p>
          </div>

          <div>
            <h2 className="text-sm font-bold text-ink mb-2">Expected Deliverables</h2>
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
                <Button variant="ghost" onClick={() => setWithdrawConfirm(true)}>
                  Withdraw Application
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={withdrawConfirm}
        title="Withdraw Application"
        message="Are you sure you want to withdraw your application for this campaign?"
        confirmLabel="Withdraw"
        onConfirm={withdraw}
        onCancel={() => setWithdrawConfirm(false)}
      />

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
