import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { api, formatDate } from '../../lib/api';
import { Badge, Button, Card, EmptyState, ErrorState, Skeleton, useToast } from '../../components/ui';

export function NotificationsPage() {
  const qc = useQueryClient();
  const toast = useToast();

  const q = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api<{ unread_count: number; items: any[] }>('/notifications'),
  });

  const markOne = async (id: number) => {
    try {
      await api(`/notifications/${id}/read`, 'POST');
      qc.invalidateQueries({ queryKey: ['notifications'] });
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const markAll = async () => {
    try {
      await api('/notifications/read-all', 'POST');
      qc.invalidateQueries({ queryKey: ['notifications'] });
      toast.push('All notifications marked as read.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">In-App Inbox</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Notifications</h1>
        </div>
        {(q.data?.unread_count ?? 0) > 0 && (
          <Button size="sm" variant="secondary" onClick={markAll}>
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </Button>
        )}
      </div>

      {q.isPending ? (
        <Skeleton className="h-52" />
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : !q.data?.items?.length ? (
        <EmptyState title="No notifications yet" description="Updates on applications, revisions, deadlines, and payments appear here." />
      ) : (
        <div className="space-y-2.5">
          {q.data.items.map((n) => (
            <Card
              key={n.id}
              className={`flex flex-wrap items-center justify-between gap-3 ${
                n.is_read ? 'opacity-75' : 'border-primary/40 bg-primary/5'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-accent" />
                  <span className="font-bold text-sm text-ink">{n.title}</span>
                  {!n.is_read && <Badge tone="primary">New</Badge>}
                </div>
                <p className="text-xs text-muted">{n.body}</p>
                <p className="text-[11px] text-muted">{formatDate(n.created_at)}</p>
              </div>
              <div className="flex gap-2">
                {n.link && (
                  <Link to={n.link} onClick={() => !n.is_read && markOne(n.id)}>
                    <Button size="sm" variant="secondary">
                      Open
                    </Button>
                  </Link>
                )}
                {!n.is_read && (
                  <Button size="sm" variant="ghost" onClick={() => markOne(n.id)}>
                    Mark Read
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
