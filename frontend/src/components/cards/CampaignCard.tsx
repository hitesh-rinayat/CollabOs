import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin } from 'lucide-react';
import { formatDate, formatINR } from '../../lib/api';
import { resolveCampaignImage } from '../../config/images';
import { Campaign } from '../../types';
import { Badge, Card, ImageWithFallback, MatchBadge, SampleDataBadge, StatusPill } from '../ui';

export function CampaignCard({
  campaign,
  footer,
  topRight,
  showMatch = false,
  highlighted = false,
}: {
  campaign: Campaign;
  footer: React.ReactNode;
  topRight?: React.ReactNode;
  showMatch?: boolean;
  highlighted?: boolean;
}) {
  const img = resolveCampaignImage(campaign.cover_image_key, campaign.industry);
  return (
    <Card
      className={`p-0 overflow-hidden flex flex-col justify-between transition ${
        highlighted ? 'border-accent ring-1 ring-accent/50' : 'hover:border-primary/40'
      }`}
    >
      <div>
        <div className="relative">
          <ImageWithFallback src={img.src} alt={img.alt} className="w-full h-40" />
          <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap">
            {campaign.is_sample && <SampleDataBadge />}
            <Badge tone="primary">{campaign.preferred_niche}</Badge>
            {campaign.application_status && <StatusPill status={campaign.application_status} />}
          </div>
          {topRight}
        </div>
        <div className="p-5 space-y-2.5">
          <p className="text-xs font-semibold text-accent">{campaign.brand_name}</p>
          <h3 className="font-bold text-base text-ink line-clamp-2">{campaign.title}</h3>
          <p className="text-xs text-muted line-clamp-2">{campaign.description}</p>
          {showMatch && <MatchBadge match={campaign.match} />}
          <div className="flex flex-wrap gap-3 text-xs text-muted pt-0.5">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> {campaign.city}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Due {formatDate(campaign.application_deadline)}
            </span>
          </div>
        </div>
      </div>
      <div className="px-5 pb-5 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-success">
          {campaign.budget_max > 0 ? formatINR(campaign.budget_max) : campaign.compensation_type.replace(/_/g, ' ')}
        </span>
        {footer}
      </div>
    </Card>
  );
}
