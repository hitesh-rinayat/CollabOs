import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { User } from '../../types';
import { Badge, Button, Card, Input, useToast } from '../../components/ui';

export function LoginPage() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { setSessionUser } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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
      if (ret && ret.startsWith(`/${u.role}/`)) {
        nav(ret);
      } else {
        nav(`/${u.role}/overview`);
      }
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
        </form>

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
