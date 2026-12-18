import React, { useState } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useMetaCategories } from '../../hooks/useMetaCategories';
import { Button, Card, Input, Select, SelfReportedBadge, Textarea, useToast } from '../../components/ui';

export function CreatorPortfolioPage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const metaQ = useMetaCategories();
  const p = user?.profile || {};

  const niches = metaQ.data?.niches ?? ['Food', 'Fashion', 'Fitness', 'Travel', 'Lifestyle', 'Beauty', 'Music & Entertainment', 'Tech & Gadgets'];

  const [displayName, setDisplayName] = useState(p.display_name || '');
  const [niche, setNiche] = useState(p.niche || 'Food');
  const [city, setCity] = useState(user?.city || 'Nagpur');
  const [state, setState] = useState(user?.state || 'Maharashtra');
  const [instagramUrl, setInstagramUrl] = useState(p.instagram_url || '');
  const [youtubeUrl, setYoutubeUrl] = useState(p.youtube_url || '');
  const [followers, setFollowers] = useState(String(p.followers ?? 0));
  const [avgViews, setAvgViews] = useState(String(p.avg_views ?? 0));
  const [engagementRate, setEngagementRate] = useState(String(p.engagement_rate ?? 0));
  const [startingBudget, setStartingBudget] = useState(p.starting_budget ? String(p.starting_budget) : '');
  const [languages, setLanguages] = useState((p.languages || []).join(', '));
  const [portfolioLinks, setPortfolioLinks] = useState((p.portfolio_links || []).join(', '));
  const [collabPreferences, setCollabPreferences] = useState(p.collab_preferences || '');
  const [bio, setBio] = useState(p.bio || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/creators/me', 'PUT', {
        display_name: displayName,
        niche,
        city,
        state,
        instagram_url: instagramUrl,
        youtube_url: youtubeUrl,
        followers: Number(followers) || 0,
        avg_views: Number(avgViews) || 0,
        engagement_rate: Number(engagementRate) || 0,
        starting_budget: startingBudget ? Number(startingBudget) : null,
        languages: languages
          .split(',')
          .map((x: string) => x.trim())
          .filter(Boolean),
        portfolio_links: portfolioLinks
          .split(',')
          .map((x: string) => x.trim())
          .filter(Boolean),
        collab_preferences: collabPreferences,
        bio,
      });
      await refreshUser();
      toast.push('Creator portfolio updated!', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Public Profile & Portfolio</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Creator Portfolio</h1>
        </div>
        <SelfReportedBadge />
      </div>

      <Card>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Display name" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            <Select label="Primary niche" value={niche} onChange={(e) => setNiche(e.target.value)} options={niches} />
            <Input label="City" required value={city} onChange={(e) => setCity(e.target.value)} />
            <Input label="State" required value={state} onChange={(e) => setState(e.target.value)} />
            <Input label="Instagram URL" value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} />
            <Input label="YouTube URL" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} />
            <Input label="Followers (self-reported)" type="number" min={0} value={followers} onChange={(e) => setFollowers(e.target.value)} />
            <Input label="Avg views (self-reported)" type="number" min={0} value={avgViews} onChange={(e) => setAvgViews(e.target.value)} />
            <Input label="Engagement rate % (self-reported)" type="number" step="0.1" min={0} value={engagementRate} onChange={(e) => setEngagementRate(e.target.value)} />
            <Input label="Starting budget ₹" type="number" min={0} value={startingBudget} onChange={(e) => setStartingBudget(e.target.value)} />
          </div>
          <Input label="Languages (comma separated)" value={languages} onChange={(e) => setLanguages(e.target.value)} />
          <Input label="Portfolio URLs (comma separated https://)" value={portfolioLinks} onChange={(e) => setPortfolioLinks(e.target.value)} />
          <Input label="Collaboration preferences" value={collabPreferences} onChange={(e) => setCollabPreferences(e.target.value)} />
          <Textarea label="Bio" value={bio} onChange={(e) => setBio(e.target.value)} />
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save Portfolio'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
