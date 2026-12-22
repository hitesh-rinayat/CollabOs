import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { User, UserRole } from '../../types';
import { Badge, Button, Card, Input, Select, Textarea, useToast } from '../../components/ui';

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
    queryFn: () =>
      api<{
        status: string;
        demo_accounts: boolean;
        demo_credentials?: { brand_email: string; creator_email: string; password: string } | null;
      }>('/health'),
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
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword(healthQ.data?.demo_credentials?.password ?? '');
  };
  const demoCredentials = healthQ.data?.demo_accounts ? healthQ.data.demo_credentials : undefined;

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <Card className="p-7 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Account Access</p>
          <h1 className="text-2xl font-extrabold">Welcome back</h1>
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

      {demoCredentials && (
        <Card className="space-y-3 border-warning/30 bg-warning/5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-warning">Sample Demo Accounts</span>
            <Badge tone="warning">SAMPLE DATA</Badge>
          </div>
          <p className="text-xs text-muted">One-click fill for seeded development demo accounts.</p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => fillDemo(demoCredentials.brand_email)}>
              Fill Brand Demo
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => fillDemo(demoCredentials.creator_email)}>
              Fill Creator Demo
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

export function RegisterPage() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { setSessionUser } = useAuth();
  const toast = useToast();

  const [role, setRole] = useState<UserRole>(sp.get('type') === 'creator' ? 'creator' : 'brand');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Nagpur');
  const [state, setState] = useState('Maharashtra');

  // Brand fields
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState('Food & Cafe');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [website, setWebsite] = useState('');
  const [socialUrl, setSocialUrl] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  // Creator fields
  const [displayName, setDisplayName] = useState('');
  const [niche, setNiche] = useState('Food');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [followers, setFollowers] = useState('12000');
  const [avgViews, setAvgViews] = useState('8000');
  const [engagementRate, setEngagementRate] = useState('4.5');
  const [languages, setLanguages] = useState('Hindi, English');
  const [collabPreferences, setCollabPreferences] = useState('');
  const [startingBudget, setStartingBudget] = useState('4000');
  const [portfolioLinks, setPortfolioLinks] = useState('');
  const [bio, setBio] = useState('');

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include a letter and a number.');
      return;
    }
    setBusy(true);
    try {
      const profile =
        role === 'brand'
          ? {
              business_name: businessName || fullName,
              category,
              description,
              location: location || `${city}, ${state}`,
              website,
              social_url: socialUrl,
              contact_person: contactPerson || fullName,
              contact_phone: contactPhone,
            }
          : {
              display_name: displayName || fullName,
              niche,
              instagram_url: instagramUrl,
              youtube_url: youtubeUrl,
              followers: Number(followers) || 0,
              avg_views: Number(avgViews) || 0,
              engagement_rate: Number(engagementRate) || 0,
              languages: languages
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean),
              collab_preferences: collabPreferences,
              starting_budget: startingBudget ? Number(startingBudget) : null,
              portfolio_links: portfolioLinks
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean),
              bio,
            };

      const u = await api<User>('/auth/register', 'POST', {
        email,
        password,
        role,
        full_name: fullName,
        city,
        state,
        profile,
      });
      setSessionUser(u);
      toast.push('Account created! Welcome to CollabOS AI.', 'success');
      const ret = sp.get('return');
      if (ret && ret.startsWith(`/${u.role}/`)) {
        nav(ret);
      } else {
        nav(`/${u.role}/overview`);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Onboarding</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Create your CollabOS AI account</h1>
          <p className="text-sm text-muted">Choose your account role first, then complete your profile.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {(['brand', 'creator'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`p-4 rounded-2xl border text-left transition ${
                role === r ? 'bg-primary/20 border-primary text-white' : 'bg-base border-white/10 text-muted hover:text-ink'
              }`}
            >
              <p className="font-bold capitalize text-base">{r} Account</p>
              <p className="text-xs text-muted mt-0.5">
                {r === 'brand' ? 'Launch campaigns & hire regional creators' : 'Apply to campaigns & manage collaborations'}
              </p>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Full name" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Aarav Deshmukh" />
            <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@domain.com" />
            <Input
              label="Password"
              type="password"
              required
              hint="Min 8 chars, with at least 1 letter and 1 number"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input label="City" required value={city} onChange={(e) => setCity(e.target.value)} />
              <Input label="State" required value={state} onChange={(e) => setState(e.target.value)} />
            </div>
          </div>

          <hr className="border-white/10" />

          {role === 'brand' ? (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-ink">Brand Profile Details</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Business name"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Orange City Roasters"
                />
                <Select
                  label="Business category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  options={[
                    'Food & Cafe',
                    'Fashion & Apparel',
                    'Fitness & Wellness',
                    'Beauty & Salon',
                    'Hospitality & Travel',
                    'D2C & Lifestyle',
                    'Events & Entertainment',
                    'Retail & Local Business',
                  ]}
                />
                <Input label="Business location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Dharampeth, Nagpur" />
                <Input label="Website URL (optional)" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." />
                <Input label="Social profile URL (optional)" value={socialUrl} onChange={(e) => setSocialUrl(e.target.value)} placeholder="https://instagram.com/..." />
                <Input label="Contact person" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
                <Input label="Contact phone (optional)" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+91-..." />
              </div>
              <Textarea
                label="Business description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell creators about your brand and products..."
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-ink">Creator Profile Details</h2>
                <Badge tone="neutral">Stats marked Self-reported</Badge>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Creator display name"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Aarav Eats Nagpur"
                />
                <Select
                  label="Main niche"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  options={['Food', 'Fashion', 'Fitness', 'Travel', 'Lifestyle', 'Beauty', 'Music & Entertainment', 'Tech & Gadgets']}
                />
                <Input label="Instagram URL (optional)" value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} placeholder="https://instagram.com/..." />
                <Input label="YouTube URL (optional)" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} placeholder="https://youtube.com/..." />
                <Input label="Followers (self-reported)" type="number" min={0} value={followers} onChange={(e) => setFollowers(e.target.value)} />
                <Input label="Average views (self-reported)" type="number" min={0} value={avgViews} onChange={(e) => setAvgViews(e.target.value)} />
                <Input label="Engagement rate % (self-reported)" type="number" step="0.1" min={0} value={engagementRate} onChange={(e) => setEngagementRate(e.target.value)} />
                <Input label="Starting budget ₹ (optional)" type="number" min={0} value={startingBudget} onChange={(e) => setStartingBudget(e.target.value)} />
                <Input label="Content languages (comma separated)" value={languages} onChange={(e) => setLanguages(e.target.value)} />
                <Input label="Portfolio links (comma separated URLs)" value={portfolioLinks} onChange={(e) => setPortfolioLinks(e.target.value)} placeholder="https://..." />
              </div>
              <Input
                label="Collaboration preferences"
                value={collabPreferences}
                onChange={(e) => setCollabPreferences(e.target.value)}
                placeholder="Cafe reviews, paid reels, product + fee..."
              />
              <Textarea label="Bio" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Describe your audience and content style..." />
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-xl px-3 py-2">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? 'Creating account…' : `Create ${role} account`}
          </Button>
        </form>

        <p className="text-xs text-muted text-center">
          Already registered?{' '}
          <Link to="/login" className="text-accent font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
