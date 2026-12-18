import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  FileCheck2,
  Handshake,
  IndianRupee,
  PlusCircle,
  Users,
} from 'lucide-react';
import { api, formatDate, formatINR } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  KpiCard,
  SampleDataBadge,
  Skeleton,
  StatusPill,
} from '../../components/ui';

export function BrandOverviewPage() {
  const { user } = useAuth();
  const q = useQuery({
    queryKey: ['brand-dashboard'],
    queryFn: () =>
      api<{
        kpis: Record<string, number>;
        performance: Record<string, any>;
        campaign_performance: any[];
        recent_activity: any[];
      }>('/dashboard/brand'),
  });

  const kpis = q.data?.kpis;
  const perf = q.data?.performance;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Brand Workspace</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.profile?.business_name || user?.full_name}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/brand/campaigns/new">
            <Button>
              <PlusCircle className="w-4 h-4" /> Create Campaign
            </Button>
          </Link>
          <Link to="/brand/creators">
            <Button variant="secondary">Find Creators</Button>
          </Link>
        </div>
      </div>

      {q.isPending ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : q.isError ? (
        <Card className="p-6 text-center space-y-2">
          <p className="text-danger text-sm">{(q.error as Error).message}</p>
          <Button variant="secondary" size="sm" onClick={() => q.refetch()}>
            Retry
          </Button>
        </Card>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Active Campaigns" value={kpis?.active_campaigns ?? 0} icon={<Briefcase className="w-5 h-5" />} />
            <KpiCard label="Total Applications" value={kpis?.total_applications ?? 0} icon={<FileCheck2 className="w-5 h-5" />} />
            <KpiCard label="Shortlisted Creators" value={kpis?.shortlisted_creators ?? 0} icon={<Users className="w-5 h-5" />} />
            <KpiCard label="Active Collaborations" value={kpis?.active_collaborations ?? 0} icon={<Handshake className="w-5 h-5" />} />
            <KpiCard label="Pending Approvals" value={kpis?.pending_approvals ?? 0} icon={<Clock className="w-5 h-5" />} />
            <KpiCard label="Completed Collabs" value={kpis?.completed_collaborations ?? 0} icon={<CheckCircle2 className="w-5 h-5" />} />
            <KpiCard
              label="Total Campaign Spend"
              value={kpis?.total_campaign_spend ?? 0}
              prefix="₹"
              hint="Tracked paid records"
              icon={<IndianRupee className="w-5 h-5" />}
            />
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold">Campaign Performance</h2>
                  <p className="text-xs text-muted">Computed strictly from manually recorded collaboration metrics.</p>
                </div>
                <Link to="/brand/analytics" className="text-xs font-semibold text-accent hover:underline">
                  Full Analytics →
                </Link>
              </div>
              {!q.data?.campaign_performance?.length ? (
                <EmptyState
                  title="No campaign data recorded yet"
                  description="Launch your first campaign and record post metrics inside collaborations to track performance."
                  action={
                    <Link to="/brand/campaigns/new">
                      <Button size="sm">Create Campaign</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-3 bg-base/70 p-3 rounded-xl border border-white/5 text-center">
                    <div>
                      <p className="text-[11px] text-muted">Recorded Views</p>
                      <p className="text-base font-bold">{(perf?.total_views ?? 0).toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted">Engagements</p>
                      <p className="text-base font-bold">{(perf?.total_engagement ?? 0).toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted">Avg Eng. Rate</p>
                      <p className="text-base font-bold text-accent">{perf?.avg_engagement_rate ?? 0}%</p>
                    </div>
                  </div>

                  {q.data.campaign_performance.map((row) => (
                    <Link
                      key={row.campaign_id}
                      to={`/brand/campaigns/${row.campaign_id}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-base/50 border border-white/5 hover:border-primary/40 transition"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-sm truncate">{row.title}</p>
                          {row.is_sample && <SampleDataBadge />}
                        </div>
                        <p className="text-xs text-muted">
                          {row.collaborations} collaboration(s) ·{' '}
                          {row.has_data ? `${row.views.toLocaleString('en-IN')} views (${row.engagement_rate}% ER)` : 'No metrics recorded yet'}
                        </p>
                      </div>
                      <StatusPill status={row.status} />
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            <Card className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Quick Actions & Activity</h2>
                <Link to="/brand/applications" className="text-xs text-accent hover:underline">
                  View Applications
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link to="/brand/campaigns/new">
                  <Button variant="secondary" size="sm" className="w-full justify-start">
                    Create Campaign
                  </Button>
                </Link>
                <Link to="/brand/creators">
                  <Button variant="secondary" size="sm" className="w-full justify-start">
                    Find Creators
                  </Button>
                </Link>
                <Link to="/brand/applications">
                  <Button variant="secondary" size="sm" className="w-full justify-start">
                    View Applications
                  </Button>
                </Link>
                <Link to="/brand/collaborations">
                  <Button variant="secondary" size="sm" className="w-full justify-start">
                    Manage Collabs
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
                        <p className="font-semibold text-ink capitalize">{act.action.replace(/_/g, ' ')}</p>
                        <p className="text-muted">
                          {act.entity_type} #{act.entity_id}
                          {act.to_status ? ` → ${act.to_status.replace(/_/g, ' ')}` : ''}
                        </p>
                      </div>
                      <Badge tone="neutral">{formatDate(act.timestamp)}</Badge>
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
