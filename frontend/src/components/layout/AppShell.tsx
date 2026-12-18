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

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [mobileMenu, setMobileMenu] = useState(false);
  const nav = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-base text-ink">
      <header className="sticky top-0 z-40 glass-surface border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 font-extrabold text-lg tracking-tight shrink-0">
            <Layers3 className="w-6 h-6 text-accent" />
            <span>
              CollabOS <span className="text-accent">AI</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-muted">
            <Link to="/explore/creators" className="hover:text-ink transition">
              Explore Creators
            </Link>
            <Link to="/explore/campaigns" className="hover:text-ink transition">
              Discover Campaigns
            </Link>
            <Link to="/how-it-works" className="hover:text-ink transition">
              How It Works
            </Link>
            <Link to="/for-brands" className="hover:text-ink transition">
              For Brands
            </Link>
            <Link to="/for-creators" className="hover:text-ink transition">
              For Creators
            </Link>
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            {user ? (
              <>
                <Link to={`/${user.role}/overview`}>
                  <Button size="sm">Open Workspace</Button>
                </Link>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await logout();
                    nav('/');
                  }}
                >
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button size="sm" variant="ghost">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-white/10"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenu && (
          <div className="lg:hidden border-t border-white/10 px-4 py-4 space-y-2 bg-surface">
            <Link to="/explore/creators" onClick={() => setMobileMenu(false)} className="block py-2 text-sm">
              Explore Creators
            </Link>
            <Link to="/explore/campaigns" onClick={() => setMobileMenu(false)} className="block py-2 text-sm">
              Discover Campaigns
            </Link>
            <Link to="/how-it-works" onClick={() => setMobileMenu(false)} className="block py-2 text-sm">
              How It Works
            </Link>
            <Link to="/for-brands" onClick={() => setMobileMenu(false)} className="block py-2 text-sm">
              For Brands
            </Link>
            <Link to="/for-creators" onClick={() => setMobileMenu(false)} className="block py-2 text-sm">
              For Creators
            </Link>
            <div className="pt-2 flex gap-2">
              {user ? (
                <Link to={`/${user.role}/overview`} className="flex-1" onClick={() => setMobileMenu(false)}>
                  <Button className="w-full">Open Workspace</Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" className="flex-1" onClick={() => setMobileMenu(false)}>
                    <Button variant="ghost" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setMobileMenu(false)}>
                    <Button className="w-full">Get Started</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10 py-10 px-4 sm:px-6 bg-surface/40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted">
          <div className="space-y-1">
            <p className="font-bold text-ink text-sm">CollabOS AI</p>
            <p>Where Local Brands Meet Regional Creators. Where Collaborations Become Business.</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link to="/explore/creators" className="hover:text-ink">
              Creators
            </Link>
            <Link to="/explore/campaigns" className="hover:text-ink">
              Campaigns
            </Link>
            <Link to="/how-it-works" className="hover:text-ink">
              Workflow
            </Link>
            <Link to="/login" className="hover:text-ink">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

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
            className="lg:hidden min-h-[42px] min-w-[42px] rounded-xl border border-white/10 flex items-center justify-center"
            aria-label="Open workspace sidebar"
            onClick={() => setDrawerOpen(!drawerOpen)}
          >
            {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link to="/" className="flex items-center gap-2 font-extrabold text-base sm:text-lg shrink-0">
            <Layers3 className="w-5 h-5 text-accent" />
            <span>
              CollabOS <span className="text-accent">AI</span>
            </span>
          </Link>
          <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded-md bg-primary/20 text-primary-glow uppercase font-bold tracking-wider">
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
              nav('/');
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
            const active = pathname === item.to || (item.to !== `/${user.role}/overview` && pathname.startsWith(item.to + '/') && !items.some((o) => o.to !== item.to && pathname === o.to));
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
