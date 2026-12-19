import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useAiStatus } from '../../hooks/useAiStatus';
import { AiModeBanner, Badge, Button, Card, Input, Select, Textarea, useToast } from '../../components/ui';

export function CreatorStudioPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const statusQ = useAiStatus();

  const [tool, setTool] = useState('hook');
  const [platform, setPlatform] = useState('Instagram Reels');
  const [niche, setNiche] = useState(user?.profile?.niche || 'Food');
  const [tone, setTone] = useState('Warm & Authentic');
  const [language, setLanguage] = useState('Hinglish');
  const [audience, setAudience] = useState('Young coffee & food lovers in Nagpur');
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  const notesQ = useQuery({
    queryKey: ['creator-notes'],
    queryFn: () => api<{ items: any[] }>('/ai/creator-notes'),
  });

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api('/ai/creator-studio', 'POST', {
        tool,
        platform,
        niche,
        tone,
        language,
        target_audience: audience,
        topic,
      });
      setResult(res);
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveNote = async (content: string) => {
    try {
      await api('/ai/creator-notes', 'POST', { tool, title: `${tool}: ${topic.slice(0, 40)}`, content });
      qc.invalidateQueries({ queryKey: ['creator-notes'] });
      toast.push('Saved to your notes!', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const deleteNote = async (noteId: number) => {
    try {
      await api(`/ai/creator-notes/${noteId}`, 'DELETE');
      qc.invalidateQueries({ queryKey: ['creator-notes'] });
      toast.push('Note deleted.', 'info');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Hindi · Hinglish · English</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">AI Creator Studio</h1>
      </div>

      <AiModeBanner mode={statusQ.data?.mode} banner={statusQ.data?.banner} />

      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-6">
          <form onSubmit={generate} className="space-y-4">
            <Select
              label="Studio Tool"
              value={tool}
              onChange={(e) => setTool(e.target.value)}
              options={[
                { value: 'hook', label: '3-Second Hook Generator' },
                { value: 'caption', label: 'Caption Generator' },
                { value: 'hashtags', label: 'Hashtag Recommendations' },
                { value: 'script', label: 'Short-Form Script Generator' },
                { value: 'cta', label: 'CTA Generator' },
                { value: 'ideas', label: 'Content Idea Generator' },
                { value: 'repurpose', label: 'Content Repurposing' },
                { value: 'pitch', label: 'Brand Collaboration Pitch' },
              ]}
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <Select
                label="Platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                options={['Instagram Reels', 'YouTube Shorts', 'YouTube Video', 'LinkedIn', 'Other']}
              />
              <Select
                label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                options={['English', 'Hindi', 'Hinglish']}
              />
              <Input label="Niche" value={niche} onChange={(e) => setNiche(e.target.value)} />
              <Input label="Tone" value={tone} onChange={(e) => setTone(e.target.value)} />
            </div>
            <Input label="Target audience" value={audience} onChange={(e) => setAudience(e.target.value)} />
            <Textarea
              label="Topic / Campaign product"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Winter Pour-Over Coffee & Sourdough Brunch in Dharampeth"
            />
            <Button type="submit" disabled={busy}>
              <Sparkles className="w-4 h-4" /> {busy ? 'Generating…' : 'Generate Suggestions'}
            </Button>
            <p className="text-xs text-muted">Note: Suggestions only; results vary.</p>
          </form>
        </Card>

        <div className="lg:col-span-6 space-y-5">
          <Card className="space-y-3">
            <h2 className="font-bold text-base text-ink">Generated Output</h2>
            {!result ? (
              <p className="text-sm text-muted py-6 text-center">Choose a tool and topic to generate suggestions.</p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <Badge tone="warning">{result.mode === 'live' ? 'Live AI' : 'Demo Mode'}</Badge>
                  <span className="text-muted">{result.disclaimer}</span>
                </div>
                {(result.items ?? []).map((item: string, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl bg-base border border-white/10 space-y-2">
                    <p className="text-sm whitespace-pre-line text-ink">{item}</p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          navigator.clipboard?.writeText(item);
                          toast.push('Copied to clipboard!', 'success');
                        }}
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => saveNote(item)}>
                        Save to Notes
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="font-bold text-base text-ink">Saved Studio Notes</h2>
            {!(notesQ.data?.items?.length) ? (
              <p className="text-xs text-muted">No saved notes yet.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {notesQ.data.items.map((n) => (
                  <div key={n.id} className="p-2.5 rounded-xl bg-base border border-white/10 text-xs flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-accent">{n.title}</p>
                      <p className="text-ink whitespace-pre-line mt-0.5">{n.content}</p>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete note"
                      onClick={() => deleteNote(n.id)}
                      className="text-muted hover:text-danger p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
