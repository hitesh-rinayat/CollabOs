import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Compass,
  Handshake,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { api, formatCompactNumber, formatINR } from '../../lib/api';
import { IMAGES, resolveCampaignImage, resolveCreatorImage } from '../../config/images';
import { Campaign, CreatorProfile } from '../../types';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  ImageWithFallback,
  SampleDataBadge,
  SelfReportedBadge,
  Skeleton,
} from '../../components/ui';

const CATEGORIES = [
  { name: 'Food & Cafe', niche: 'Food', img: IMAGES['category.cafe'] },
  { name: 'Fashion & Apparel', niche: 'Fashion', img: IMAGES['category.fashion'] },
  { name: 'Fitness & Wellness', niche: 'Fitness', img: IMAGES['category.fitness'] },
  { name: 'Hospitality & Travel', niche: 'Travel', img: IMAGES['category.travel'] },
  { name: 'Beauty & Salon', niche: 'Beauty', img: IMAGES['category.beauty'] },
];

const FAQS = [
  {
    q: 'Does CollabOS AI process or transfer payments?',
    a: 'No. CollabOS AI includes a structured payment tracker (agreed fee, advance, installments, due dates, overdue reminders, and invoice status) recorded by participants. It does not process or transfer money.',
  },
  {
    q: 'Where do creator followers, views, and engagement numbers come from?',
    a: 'Social platform APIs are not connected in this MVP. All creator profile metrics carry a "Self-reported" badge, and post-campaign metrics are manually entered by participants.',
  },
  {
    q: 'How does the Campaign Match Score work?',
    a: 'Every match score (0–100%) is calculated deterministically by our backend matching engine using weighted criteria: niche, location, platform, follower range, engagement rate, budget fit, language, and recorded past performance.',
  },
  {
    q: 'What happens if no AI API key is configured?',
    a: 'All AI tools (Campaign Brief Assistant, Creator Matching, Creator Studio, Insights, and Business Assistant) run in clearly labelled Demo Mode with template/rule-based output grounded in real database records.',
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const campaignsQ = useQuery({
    queryKey: ['landing-campaigns'],
    queryFn: () => api<{ items: Campaign[] }>('/campaigns?page=1&page_size=3'),
  });

  const creatorsQ = useQuery({
    queryKey: ['landing-creators'],
    queryFn: () => api<{ items: CreatorProfile[] }>('/creators?page=1&page_size=3'),
  });

  const featuredCampaigns = campaignsQ.data?.items ?? [];
  const featuredCreators = creatorsQ.data?.items ?? [];
  const heroCampaign = featuredCampaigns[0];
  const heroCreator = featuredCreators[0];

  return (
    <div className="space-y-20 pb-20">
      {/* Split Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(118,87,255,0.18),transparent_55%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <Badge tone="accent">Nagpur & Maharashtra Creator Ecosystem</Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06] text-ink">
              Your Next Great Collaboration Starts Here.
            </h1>
            <p className="text-base sm:text-lg text-muted max-w-xl leading-relaxed">
              Discover creators, launch campaigns, manage collaborations and measure results — all in one intelligent platform.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/explore/creators">
                <Button size="lg">
                  Find Creators <ArrowUpRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/register?type=creator">
                <Button size="lg" variant="ghost">
                  Join as Creator
                </Button>
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-success" /> Transparent Match Engine
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-success" /> Versioned Content Approvals
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-success" /> Payment & Metrics Tracker
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
              <ImageWithFallback
                src={IMAGES['hero.main'].src}
                alt={IMAGES['hero.main'].alt}
                lazy={false}
                className="w-full aspect-[4/3]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-base/95 via-base/25 to-transparent" />

              {/* Dynamic floating indicators sourced from live API records */}
              {heroCreator && (
                <div className="absolute top-4 left-4 glass-surface rounded-2xl p-3 max-w-[250px] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-accent uppercase tracking-wider">Featured Creator</span>
                    {heroCreator.is_sample && <SampleDataBadge />}
                  </div>
                  <p className="text-sm font-bold text-ink truncate">{heroCreator.display_name}</p>
                  <p className="text-[11px] text-muted">
                    {heroCreator.niche} · {heroCreator.city} · {heroCreator.engagement_rate}% ER
                  </p>
                </div>
              )}

              {heroCampaign && (
                <div className="absolute bottom-4 right-4 left-4 sm:left-auto sm:w-80 glass-surface rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink truncate">{heroCampaign.title}</span>
                    {heroCampaign.is_sample && <SampleDataBadge />}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center bg-base/75 rounded-xl p-2">
                    <div>
                      <p className="text-[10px] text-muted">Deliverables</p>
                      <p className="text-xs font-bold text-ink">{heroCampaign.deliverables?.length || 1} item(s)</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted">Budget</p>
                      <p className="text-xs font-bold text-success">
                        {heroCampaign.budget_max > 0 ? formatINR(heroCampaign.budget_max) : 'Product'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted">City</p>
                      <p className="text-xs font-bold text-accent">{heroCampaign.city}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* How CollabOS Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-accent">How CollabOS Works</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
              One structured room from pitch to payout tracking
            </h2>
          </div>
          <Link to="/how-it-works" className="text-sm font-semibold text-accent hover:underline flex items-center gap-1">
            View interactive flowchart <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid md:grid-cols-4 gap-4">
          {[
            ['01', 'Publish or Discover', 'Brands launch 6-step briefs; creators browse matched local campaigns.', Compass],
            ['02', 'Apply & Negotiate', 'Creators pitch concepts & rates. Both sides negotiate transparently.', Handshake],
            ['03', 'Produce & Approve', 'Upload versioned drafts, request revisions, and explicitly approve.', ShieldCheck],
            ['04', 'Track Results & Pay', 'Log post performance metrics and track advance/final installments.', BarChart3],
          ].map(([step, title, desc, Icon]: any) => (
            <Card key={step} className="space-y-3 hover:border-primary/40">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-accent tracking-widest">{step}</span>
                <Icon className="w-5 h-5 text-primary-glow" />
              </div>
              <h3 className="font-bold text-base text-ink">{title}</h3>
              <p className="text-sm text-muted leading-relaxed">{desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Benefits for Brands & Creators */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid md:grid-cols-2 gap-6">
        <Card className="space-y-4 p-7 border-primary/25">
          <Badge tone="primary">For Local Brands & D2C</Badge>
          <h2 className="text-2xl font-extrabold text-ink">Run repeatable regional creator campaigns</h2>
          <ul className="space-y-2.5 text-sm text-muted">
            <li className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              Filter creators by Nagpur, Pune, Mumbai, Nashik, niche, budget, and language.
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              See deterministic Campaign Match breakdowns instead of guesswork.
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              Approve deliverables explicitly with full version history and tracked spend.
            </li>
          </ul>
          <Link to="/for-brands" className="inline-block pt-2">
            <Button variant="secondary" size="sm">
              Explore Brand Features <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </Card>

        <Card className="space-y-4 p-7 border-accent/25">
          <Badge tone="accent">For Regional Creators</Badge>
          <h2 className="text-2xl font-extrabold text-ink">Turn your local audience into structured business</h2>
          <ul className="space-y-2.5 text-sm text-muted">
            <li className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              Discover genuine campaigns matched to your city, niche, and starting fee.
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              Write hooks, scripts, and brand pitches in Hindi, Hinglish, or English inside AI Creator Studio.
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              Track deliverables, revisions, invoices, and pending payments in one workspace.
            </li>
          </ul>
          <Link to="/for-creators" className="inline-block pt-2">
            <Button variant="secondary" size="sm">
              Explore Creator Features <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </Card>
      </section>

      {/* Creator Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Creator Categories</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
            Local businesses & regional voices across niches
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              to={`/explore/creators?niche=${encodeURIComponent(cat.niche)}`}
              className="group relative rounded-2xl overflow-hidden border border-white/10 aspect-[4/3]"
            >
              <ImageWithFallback src={cat.img.src} alt={cat.img.alt} className="w-full h-full group-hover:scale-105 transition duration-300" />
              <div className="absolute inset-0 bg-gradient-to-t from-base/95 via-base/30 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3">
                <p className="text-sm font-bold text-white">{cat.name}</p>
                <p className="text-[11px] text-accent">Browse creators →</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Campaigns */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-accent">Featured Campaigns</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">Active local briefs open for pitches</h2>
          </div>
          <Link to="/explore/campaigns" className="text-sm font-semibold text-accent hover:underline">
            View all campaigns →
          </Link>
        </div>
        {campaignsQ.isPending ? (
          <div className="grid md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-72" />
            ))}
          </div>
        ) : campaignsQ.isError ? (
          <ErrorState message={(campaignsQ.error as Error).message} onRetry={() => campaignsQ.refetch()} />
        ) : (
          <div className="grid md:grid-cols-3 gap-5">
            {featuredCampaigns.map((c) => {
              const img = resolveCampaignImage(c.cover_image_key, c.industry);
              return (
                <Link key={c.id} to={`/explore/campaigns?highlight=${c.id}`}>
                  <Card className="p-0 overflow-hidden h-full hover:border-primary/50 flex flex-col">
                    <div className="relative">
                      <ImageWithFallback src={img.src} alt={img.alt} className="w-full aspect-video" />
                      <div className="absolute top-3 left-3 flex gap-1.5">
                        {c.is_sample && <SampleDataBadge />}
                        <Badge tone="accent">{c.preferred_niche}</Badge>
                      </div>
                    </div>
                    <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <p className="text-xs text-muted">
                          {c.brand_name} · {c.city}
                        </p>
                        <h3 className="font-bold text-base text-ink line-clamp-2">{c.title}</h3>
                        <p className="text-xs text-muted line-clamp-2">{c.description}</p>
                      </div>
                      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                        <span className="font-bold text-success">
                          {c.budget_max > 0 ? formatINR(c.budget_max) : c.compensation_type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-accent font-semibold">View brief →</span>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Featured Creators */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-accent">Featured Creators</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">Regional storytellers across Maharashtra</h2>
          </div>
          <Link to="/explore/creators" className="text-sm font-semibold text-accent hover:underline">
            Explore creator directory →
          </Link>
        </div>
        {creatorsQ.isPending ? (
          <div className="grid md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
        ) : creatorsQ.isError ? (
          <ErrorState message={(creatorsQ.error as Error).message} onRetry={() => creatorsQ.refetch()} />
        ) : (
          <div className="grid md:grid-cols-3 gap-5">
            {featuredCreators.map((cr) => {
              const img = resolveCreatorImage(cr.avatar_url, cr.niche);
              return (
                <Link key={cr.id} to={`/explore/creators?highlight=${cr.user_id}`}>
                  <Card className="h-full hover:border-primary/50 space-y-4">
                    <div className="flex items-center gap-3">
                      <ImageWithFallback src={img.src} alt={cr.display_name} className="w-14 h-14 rounded-2xl shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-bold text-ink truncate">{cr.display_name}</h3>
                          {cr.is_sample && <SampleDataBadge />}
                        </div>
                        <p className="text-xs text-muted">
                          {cr.niche} · {cr.city}, {cr.state}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-muted line-clamp-2">{cr.bio}</p>
                    <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-ink">{formatCompactNumber(cr.followers)} followers</span>
                        <SelfReportedBadge />
                      </div>
                      <span className="text-accent font-semibold">{cr.engagement_rate}% ER</span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Workflow Summary */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <Card className="p-8 bg-gradient-to-r from-surface via-surface-elevated to-primary/15 border-primary/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-accent text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" /> End-to-End State Machine
            </div>
            <h2 className="text-2xl font-extrabold text-ink">Every stage enforced from Applied to Completed</h2>
            <p className="text-sm text-muted">
              Shortlist → Negotiate → Accept into shared workspace → Submit versioned drafts → Request revisions or Approve → Publish → Record metrics & track payments.
            </p>
          </div>
          <Link to="/how-it-works">
            <Button size="lg" variant="secondary">
              Inspect Workflow Flowchart <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </Card>
      </section>

      {/* FAQ Accordion */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="text-center space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">FAQ</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink">Honest answers on how CollabOS works</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={item.q} className="p-0 overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 p-5 text-left font-bold text-sm sm:text-base text-ink hover:bg-white/[0.02]"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 text-muted shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && <div className="px-5 pb-5 text-sm text-muted leading-relaxed border-t border-white/5 pt-3">{item.a}</div>}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6">
        <Card className="p-8 sm:p-12 text-center space-y-5 border-primary/30">
          <Users className="w-10 h-10 text-accent mx-auto" />
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-ink">Ready to run your next local campaign?</h2>
          <p className="text-sm sm:text-base text-muted max-w-xl mx-auto">
            Create a Brand or Creator account in minutes, or explore the seeded Nagpur & Maharashtra demo workspace.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/register?type=brand">
              <Button size="lg">Join as Brand</Button>
            </Link>
            <Link to="/register?type=creator">
              <Button size="lg" variant="ghost">
                Join as Creator
              </Button>
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
