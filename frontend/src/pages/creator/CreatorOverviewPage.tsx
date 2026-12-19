import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarClock,
  Compass,
  FileCheck2,
  Handshake,
  IndianRupee,
  Mail,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { api, formatDate, formatINR } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Campaign } from '../../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  KpiCard,
  MatchBadge,
  SampleDataBadge,
  Skeleton,
} from '../../components/ui';

export function CreatorOverviewPage() {
  const { user } = useAuth();
  const q = useQuery({
    queryKey: ['creator-dashboard'],
    queryFn: () =>
      api<{
        kpis: Record<string, number>;
        recommended_campaigns: Campaign[];
        recent_activity: any[];
      }>('/dashboard/creator'),
  });

  const kpis = q.data?.kpis;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Creator Workspace</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.profile?.display_name || user?.full_name}
          </h1>
          <p className="text-xs text-muted mt-0.5">
            Earnings reflect payment records marked paid in CollabOS AI (tracker only).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/creator/campaigns">
            <Button>
              <Compass className="w-4 h-4" /> Discover Campaigns
            </Button>
          </Link>
          <Link to="/creator/studio">
            <Button variant="secondary">
              <Sparkles className="w-4 h-4" /> Creator Studio
            </Button>
          </Link>
        </div>
      </div>

      {q.isPending ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <KpiCard label="Active Collaborations" value={kpis?.active_collaborations ?? 0} icon={<Handshake className="w-5 h-5" />} />
            <KpiCard label="Pending Applications" value={kpis?.pending_applications ?? 0} icon={<FileCheck2 className="w-5 h-5" />} />
            <KpiCard label="New Invitations" value={kpis?.new_invitations ?? 0} icon={<Mail className="w-5 h-5" />} />
            <KpiCard label="Upcoming Deadlines" value={kpis?.upcoming_deadlines ?? 0} icon={<CalendarClock className="w-5 h-5" />} />
            <KpiCard label="Total Earnings" value={kpis?.total_earnings ?? 0} prefix="₹" hint="Tracked paid records" icon={<IndianRupee className="w-5 h-5" />} />
            <KpiCard label="Pending Payments" value={kpis?.pending_payments ?? 0} prefix="₹" hint="Outstanding balance" icon={<Wallet className="w-5 h-5" />} />
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">Recommended Campaigns</h2>
                <Link to="/creator/campaigns" className="text-xs font-semibold text-accent hover:underline">
                  Browse Marketplace →
                </Link>
              </div>
              {!q.data?.recommended_campaigns?.length ? (
                <EmptyState
                  title="No published campaigns yet"
                  description="Check back soon or update your portfolio to get matched with upcoming local briefs."
                  action={
                    <Link to="/creator/portfolio">
                      <Button size="sm">Update Portfolio</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {q.data.recommended_campaigns.map((c) => (
                    <Card key={c.id} className="space-y-3 hover:bg-surface-elevated/80 hover:border-accent/50 cursor-pointer">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-base text-white">{c.title}</h3>
                            {c.is_sample && <SampleDataBadge />}
                          </div>
                          <p className="text-xs text-muted">
                            {c.brand_name} · {c.city} · {c.preferred_niche}
                          </p>
                        </div>
                        <span className="font-bold text-success text-sm">{formatINR(c.budget_max)}</span>
                      </div>
                      <MatchBadge match={c.match} />
                      <div className="flex justify-end">
                        <Link to={`/creator/campaigns/${c.id}`}>
                          <Button size="sm" variant="secondary">
                            View Brief & Apply
                          </Button>
                        </Link>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            <Card className="lg:col-span-5 space-y-4 h-fit">
              <h2 className="text-lg font-bold text-white">Quick Actions & Activity</h2>
              <div className="grid grid-cols-2 gap-2">
                <Link to="/creator/campaigns">
                  <Button size="sm" variant="secondary" className="w-full justify-start">
                    Discover Campaigns
                  </Button>
                </Link>
                <Link to="/creator/portfolio">
                  <Button size="sm" variant="secondary" className="w-full justify-start">
                    Update Portfolio
                  </Button>
                </Link>
                <Link to="/creator/invitations">
                  <Button size="sm" variant="secondary" className="w-full justify-start">
                    View Invitations
                  </Button>
                </Link>
                <Link to="/creator/studio">
                  <Button size="sm" variant="secondary" className="w-full justify-start">
                    Open AI Studio
                  </Button>
                </Link>
              </div>

              <div className="space-y-2 pt-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">Recent Activity</p>
                {!q.data?.recent_activity?.length ? (
                  <p className="text-xs text-muted py-4">No recent activity yet.</p>
                ) : (
                  q.data.recent_activity.map((act) => (
                    <div key={act.id} className="p-2.5 rounded-xl bg-base/60 border border-white/5 text-xs flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold capitalize">{act.action.replace(/_/g, ' ')}</p>
                        <p className="text-muted">
                          {act.entity_type} #{act.entity_id}
                          {act.to_status ? ` → ${act.to_status.replace(/_/g, ' ')}` : ''}
                        </p>
                      </div>
                      <Badge>{formatDate(act.timestamp)}</Badge>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
