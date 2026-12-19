import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useMetaCategories } from '../../hooks/useMetaCategories';
import { User, UserRole } from '../../types';
import { Badge, Button, Card, Input, Select, Textarea, useToast } from '../../components/ui';

export function RegisterPage() {
  const [sp] = useSearchParams();
  const { setSessionUser } = useAuth();
  const toast = useToast();
  const metaQ = useMetaCategories();

  const providersQ = useQuery({
    queryKey: ['auth-providers'],
    queryFn: () => api<{ google_oauth_enabled: boolean; smtp_configured: boolean }>('/auth/providers'),
  });

  const industries = metaQ.data?.industries ?? ['Food & Cafe', 'Fashion & Apparel', 'Fitness & Wellness', 'Beauty & Salon', 'Hospitality & Travel', 'D2C & Lifestyle'];
  const niches = metaQ.data?.niches ?? ['Food', 'Fashion', 'Fitness', 'Travel', 'Lifestyle', 'Beauty', 'Music & Entertainment', 'Tech & Gadgets'];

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
  const [audienceAge, setAudienceAge] = useState('');
  const [audienceGender, setAudienceGender] = useState('');
  const [audienceTopCity, setAudienceTopCity] = useState('');
  const [bio, setBio] = useState('');

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      const msg = 'Password must be at least 8 characters and include a letter and a number.';
      setError(msg);
      toast.push(msg, 'error');
      return;
    }
    setBusy(true);
    try {
      const audienceInfo: Record<string, string> = {};
      if (audienceAge.trim()) audienceInfo.age_range = audienceAge.trim();
      if (audienceGender.trim()) audienceInfo.gender_split = audienceGender.trim();
      if (audienceTopCity.trim()) audienceInfo.top_city = audienceTopCity.trim();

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
              audience_info: audienceInfo,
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

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Onboarding</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Create your CollabOS AI account</h1>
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
              <p className="font-bold capitalize text-base text-ink">{r} Account</p>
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
                <Select label="Business category" value={category} onChange={(e) => setCategory(e.target.value)} options={industries} />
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
                <Select label="Main niche" value={niche} onChange={(e) => setNiche(e.target.value)} options={niches} />
                <Input label="Instagram URL (optional)" value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} placeholder="https://instagram.com/..." />
                <Input label="YouTube URL (optional)" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} placeholder="https://youtube.com/..." />
                <Input label="Followers (self-reported)" type="number" min={0} value={followers} onChange={(e) => setFollowers(e.target.value)} />
                <Input label="Average views (self-reported)" type="number" min={0} value={avgViews} onChange={(e) => setAvgViews(e.target.value)} />
                <Input label="Engagement rate % (self-reported)" type="number" step="0.1" min={0} value={engagementRate} onChange={(e) => setEngagementRate(e.target.value)} />
                <Input label="Starting budget ₹ (optional)" type="number" min={0} value={startingBudget} onChange={(e) => setStartingBudget(e.target.value)} />
                <Input label="Content languages (comma separated)" value={languages} onChange={(e) => setLanguages(e.target.value)} />
                <Input label="Portfolio links (comma separated URLs)" value={portfolioLinks} onChange={(e) => setPortfolioLinks(e.target.value)} placeholder="https://..." />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <Input label="Audience age range (optional)" value={audienceAge} onChange={(e) => setAudienceAge(e.target.value)} placeholder="18-30" />
                <Input label="Audience gender split (optional)" value={audienceGender} onChange={(e) => setAudienceGender(e.target.value)} placeholder="55% F / 45% M" />
                <Input label="Audience top city (optional)" value={audienceTopCity} onChange={(e) => setAudienceTopCity(e.target.value)} placeholder="Nagpur" />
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

        {providersQ.data?.google_oauth_enabled && (
          <div className="space-y-3">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-base px-2 text-muted">Or sign up with</span>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => (window.location.href = `/api/auth/google/login?role=${role}`)}
            >
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Sign up with Google
            </Button>
          </div>
        )}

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
