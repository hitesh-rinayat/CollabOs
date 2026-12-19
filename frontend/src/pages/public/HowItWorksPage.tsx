import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, GitBranch } from 'lucide-react';
import { Badge, Button, Card, StatusPill } from '../../components/ui';

const STAGES = [
  {
    node: 'Onboarding & Discovery',
    status: 'draft',
    brand: 'Sign up as a Brand, complete business profile, and draft a 6-step campaign brief.',
    creator: 'Sign up as a Creator, list niche, city, self-reported stats, and portfolio links.',
  },
  {
    node: 'Publish & Apply',
    status: 'published',
    brand: 'Publish the campaign to the marketplace and review ranked Campaign Match scores.',
    creator: 'Discover matched campaigns, save favorites, and submit a proposal with fee & concept.',
  },
  {
    node: 'Shortlist & Negotiation',
    status: 'negotiating',
    brand: 'Shortlist strong applicants, send counter-proposals, or reject with clear feedback.',
    creator: 'Review counter-offers in the append-only proposal thread and accept or counter.',
  },
  {
    node: 'Accepted → Collaboration Room',
    status: 'accepted',
    brand: 'Accept the creator with agreed terms — automatically creates the shared workspace.',
    creator: 'Access deliverables, deadlines, and brand reference materials in one shared room.',
  },
  {
    node: 'Production & Submission',
    status: 'submitted',
    brand: 'Receive notification when creator submits draft URL or uploaded media.',
    creator: 'Move to In Production and upload versioned drafts (v1, v2...) with production notes.',
  },
  {
    node: 'Revision Loop & Explicit Approval',
    status: 'revision_requested',
    brand: 'Request revisions with required feedback, reject with reason, or explicitly Approve.',
    creator: 'Address feedback and resubmit a new version until brand explicitly approves.',
  },
  {
    node: 'Publication & Performance',
    status: 'published',
    brand: 'Verify publication URL and inspect manually reported views, likes, comments, shares, and saves.',
    creator: 'Record the live post URL and manually log post-publication performance snapshots.',
  },
  {
    node: 'Payment Tracking & Completion',
    status: 'completed',
    brand: 'Record advance/final payments (tracker only) and complete the collaboration.',
    creator: 'Acknowledge invoice status, track pending balance, and close out the campaign.',
  },
];

export function HowItWorksPage() {
  const [selected, setSelected] = useState<number>(0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="space-y-3 max-w-3xl">
        <Badge tone="accent">
          <GitBranch className="w-3.5 h-3.5" /> Verified System Workflow
        </Badge>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-ink">How CollabOS AI Works</h1>
        <p className="text-muted text-base sm:text-lg">
          Every stage below maps directly to our backend state machine (<code className="text-accent">services/workflow.py</code>). Invalid transitions are rejected with HTTP 409 Conflict, and both Brand and Creator view the exact same shared record.
        </p>
      </div>

      {/* Legend */}
      <Card className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-muted mr-2">Lifecycle Legend:</span>
        <StatusPill status="applied" />
        <StatusPill status="shortlisted" />
        <StatusPill status="negotiating" />
        <StatusPill status="accepted" />
        <StatusPill status="in_production" />
        <StatusPill status="submitted" />
        <StatusPill status="revision_requested" />
        <StatusPill status="approved" />
        <StatusPill status="published" />
        <StatusPill status="completed" />
      </Card>

      {/* Interactive Flowchart matching Section 18 Mermaid graph */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <Card className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-bold">Interactive Collaboration Flowchart</h2>
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="flex justify-center">
              <div className="px-4 py-2 rounded-full bg-primary/25 border border-primary font-bold">START · Landing Page</div>
            </div>
            <div className="flex justify-center text-muted">
              <ArrowDown className="w-4 h-4" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-base border border-white/10 text-center space-y-1">
                <p className="font-bold text-ink">Brand Signup & Profile</p>
                <p className="text-xs text-muted">Brand Dashboard → Create & Publish Campaign</p>
              </div>
              <div className="p-3 rounded-xl bg-base border border-white/10 text-center space-y-1">
                <p className="font-bold text-ink">Creator Signup & Profile</p>
                <p className="text-xs text-muted">Creator Dashboard → Discover & Apply</p>
              </div>
            </div>

            <div className="flex justify-center text-muted">
              <ArrowDown className="w-4 h-4" />
            </div>

            <div className="space-y-2">
              {[
                ['Application Management', 'applied', 1],
                ['Shortlist / Review', 'shortlisted', 2],
                ['Negotiation (Proposals)', 'negotiating', 2],
                ['Collaboration Accepted → Shared Room', 'accepted', 3],
                ['Content Production', 'in_production', 4],
                ['Content Submission (v1, v2...)', 'submitted', 4],
              ].map(([label, status, stageIdx]: any) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setSelected(stageIdx)}
                  className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition ${
                    selected === stageIdx ? 'bg-primary/15 border-primary' : 'bg-base/70 border-white/10 hover:border-white/25'
                  }`}
                >
                  <span className="font-semibold text-ink">{label}</span>
                  <StatusPill status={status} />
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSelected(5)}
                className="p-3 rounded-xl border border-warning/40 bg-warning/10 text-left space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-warning">Revision Loop ⇄</span>
                  <StatusPill status="revision_requested" />
                </div>
                <p className="text-xs text-muted">Brand requests revision → Creator resubmits new version</p>
              </button>

              <button
                type="button"
                onClick={() => setSelected(6)}
                className="p-3 rounded-xl border border-success/40 bg-success/10 text-left space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-success">Explicit Approval</span>
                  <StatusPill status="approved" />
                </div>
                <p className="text-xs text-muted">Brand approves → Publish Content</p>
              </button>
            </div>

            <div className="space-y-2 pt-1">
              {[
                ['Publish Content & Performance Recording', 'published', 6],
                ['Payment Tracking & Collaboration Completed', 'completed', 7],
              ].map(([label, status, stageIdx]: any) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setSelected(stageIdx)}
                  className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition ${
                    selected === stageIdx ? 'bg-primary/15 border-primary' : 'bg-base/70 border-white/10 hover:border-white/25'
                  }`}
                >
                  <span className="font-semibold text-ink">{label}</span>
                  <StatusPill status={status} />
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Stage Explanation Panel */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="space-y-4 border-accent/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-accent">Stage Guide</span>
              <StatusPill status={STAGES[selected].status} />
            </div>
            <h3 className="text-xl font-extrabold text-ink">{STAGES[selected].node}</h3>
            <div className="space-y-3 text-sm">
              <div className="p-3 rounded-xl bg-base border border-white/10 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-primary-glow">What the Brand does</p>
                <p className="text-muted">{STAGES[selected].brand}</p>
              </div>
              <div className="p-3 rounded-xl bg-base border border-white/10 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-accent">What the Creator does</p>
                <p className="text-muted">{STAGES[selected].creator}</p>
              </div>
            </div>
            <div className="flex justify-between pt-2">
              <Button variant="ghost" size="sm" disabled={selected === 0} onClick={() => setSelected((s) => Math.max(0, s - 1))}>
                Previous Stage
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={selected === STAGES.length - 1}
                onClick={() => setSelected((s) => Math.min(STAGES.length - 1, s + 1))}
              >
                Next Stage <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </Card>

          <Card className="space-y-3">
            <h3 className="font-bold text-base">Try the full workflow yourself</h3>
            <p className="text-sm text-muted">
              Sign in with our seeded Nagpur demo accounts or register fresh Brand & Creator profiles.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/login">
                <Button size="sm">Sign In / Demo Accounts</Button>
              </Link>
              <Link to="/register">
                <Button size="sm" variant="ghost">
                  Create Account
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
