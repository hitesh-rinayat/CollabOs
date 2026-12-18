import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { api, formatDate } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  SampleDataBadge,
  Skeleton,
  Textarea,
  useToast,
} from '../../components/ui';

export function NotificationsPage() {
  const qc = useQueryClient();
  const toast = useToast();

  const q = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api<{ unread_count: number; items: any[] }>('/notifications'),
  });

  const markOne = async (id: number) => {
    await api(`/notifications/${id}/read`, 'POST');
    qc.invalidateQueries({ queryKey: ['notifications'] });
  };

  const markAll = async () => {
    await api('/notifications/read-all', 'POST');
    qc.invalidateQueries({ queryKey: ['notifications'] });
    toast.push('All notifications marked as read.', 'success');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">In-App Inbox</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Notifications</h1>
        </div>
        {(q.data?.unread_count ?? 0) > 0 && (
          <Button size="sm" variant="secondary" onClick={markAll}>
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </Button>
        )}
      </div>

      {q.isPending ? (
        <Skeleton className="h-52" />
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
                  <span className="font-bold text-sm">{n.title}</span>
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

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const nav = useNavigate();
  const toast = useToast();

  if (!user) return null;
  const p = user.profile || {};

  // Brand profile fields
  const [businessName, setBusinessName] = useState(p.business_name || '');
  const [category, setCategory] = useState(p.category || 'Food & Cafe');
  const [location, setLocation] = useState(p.location || '');
  const [website, setWebsite] = useState(p.website || '');
  const [socialUrl, setSocialUrl] = useState(p.social_url || '');
  const [description, setDescription] = useState(p.description || '');
  const [city, setCity] = useState(user.city || '');
  const [state, setState] = useState(user.state || '');

  // Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Notification prefs
  const [inApp, setInApp] = useState(user.notification_prefs?.in_app_enabled ?? true);
  const [deadlineReminders, setDeadlineReminders] = useState(user.notification_prefs?.deadline_reminders ?? true);
  const [paymentReminders, setPaymentReminders] = useState(user.notification_prefs?.payment_reminders ?? true);

  // Local UI preferences (explicitly allowed in localStorage per Section 17)
  const [compactMode, setCompactMode] = useState(() => localStorage.getItem('collabos_compact') === 'true');

  const saveBrandProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/brands/me', 'PUT', {
        city,
        state,
        business_name: businessName,
        category,
        location,
        website,
        social_url: socialUrl,
        description,
      });
      await refreshUser();
      toast.push('Brand profile updated!', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const changePw = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/auth/change-password', 'POST', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      toast.push('Password updated successfully.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const savePrefs = async () => {
    await api('/auth/notification-prefs', 'PUT', {
      in_app_enabled: inApp,
      deadline_reminders: deadlineReminders,
      payment_reminders: paymentReminders,
    });
    await refreshUser();
    toast.push('In-app notification preferences saved.', 'success');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Account & Preferences</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Settings</h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="primary" className="uppercase">
            Account Type: {user.role} (Read-only)
          </Badge>
          {user.is_sample && <SampleDataBadge />}
        </div>
      </div>

      {user.role === 'brand' ? (
        <Card>
          <form onSubmit={saveBrandProfile} className="space-y-4">
            <h2 className="font-bold text-base">Brand Profile</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <Input label="Business name" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              <Input label="Category" required value={category} onChange={(e) => setCategory(e.target.value)} />
              <Input label="City" required value={city} onChange={(e) => setCity(e.target.value)} />
              <Input label="State" required value={state} onChange={(e) => setState(e.target.value)} />
              <Input label="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
              <Input label="Website URL" value={website} onChange={(e) => setWebsite(e.target.value)} />
              <Input label="Social URL" value={socialUrl} onChange={(e) => setSocialUrl(e.target.value)} />
            </div>
            <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
            <Button type="submit" size="sm">
              Save Brand Profile
            </Button>
          </form>
        </Card>
      ) : (
        <Card className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-base">Creator Profile & Portfolio</h2>
            <p className="text-xs text-muted">Edit your niche, self-reported metrics, bio, and portfolio links.</p>
          </div>
          <Link to="/creator/portfolio">
            <Button size="sm" variant="secondary">
              Edit Creator Portfolio
            </Button>
          </Link>
        </Card>
      )}

      <Card className="space-y-4">
        <h2 className="font-bold text-base">Notification Preferences</h2>
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={inApp} onChange={(e) => setInApp(e.target.checked)} />
            In-app notifications enabled
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={deadlineReminders} onChange={(e) => setDeadlineReminders(e.target.checked)} />
            48-hour upcoming deliverable deadline reminders
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={paymentReminders} onChange={(e) => setPaymentReminders(e.target.checked)} />
            Overdue payment tracker reminders
          </label>
        </div>
        <Button size="sm" variant="secondary" onClick={savePrefs}>
          Save Preferences
        </Button>

        <div className="pt-3 border-t border-white/10 space-y-2 text-xs text-muted">
          <p className="font-bold uppercase tracking-wider">External Channels</p>
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-base border border-white/5 opacity-70">
            <span>Email Notifications</span>
            <Badge>Coming soon (not connected)</Badge>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-base border border-white/5 opacity-70">
            <span>WhatsApp Alerts</span>
            <Badge>Coming soon (not connected)</Badge>
          </div>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-bold text-base">Change Password</h2>
        <form onSubmit={changePw} className="grid sm:grid-cols-2 gap-3">
          <Input label="Current password" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          <Input label="New password (8+ chars, letter + number)" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <div>
            <Button type="submit" size="sm">
              Update Password
            </Button>
          </div>
        </form>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={compactMode}
            onChange={(e) => {
              setCompactMode(e.target.checked);
              localStorage.setItem('collabos_compact', String(e.target.checked));
              toast.push('UI preference saved locally.', 'info');
            }}
          />
          Compact workspace density (saved locally)
        </label>
        <Button
          variant="danger"
          size="sm"
          onClick={async () => {
            await logout();
            nav('/');
          }}
        >
          Sign Out
        </Button>
      </Card>
    </div>
  );
}
