import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useMetaCategories } from '../../hooks/useMetaCategories';
import { User, UserRole } from '../../types';
import { Badge, Button, Card, Input, Select, Textarea, useToast } from '../../components/ui';

export function GoogleOnboardingPage() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { setSessionUser } = useAuth();
  const toast = useToast();
  const metaQ = useMetaCategories();

  const industries = metaQ.data?.industries ?? ['Food & Cafe', 'Fashion & Apparel', 'Fitness & Wellness', 'Beauty & Salon', 'Hospitality & Travel', 'D2C & Lifestyle'];
  const niches = metaQ.data?.niches ?? ['Food', 'Fashion', 'Fitness', 'Travel', 'Lifestyle', 'Beauty', 'Music & Entertainment', 'Tech & Gadgets'];

  const [token, setToken] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleFullName, setGoogleFullName] = useState('');
  const [preferredRole, setPreferredRole] = useState<UserRole>('brand');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Profile fields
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

  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const tokenParam = sp.get('token');
    if (!tokenParam) {
      nav('/login');
      return;
    }
    setToken(tokenParam);

    // Fetch onboarding info
    api<{ email: string; full_name: string; preferred_role: string }>(`/auth/google/onboarding-info?token=${tokenParam}`)
      .then((data) => {
        setGoogleEmail(data.email);
        setGoogleFullName(data.full_name);
        setPreferredRole((data.preferred_role as UserRole) || 'brand');
        setBusinessName(data.full_name);
        setDisplayName(data.full_name);
        setContactPerson(data.full_name);
        setLoading(false);
      })
      .catch((err) => {
        setError((err as Error).message);
        toast.push((err as Error).message, 'error');
        setTimeout(() => window.location.href = '/login', 2000);
      });
  }, [sp, nav, toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const audienceInfo: Record<string, string> = {};
      if (audienceAge.trim()) audienceInfo.age_range = audienceAge.trim();
      if (audienceGender.trim()) audienceInfo.gender_split = audienceGender.trim();
      if (audienceTopCity.trim()) audienceInfo.top_city = audienceTopCity.trim();

      const profile =
        preferredRole === 'brand'
          ? {
              business_name: businessName || googleFullName,
              category,
              description,
              location: location || `${city}, ${state}`,
              website,
              social_url: socialUrl,
              contact_person: contactPerson || googleFullName,
              contact_phone: contactPhone,
            }
          : {
              display_name: displayName || googleFullName,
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

      const u = await api<User>('/auth/google/complete', 'POST', {
        onboarding_token: token,
        role: preferredRole,
        full_name: googleFullName,
        city,
        state,
        profile,
      });
      setSessionUser(u);
      toast.push('Account created with Google! Welcome to CollabOS AI.', 'success');
      window.location.href = `/${u.role}/overview`;
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.push(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10">
        <Card className="p-8 text-center">
          <p className="text-muted">Loading your Google profile...</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Google Onboarding</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Complete your profile</h1>
          <p className="text-sm text-muted">
            Signed in as <span className="text-accent font-semibold">{googleEmail}</span>. Please complete your profile to continue.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {(['brand', 'creator'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setPreferredRole(r)}
              className={`p-4 rounded-2xl border text-left transition ${
                preferredRole === r ? 'bg-primary/20 border-primary text-white' : 'bg-base border-white/10 text-muted hover:text-ink'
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
            <Input label="Full name" required value={googleFullName} disabled />
            <Input label="Email" type="email" required value={googleEmail} disabled />
            <div className="grid grid-cols-2 gap-2">
              <Input label="City" required value={city} onChange={(e) => setCity(e.target.value)} />
              <Input label="State" required value={state} onChange={(e) => setState(e.target.value)} />
            </div>
          </div>

          <hr className="border-white/10" />

          {preferredRole === 'brand' ? (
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
            {busy ? 'Creating account…' : `Create ${preferredRole} account`}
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
