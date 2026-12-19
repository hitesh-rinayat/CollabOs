import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Bookmark,
  Bot,
  Briefcase,
  Compass,
  CreditCard,
  FileCheck2,
  FolderKanban,
  Handshake,
  Home,
  Layers3,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  PlusCircle,
  Settings,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { Button, NotificationBell, cn } from '../ui';

const BRAND_NAV = [
  { to: '/brand/overview', label: 'Overview', icon: Home },
  { to: '/brand/campaigns', label: 'Campaigns', icon: Briefcase },
  { to: '/brand/campaigns/new', label: 'Create Campaign', icon: PlusCircle },
  { to: '/brand/creators', label: 'Find Creators', icon: Users },
  { to: '/brand/shortlist', label: 'Shortlist', icon: Bookmark },
  { to: '/brand/applications', label: 'Applications', icon: FileCheck2 },
  { to: '/brand/collaborations', label: 'Collaborations', icon: Handshake },
  { to: '/brand/messages', label: 'Messages', icon: MessageSquare },
  { to: '/brand/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/brand/payments', label: 'Payments', icon: CreditCard },
  { to: '/brand/ai-assistant', label: 'AI Assistant', icon: Bot },
  { to: '/brand/notifications', label: 'Notifications', icon: Bell },
  { to: '/brand/settings', label: 'Settings', icon: Settings },
];

const CREATOR_NAV = [
  { to: '/creator/overview', label: 'Overview', icon: Home },
  { to: '/creator/campaigns', label: 'Discover Campaigns', icon: Compass },
  { to: '/creator/applications', label: 'Applications', icon: FileCheck2 },
  { to: '/creator/invitations', label: 'Invitations', icon: Mail },
  { to: '/creator/collaborations', label: 'Collaborations', icon: Handshake },
  { to: '/creator/submissions', label: 'Submissions', icon: FolderKanban },
  { to: '/creator/earnings', label: 'Earnings', icon: CreditCard },
  { to: '/creator/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/creator/studio', label: 'AI Creator Studio', icon: Sparkles },
  { to: '/creator/video-analyzer', label: 'Video Analyzer', icon: Video },
  { to: '/creator/portfolio', label: 'Portfolio', icon: Users },
  { to: '/creator/notifications', label: 'Notifications', icon: Bell },
  { to: '/creator/settings', label: 'Settings', icon: Settings },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!user) return null;
  const items = user.role === 'brand' ? BRAND_NAV : CREATOR_NAV;
  const displayTitle =
    user.role === 'brand' ? user.profile?.business_name || user.full_name : user.profile?.display_name || user.full_name;

  return (
    <div className="min-h-screen flex flex-col bg-base text-ink">
      <header className="sticky top-0 z-40 h-16 glass-surface border-b border-white/10 px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            className="lg:hidden min-h-[42px] min-w-[42px] rounded-xl border border-white/10 flex items-center justify-center text-ink"
            aria-label="Open workspace sidebar"
            onClick={() => setDrawerOpen(!drawerOpen)}
          >
            {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link to="/" className="flex items-center gap-2 font-extrabold text-base sm:text-lg shrink-0 text-ink">
            <Layers3 className="w-5 h-5 text-accent" />
            <span>
              CollabOS <span className="text-accent">AI</span>
            </span>
          </Link>
          <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded-md bg-primary/20 text-[#C9B8FF] uppercase font-bold tracking-wider">
            {user.role}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/how-it-works" className="hidden md:inline-block text-xs text-muted hover:text-ink px-2">
            Workflow Guide
          </Link>
          <NotificationBell role={user.role} />
          <div className="hidden sm:block text-right">
            <p className="text-xs font-semibold text-ink truncate max-w-[160px]">{displayTitle}</p>
            <p className="text-[11px] text-muted">{user.city}</p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              await logout();
              window.location.href = '/login';
            }}
            aria-label="Log out"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Log out</span>
          </Button>
        </div>
      </header>

      <div className="flex-1 flex relative">
        <aside
          className={cn(
            'w-64 shrink-0 border-r border-white/10 bg-surface/60 p-4 space-y-1',
            drawerOpen ? 'fixed inset-y-16 left-0 z-40 bg-surface overflow-y-auto block' : 'hidden lg:block'
          )}
        >
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
            {user.role} Workspace
          </p>
          {items.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.to ||
              (item.to !== `/${user.role}/overview` &&
                pathname.startsWith(item.to + '/') &&
                !items.some((o) => o.to !== item.to && pathname === o.to));
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition min-h-[42px]',
                  active
                    ? 'bg-primary/20 text-white border border-primary/40'
                    : 'text-muted hover:text-ink hover:bg-white/5 border border-transparent'
                )}
              >
                <Icon className={cn('w-4 h-4 shrink-0', active ? 'text-accent' : '')} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">{children}</main>
      </div>
    </div>
  );
}
