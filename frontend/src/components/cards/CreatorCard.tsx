import React from 'react';
import { formatCompactNumber, formatINR } from '../../lib/api';
import { resolveCreatorImage } from '../../config/images';
import { CreatorProfile } from '../../types';
import { Badge, Card, ImageWithFallback, MatchBadge, SampleDataBadge, SelfReportedBadge } from '../ui';

export function CreatorCard({
  creator,
  footer,
  showMatch = false,
  highlighted = false,
}: {
  creator: CreatorProfile;
  footer: React.ReactNode;
  showMatch?: boolean;
  highlighted?: boolean;
}) {
  const img = resolveCreatorImage(creator.avatar_url, creator.niche);
  return (
    <Card
      className={`flex flex-col justify-between space-y-4 transition ${
        highlighted ? 'border-accent ring-1 ring-accent/50' : 'hover:border-primary/40'
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <ImageWithFallback src={img.src} alt={creator.display_name} className="w-14 h-14 rounded-2xl shrink-0" />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="font-bold text-base text-ink truncate">{creator.display_name}</h3>
              {creator.is_sample && <SampleDataBadge />}
            </div>
            <p className="text-xs text-muted">
              {creator.niche} · {creator.city}, {creator.state}
            </p>
            <div className="flex flex-wrap gap-1">
              {(creator.languages || []).slice(0, 3).map((l) => (
                <Badge key={l} tone="neutral">
                  {l}
                </Badge>
              ))}
            </div>
          </div>
        </div>
        {showMatch && <MatchBadge match={creator.match} />}
        <p className="text-xs text-muted line-clamp-2">{creator.bio || 'Regional content creator on CollabOS AI.'}</p>
        <div className="grid grid-cols-3 gap-2 bg-base/70 rounded-xl p-2.5 text-center border border-white/5 text-xs">
          <div>
            <p className="text-[10px] text-muted">Followers</p>
            <p className="font-bold text-ink">{formatCompactNumber(creator.followers)}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted">Avg Views</p>
            <p className="font-bold text-ink">{formatCompactNumber(creator.avg_views)}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted">Eng. Rate</p>
            <p className="font-bold text-accent">{creator.engagement_rate}%</p>
          </div>
        </div>
        <div className="flex items-center justify-between text-xs">
          <SelfReportedBadge />
          <span className="text-muted">
            From <strong className="text-ink">{formatINR(creator.starting_budget)}</strong>
          </span>
        </div>
      </div>
      {footer}
    </Card>
  );
}
