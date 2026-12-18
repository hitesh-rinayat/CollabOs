import { Link } from 'react-router-dom';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { Badge, Button, Card } from '../../components/ui';

export function ForBrandsPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div className="space-y-4 max-w-3xl">
        <Badge tone="primary">For Local Businesses, Cafes, Salons & D2C</Badge>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
          Discover vetted local voices and manage every deliverable in one place
        </h1>
        <p className="text-muted text-base sm:text-lg">
          Stop juggling Instagram DMs, scattered spreadsheets, and unclear revision threads. CollabOS AI gives your brand a complete campaign workflow.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/register?type=brand">
            <Button size="lg">Create Brand Account</Button>
          </Link>
          <Link to="/explore/creators">
            <Button size="lg" variant="ghost">
              Browse Creators
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {[
          ['6-Step Campaign Builder', 'Define deliverables, compensation, timelines, or generate an instant brief with AI Brief Assistant.'],
          ['Deterministic Match Scores', 'See why a creator fits (niche, city, language, followers, budget) with missing-info flags.'],
          ['Explicit Content Approval', 'Review versioned creator submissions, request revisions with notes, track payments, and log results.'],
        ].map(([t, d]) => (
          <Card key={t} className="space-y-2.5">
            <CheckCircle2 className="w-5 h-5 text-success" />
            <h3 className="font-bold text-lg">{t}</h3>
            <p className="text-sm text-muted">{d}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ForCreatorsPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div className="space-y-4 max-w-3xl">
        <Badge tone="accent">For Regional Creators, Vloggers & Micro-Influencers</Badge>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
          Clear briefs, transparent negotiation, and organized payment tracking
        </h1>
        <p className="text-muted text-base sm:text-lg">
          Find genuine local brand partnerships in Nagpur, Pune, Mumbai, Nashik, Aurangabad, and across India with clear deliverables and timelines.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/register?type=creator">
            <Button size="lg">Join as Creator</Button>
          </Link>
          <Link to="/explore/campaigns">
            <Button size="lg" variant="ghost">
              Browse Campaigns
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {[
          ['Match-Ranked Opportunities', 'See how well each campaign matches your niche, city, and starting fee before applying.'],
          ['AI Creator Studio (Hindi + English)', 'Draft 3-second hooks, captions, scripts, CTAs, and brand pitches in Hindi, Hinglish, or English.'],
          ['Structured Collaboration Room', 'Submit v1/v2 drafts, review revision feedback, log metrics, and track invoice & payout status.'],
        ].map(([t, d]) => (
          <Card key={t} className="space-y-2.5">
            <Sparkles className="w-5 h-5 text-accent" />
            <h3 className="font-bold text-lg">{t}</h3>
            <p className="text-sm text-muted">{d}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
