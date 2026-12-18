import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useToast } from './Toast';
import { cn } from './utils';

export function NotificationBell({ role }: { role: 'brand' | 'creator' }) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const toast = useToast();

  const q = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api<{ unread_count: number; items: any[] }>('/notifications'),
    refetchInterval: 30_000,
  });

  const unread = q.data?.unread_count ?? 0;
  const items = q.data?.items?.slice(0, 5) ?? [];

  const markRead = async (id: number) => {
    try {
      await api(`/notifications/${id}/read`, 'POST');
      qc.invalidateQueries({ queryKey: ['notifications'] });
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notifications"
        onClick={() => setOpen(!open)}
        className="relative min-h-[42px] min-w-[42px] rounded-xl border border-white/10 bg-surface flex items-center justify-center hover:border-accent/50"
      >
        <Bell className="w-4 h-4 text-ink" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 px-1.5 min-w-[18px] h-[18px] rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-surface border border-white/15 rounded-2xl shadow-2xl p-3 z-50 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">Notifications</span>
            <Link to={`/${role}/notifications`} onClick={() => setOpen(false)} className="text-xs text-accent hover:underline">
              View all
            </Link>
          </div>
          {q.isError ? (
            <p className="text-xs text-danger py-3 text-center">Could not load notifications.</p>
          ) : items.length === 0 ? (
            <p className="text-xs text-muted py-4 text-center">No notifications yet.</p>
          ) : (
            <div className="space-y-1.5 max-h-72 overflow-y-auto">
              {items.map((n) => (
                <Link
                  key={n.id}
                  to={n.link || `/${role}/notifications`}
                  onClick={() => {
                    if (!n.is_read) markRead(n.id);
                    setOpen(false);
                  }}
                  className={cn(
                    'block p-2.5 rounded-xl border text-xs space-y-0.5 transition',
                    n.is_read ? 'bg-base/40 border-white/5 text-muted' : 'bg-primary/10 border-primary/30 text-ink'
                  )}
                >
                  <p className="font-semibold text-ink">{n.title}</p>
                  <p className="line-clamp-2 text-muted">{n.body}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
