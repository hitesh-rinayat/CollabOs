import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layers3, Menu, X } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { Button } from '../ui';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [mobileMenu, setMobileMenu] = useState(false);
  const nav = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-base text-ink">
      <header className="sticky top-0 z-40 glass-surface border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 font-extrabold text-lg tracking-tight shrink-0 text-ink">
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
                    window.location.href = '/login';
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
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-white/10 text-ink"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenu && (
          <div className="lg:hidden border-t border-white/10 px-4 py-4 space-y-2 bg-surface text-ink">
            <Link to="/explore/creators" onClick={() => setMobileMenu(false)} className="block py-2 text-sm text-ink hover:text-accent">
              Explore Creators
            </Link>
            <Link to="/explore/campaigns" onClick={() => setMobileMenu(false)} className="block py-2 text-sm text-ink hover:text-accent">
              Discover Campaigns
            </Link>
            <Link to="/how-it-works" onClick={() => setMobileMenu(false)} className="block py-2 text-sm text-ink hover:text-accent">
              How It Works
            </Link>
            <Link to="/for-brands" onClick={() => setMobileMenu(false)} className="block py-2 text-sm text-ink hover:text-accent">
              For Brands
            </Link>
            <Link to="/for-creators" onClick={() => setMobileMenu(false)} className="block py-2 text-sm text-ink hover:text-accent">
              For Creators
            </Link>
            <div className="pt-2 flex gap-2">
              {user ? (
                <>
                  <Link to={`/${user.role}/overview`} className="flex-1" onClick={() => setMobileMenu(false)}>
                    <Button className="w-full">Open Workspace</Button>
                  </Link>
                  <Button
                    variant="ghost"
                    className="w-full"
                    onClick={async () => {
                      await logout();
                      setMobileMenu(false);
                      window.location.href = '/login';
                    }}
                  >
                    Log out
                  </Button>
                </>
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
