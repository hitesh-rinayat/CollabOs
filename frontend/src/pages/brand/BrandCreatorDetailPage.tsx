import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, ExternalLink, Send } from 'lucide-react';
import { api, formatCompactNumber, formatINR } from '../../lib/api';
import { resolveCreatorImage } from '../../config/images';
import { Campaign, CreatorProfile } from '../../types';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  ImageWithFallback,
  Input,
  MatchBadge,
  Modal,
  SampleDataBadge,
  Select,
  SelfReportedBadge,
  Skeleton,
  Textarea,
  useToast,
} from '../../components/ui';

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
    try {
      await api('/shortlist', 'POST', { creator_id: creatorQ.data.user_id, note: 'Saved from profile' });
      qc.invalidateQueries({ queryKey: ['shortlist'] });
      toast.push('Creator saved to your shortlist.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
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
  if (creatorQ.isError) return <ErrorState message={(creatorQ.error as Error).message} onRetry={() => creatorQ.refetch()} />;
  const cr = creatorQ.data;
  if (!cr) return <ErrorState message="Creator not found." />;
  const img = resolveCreatorImage(cr.avatar_url, cr.niche);

  return (
    <div className="max-w-4xl space-y-6">
      <Card className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <ImageWithFallback src={img.src} alt={cr.display_name} className="w-20 h-20 rounded-2xl shrink-0" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-ink">{cr.display_name}</h1>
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
            <p className="text-lg font-extrabold text-ink">{formatCompactNumber(cr.followers)}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Avg Views</p>
            <p className="text-lg font-extrabold text-ink">{formatCompactNumber(cr.avg_views)}</p>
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
          <h2 className="font-bold text-ink">About Creator</h2>
          <p className="text-muted">{cr.bio || 'No bio provided.'}</p>
          {cr.collab_preferences && <p className="text-xs text-accent">Preferences: {cr.collab_preferences}</p>}
          {cr.audience_info && Object.keys(cr.audience_info).length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {Object.entries(cr.audience_info).map(([k, v]) => (
                <Badge key={k} tone="neutral">
                  {k.replace(/_/g, ' ')}: {v}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {cr.portfolio_links?.length > 0 && (
          <div className="space-y-2">
            <h2 className="font-bold text-sm text-ink">Portfolio Links</h2>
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
        {!(myCampaignsQ.data?.items?.length) ? (
          <p className="text-sm text-muted">Publish a campaign first before sending an invitation.</p>
        ) : (
          <>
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
          </>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setInviteOpen(false)}>
            Cancel
          </Button>
          {(myCampaignsQ.data?.items?.length ?? 0) > 0 && <Button onClick={sendInvite}>Send Invitation</Button>}
        </div>
      </Modal>
    </div>
  );
}
