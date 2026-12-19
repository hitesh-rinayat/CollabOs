import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Plus, Sparkles, Trash2 } from 'lucide-react';
import { api, formatINR } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Campaign, DeliverableSpec } from '../../types';
import { useMetaCategories } from '../../hooks/useMetaCategories';
import { useAiStatus } from '../../hooks/useAiStatus';
import {
  AiModeBanner,
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  Select,
  Skeleton,
  Stepper,
  Textarea,
  useToast,
} from '../../components/ui';

const STEPS = ['Information', 'Requirements', 'Deliverables', 'Compensation', 'Timeline', 'Review & Publish'];

function toDateInput(iso?: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

export function BrandCampaignFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const nav = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const toast = useToast();

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [productService, setProductService] = useState('');
  const [description, setDescription] = useState('');
  const [industry, setIndustry] = useState(user?.profile?.category || 'Food & Cafe');
  const [objective, setObjective] = useState('Store Footfall & Awareness');
  const [targetAudience, setTargetAudience] = useState('Local audience aged 18-35');

  const [preferredNiche, setPreferredNiche] = useState('Food');
  const [city, setCity] = useState(user?.city || 'Nagpur');
  const [state, setState] = useState(user?.state || 'Maharashtra');
  const [platform, setPlatform] = useState<'instagram' | 'youtube' | 'both'>('instagram');
  const [minFollowers, setMinFollowers] = useState('5000');
  const [maxFollowers, setMaxFollowers] = useState('60000');
  const [language, setLanguage] = useState('Hindi');
  const [minEngagementRate, setMinEngagementRate] = useState('3.5');

  const [deliverables, setDeliverables] = useState<DeliverableSpec[]>([
    { type: 'ig_reel', quantity: 1, description: '45-second product showcase reel' },
  ]);

  const [compensationType, setCompensationType] = useState<'fixed' | 'range' | 'product' | 'paid_plus_product' | 'negotiable'>('fixed');
  const [budgetMin, setBudgetMin] = useState('5000');
  const [budgetMax, setBudgetMax] = useState('6000');
  const [productDetails, setProductDetails] = useState('');

  const [applicationDeadline, setApplicationDeadline] = useState('');
  const [startDate, setStartDate] = useState('');
  const [submissionDeadline, setSubmissionDeadline] = useState('');
  const [publicationDeadline, setPublicationDeadline] = useState('');

  const [aiNotes, setAiNotes] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const metaQ = useMetaCategories();
  const aiStatusQ = useAiStatus();

  const existingQ = useQuery({
    queryKey: ['campaign-edit', id],
    queryFn: () => api<Campaign>(`/campaigns/${id}`),
    enabled: isEdit,
  });

  const industries = metaQ.data?.industries ?? ['Food & Cafe', 'Fashion & Apparel', 'Fitness & Wellness', 'Beauty & Salon', 'Hospitality & Travel', 'D2C & Lifestyle'];
  const niches = metaQ.data?.niches ?? ['Food', 'Fashion', 'Fitness', 'Travel', 'Lifestyle', 'Beauty', 'Music & Entertainment', 'Tech & Gadgets'];
  const languages = metaQ.data?.languages ?? ['Hindi', 'Marathi', 'English', 'Hinglish'];
  const deliverableTypes = metaQ.data?.deliverable_types ?? [
    { value: 'ig_reel', label: 'Instagram Reel' },
    { value: 'ig_story', label: 'Instagram Story' },
    { value: 'ig_post', label: 'Instagram Post' },
    { value: 'yt_short', label: 'YouTube Short' },
    { value: 'yt_video', label: 'YouTube Video' },
    { value: 'other', label: 'Other' },
  ];
  const compensationTypes = metaQ.data?.compensation_types ?? [
    { value: 'fixed', label: 'Fixed budget' },
    { value: 'range', label: 'Budget range' },
    { value: 'product', label: 'Product exchange' },
    { value: 'paid_plus_product', label: 'Paid + product' },
    { value: 'negotiable', label: 'Negotiable' },
  ];

  useEffect(() => {
    const c = existingQ.data;
    if (!c) return;
    setTitle(c.title);
    setProductService(c.product_service);
    setDescription(c.description);
    setIndustry(c.industry);
    setObjective(c.objective);
    setTargetAudience(c.target_audience);
    setPreferredNiche(c.preferred_niche);
    setCity(c.city);
    setState(c.state);
    setPlatform(c.platform);
    setMinFollowers(String(c.min_followers));
    setMaxFollowers(c.max_followers ? String(c.max_followers) : '');
    setLanguage(c.language);
    setMinEngagementRate(String(c.min_engagement_rate));
    if (c.deliverables?.length) setDeliverables(c.deliverables);
    setCompensationType(c.compensation_type);
    setBudgetMin(String(c.budget_min));
    setBudgetMax(String(c.budget_max));
    setProductDetails(c.product_details);
    setApplicationDeadline(toDateInput(c.application_deadline));
    setStartDate(toDateInput(c.start_date));
    setSubmissionDeadline(toDateInput(c.submission_deadline));
    setPublicationDeadline(toDateInput(c.publication_deadline));
  }, [existingQ.data]);

  const generateWithAi = async () => {
    setAiBusy(true);
    setError('');
    try {
      const res = await api<{ mode: string; brief: any }>('/ai/campaign-brief', 'POST', {
        category: industry,
        objective,
        target_audience: targetAudience,
        budget: Number(budgetMax) || Number(budgetMin) || 6000,
        city,
        preferred_deliverables: deliverables.map((d) => d.type),
        notes: aiNotes || productService,
      });
      const b = res.brief;
      if (b.title) setTitle(b.title);
      if (b.description) setDescription(b.description);
      if (b.preferred_niche) setPreferredNiche(b.preferred_niche);
      if (b.platform) setPlatform(b.platform);
      if (b.min_followers !== undefined) setMinFollowers(String(b.min_followers));
      if (b.max_followers !== undefined) setMaxFollowers(String(b.max_followers));
      if (b.min_engagement_rate !== undefined) setMinEngagementRate(String(b.min_engagement_rate));
      if (Array.isArray(b.deliverables) && b.deliverables.length) setDeliverables(b.deliverables);
      if (b.suggested_timeline) {
        setApplicationDeadline(b.suggested_timeline.application_deadline || '');
        setStartDate(b.suggested_timeline.start_date || '');
        setSubmissionDeadline(b.suggested_timeline.submission_deadline || '');
        setPublicationDeadline(b.suggested_timeline.publication_deadline || '');
      }
      setAiSuggestions(b.suggestions || []);
      toast.push(`Generated brief draft in ${res.mode} mode. Review & edit before publishing.`, 'info');
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.push(msg, 'error');
    } finally {
      setAiBusy(false);
    }
  };

  const validateStep = (s: number): string | null => {
    if (s === 0) {
      if (title.trim().length < 4) return 'Campaign title must be at least 4 characters.';
      if (description.trim().length < 10) return 'Description must be at least 10 characters.';
    }
    if (s === 1) {
      if (maxFollowers && Number(maxFollowers) < Number(minFollowers)) {
        return 'Max followers must be greater than or equal to min followers.';
      }
    }
    if (s === 2 && deliverables.length === 0) {
      return 'Add at least one deliverable.';
    }
    if (s === 3 && budgetMax && Number(budgetMax) < Number(budgetMin)) {
      return 'Max budget must be greater than or equal to min budget.';
    }
    if (s === 4) {
      const dates = [applicationDeadline, startDate, submissionDeadline, publicationDeadline].filter(Boolean);
      for (let i = 1; i < dates.length; i += 1) {
        if (dates[i] < dates[i - 1]) {
          return 'Timeline dates must be in chronological order (Application → Start → Submission → Publication).';
        }
      }
    }
    return null;
  };

  const nextStep = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const submitCampaign = async (publishNow: boolean) => {
    for (let i = 0; i < 5; i += 1) {
      const err = validateStep(i);
      if (err) {
        setError(err);
        setStep(i);
        return;
      }
    }
    setError('');
    setSaving(true);
    try {
      const payload = {
        title,
        description,
        industry,
        objective,
        product_service: productService,
        target_audience: targetAudience,
        preferred_niche: preferredNiche,
        city,
        state,
        platform,
        min_followers: Number(minFollowers) || 0,
        max_followers: maxFollowers ? Number(maxFollowers) : null,
        language,
        min_engagement_rate: Number(minEngagementRate) || 0,
        deliverables,
        compensation_type: compensationType,
        budget_min: Number(budgetMin) || 0,
        budget_max: Number(budgetMax) || Number(budgetMin) || 0,
        product_details: productDetails,
        application_deadline: applicationDeadline ? `${applicationDeadline}T18:00:00Z` : null,
        start_date: startDate ? `${startDate}T09:00:00Z` : null,
        submission_deadline: submissionDeadline ? `${submissionDeadline}T18:00:00Z` : null,
        publication_deadline: publicationDeadline ? `${publicationDeadline}T18:00:00Z` : null,
        publish_now: publishNow,
      };
      const saved = isEdit
        ? await api<Campaign>(`/campaigns/${id}`, 'PUT', payload)
        : await api<Campaign>('/campaigns', 'POST', payload);
      qc.invalidateQueries({ queryKey: ['brand-campaigns'] });
      qc.invalidateQueries({ queryKey: ['brand-dashboard'] });
      toast.push(publishNow ? 'Campaign published to marketplace!' : 'Campaign saved as draft.', 'success');
      nav(`/brand/campaigns/${saved.id}`);
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.push(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && existingQ.isPending) return <Skeleton className="h-72" />;
  if (isEdit && existingQ.isError) return <ErrorState message={(existingQ.error as Error).message} onRetry={() => existingQ.refetch()} />;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Campaign Builder</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">{isEdit ? 'Edit Campaign' : 'Create a New Campaign'}</h1>
      </div>

      <Stepper steps={STEPS} current={step} />

      <Card className="space-y-5 p-6">
        {step === 0 && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-base border border-primary/30 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Sparkles className="w-4 h-4 text-accent" /> AI Brief Assistant
                </div>
                <Button type="button" size="sm" variant="secondary" disabled={aiBusy} onClick={generateWithAi}>
                  {aiBusy ? 'Generating…' : 'Generate with AI'}
                </Button>
              </div>
              <AiModeBanner mode={aiStatusQ.data?.mode} banner={aiStatusQ.data?.banner} />
              <Input
                label="Rough campaign idea / context (optional)"
                value={aiNotes}
                onChange={(e) => setAiNotes(e.target.value)}
                placeholder="e.g. Weekend cold brew & sourdough tasting for college crowd in Nagpur"
              />
              {aiSuggestions.length > 0 && (
                <ul className="text-xs text-muted space-y-1 pt-1">
                  {aiSuggestions.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Brand name" value={user?.profile?.business_name || user?.full_name || ''} disabled />
              <Select label="Industry" value={industry} onChange={(e) => setIndustry(e.target.value)} options={industries} />
            </div>
            <Input
              label="Campaign title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Summer Iced Coffee Launch Reels"
            />
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Product / Service" value={productService} onChange={(e) => setProductService(e.target.value)} placeholder="Iced Pour-Over Flight" />
              <Input label="Objective" value={objective} onChange={(e) => setObjective(e.target.value)} />
            </div>
            <Input label="Target audience" value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} />
            <Textarea
              label="Campaign description"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the story, tone, key talking points, and expectations..."
            />
          </div>
        )}

        {step === 1 && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Select label="Preferred creator niche" value={preferredNiche} onChange={(e) => setPreferredNiche(e.target.value)} options={niches} />
            <Select
              label="Platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value as any)}
              options={[
                { value: 'instagram', label: 'Instagram' },
                { value: 'youtube', label: 'YouTube' },
                { value: 'both', label: 'Instagram + YouTube' },
              ]}
            />
            <Input label="Preferred city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Nagpur or Remote / Any" />
            <Input label="State" value={state} onChange={(e) => setState(e.target.value)} />
            <Input label="Min followers" type="number" min={0} value={minFollowers} onChange={(e) => setMinFollowers(e.target.value)} />
            <Input label="Max followers (optional)" type="number" min={0} value={maxFollowers} onChange={(e) => setMaxFollowers(e.target.value)} />
            <Select label="Primary language" value={language} onChange={(e) => setLanguage(e.target.value)} options={languages} />
            <Input
              label="Min engagement rate %"
              type="number"
              step="0.1"
              min={0}
              value={minEngagementRate}
              onChange={(e) => setMinEngagementRate(e.target.value)}
            />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base">Deliverables</h2>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setDeliverables((prev) => [...prev, { type: 'ig_story', quantity: 2, description: 'Story frames with tag' }])
                }
              >
                <Plus className="w-4 h-4" /> Add Deliverable
              </Button>
            </div>
            {deliverables.map((d, idx) => (
              <div key={idx} className="grid sm:grid-cols-12 gap-3 items-end p-3 rounded-xl bg-base border border-white/10">
                <div className="sm:col-span-4">
                  <Select
                    label="Type"
                    value={d.type}
                    onChange={(e) =>
                      setDeliverables((prev) => prev.map((x, i) => (i === idx ? { ...x, type: e.target.value as any } : x)))
                    }
                    options={deliverableTypes}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="Qty"
                    type="number"
                    min={1}
                    value={d.quantity}
                    onChange={(e) =>
                      setDeliverables((prev) => prev.map((x, i) => (i === idx ? { ...x, quantity: Number(e.target.value) || 1 } : x)))
                    }
                  />
                </div>
                <div className="sm:col-span-5">
                  <Input
                    label="Brief note"
                    value={d.description}
                    onChange={(e) =>
                      setDeliverables((prev) => prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))
                    }
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={deliverables.length <= 1}
                    aria-label="Remove deliverable"
                    onClick={() => setDeliverables((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="w-4 h-4 text-danger" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <Select
              label="Compensation structure"
              value={compensationType}
              onChange={(e) => setCompensationType(e.target.value as any)}
              options={compensationTypes}
            />
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Minimum budget ₹" type="number" min={0} value={budgetMin} onChange={(e) => setBudgetMin(e.target.value)} />
              <Input label="Maximum budget ₹" type="number" min={0} value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} />
            </div>
            <Textarea
              label="Product / hospitality perks (optional)"
              value={productDetails}
              onChange={(e) => setProductDetails(e.target.value)}
              placeholder="e.g. Complimentary tasting for two + gift hamper"
            />
          </div>
        )}

        {step === 4 && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Application deadline"
              type="date"
              value={applicationDeadline}
              onChange={(e) => setApplicationDeadline(e.target.value)}
            />
            <Input label="Campaign start date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input
              label="Draft submission deadline"
              type="date"
              value={submissionDeadline}
              onChange={(e) => setSubmissionDeadline(e.target.value)}
            />
            <Input
              label="Target publication deadline"
              type="date"
              value={publicationDeadline}
              onChange={(e) => setPublicationDeadline(e.target.value)}
            />
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">Review & Publish</h2>
            <div className="p-4 rounded-2xl bg-base border border-white/10 space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold text-ink">{title}</h3>
                <Badge tone="accent">{preferredNiche}</Badge>
              </div>
              <p className="text-muted">{description}</p>
              <div className="grid sm:grid-cols-2 gap-2 text-xs text-muted pt-2 border-t border-white/10">
                <p>Location: {city}, {state}</p>
                <p>Platform: {platform} · Language: {language}</p>
                <p>Compensation: {compensationType.replace(/_/g, ' ')} ({formatINR(Number(budgetMin))} – {formatINR(Number(budgetMax))})</p>
                <p>Deliverables: {deliverables.map((d) => `${d.quantity}x ${d.type.replace('_', ' ')}`).join(', ')}</p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <Button type="button" variant="ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => submitCampaign(false)}>
              {saving ? 'Saving…' : 'Save Draft'}
            </Button>
            {step < STEPS.length - 1 ? (
              <Button type="button" onClick={nextStep}>
                Next Step <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button type="button" disabled={saving} onClick={() => submitCampaign(true)}>
                {saving ? 'Publishing…' : 'Publish Campaign'}
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
