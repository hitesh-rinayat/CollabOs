import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { User } from '../../types';
import { Badge, Button, Card, Input, useToast } from '../../components/ui';

export function LoginPage() {
  const [sp] = useSearchParams();
  const { setSessionUser } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Handle OAuth errors from URL params
  const oauthError = sp.get('oauth_error');
  useEffect(() => {
    if (oauthError) {
      const errorMessages: Record<string, string> = {
        access_denied: 'Google sign-in was cancelled.',
        google_not_configured: 'Google OAuth is not configured on the server.',
        missing_code_or_state: 'OAuth flow incomplete. Please try again.',
        invalid_oauth_state: 'Invalid OAuth state. Please try again.',
        google_exchange_failed: 'Failed to exchange authorization code with Google.',
        missing_access_token: 'No access token received from Google.',
        unverified_google_email: 'Your Google email is not verified.',
        account_inactive: 'Your account is inactive. Please contact support.',
      };
      const msg = errorMessages[oauthError] || 'Google sign-in failed. Please try again.';
      setError(msg);
      toast.push(msg, 'error');
      // Clean URL
      window.history.replaceState({}, '', '/login');
    }
  }, [oauthError, toast]);

  const providersQ = useQuery({
    queryKey: ['auth-providers'],
    queryFn: () => api<{ google_oauth_enabled: boolean; smtp_configured: boolean }>('/auth/providers'),
  });

  const healthQ = useQuery({
    queryKey: ['health'],
    queryFn: () => api<{ status: string; demo_accounts: boolean }>('/health'),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = await api<User>('/auth/login', 'POST', { email, password });
      setSessionUser(u);
      toast.push(`Signed in as ${u.full_name}`, 'success');
      const ret = sp.get('return');
      if (ret) {
        try {
          const decodedRet = decodeURIComponent(ret);
          if (decodedRet.startsWith(`/${u.role}/`)) {
            window.location.href = decodedRet;
            return;
          }
        } catch {
          // If decode fails, just use default
        }
      }
      window.location.href = `/${u.role}/overview`;
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.push(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Demo@12345');
  };

  const handleGoogleLogin = (role: string = 'brand') => {
    window.location.href = `/api/auth/google/login?role=${role}`;
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <Card className="p-7 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Account Access</p>
          <h1 className="text-2xl font-extrabold text-ink">Welcome back</h1>
          <p className="text-sm text-muted">Sign in to open your Brand or Creator workspace.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
          />
          {error && (
            <p role="alert" className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-xl px-3 py-2">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign In'}
          </Button>

          <div className="flex items-center justify-between text-xs">
            <Link to="/forgot-password" className="text-accent hover:underline">
              Forgot password?
            </Link>
          </div>
        </form>

        {providersQ.data?.google_oauth_enabled && (
          <div className="space-y-3">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-base px-2 text-muted">Or continue with</span>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => handleGoogleLogin('brand')}
            >
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Sign in with Google
            </Button>
          </div>
        )}

        <p className="text-xs text-muted text-center">
          New to CollabOS AI?{' '}
          <Link to="/register" className="text-accent font-semibold hover:underline">
            Create an account
          </Link>
        </p>
      </Card>

      {healthQ.data?.demo_accounts && (
        <Card className="space-y-3 border-warning/30 bg-warning/5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-warning">Sample Demo Accounts</span>
            <Badge tone="warning">SAMPLE DATA</Badge>
          </div>
          <p className="text-xs text-muted">One-click fill for seeded Nagpur demo accounts (password: Demo@12345):</p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => fillDemo('brand@demo.collabos.ai')}>
              Fill Brand Demo
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => fillDemo('creator@demo.collabos.ai')}>
              Fill Creator Demo
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
