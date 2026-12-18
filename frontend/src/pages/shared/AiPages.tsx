import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, Copy, Send, Sparkles, Trash2, Upload, Video } from 'lucide-react';
import { api, formatINR } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import {
  AiModeBanner,
  Badge,
  Button,
  Card,
  Input,
  Select,
  Textarea,
  useToast,
} from '../../components/ui';

export function BrandAiAssistantPage() {
  const [question, setQuestion] = useState('');
  const [chat, setChat] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [chatBusy, setChatBusy] = useState(false);

  const [matchQuery, setMatchQuery] = useState('');
  const [matchRes, setMatchRes] = useState<any | null>(null);
  const [matchBusy, setMatchBusy] = useState(false);

  const statusQ = useQuery({
    queryKey: ['ai-status'],
    queryFn: () => api<{ mode: string; provider: string; banner: string }>('/ai/status'),
  });

  const insightsQ = useQuery({
    queryKey: ['ai-insights'],
    queryFn: () => api<{ mode: string; insights: string[]; narrative: string; source_note: string }>('/ai/insights', 'POST', {}),
  });

  const askAssistant = async (qText?: string) => {
    const prompt = (qText ?? question).trim();
    if (!prompt) return;
    setChat((prev) => [...prev, { role: 'user', text: prompt }]);
    if (!qText) setQuestion('');
    setChatBusy(true);
    try {
      const res = await api<{ reply: string }>('/ai/assistant', 'POST', { message: prompt });
      setChat((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } finally {
      setChatBusy(false);
    }
  };

  const runMatcher = async () => {
    if (!matchQuery.trim()) return;
    setMatchBusy(true);
    try {
      const res = await api('/ai/match-creators', 'POST', { query: matchQuery });
      setMatchRes(res);
    } finally {
      setMatchBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">AI Tools</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">AI Business Assistant & Insights</h1>
      </div>

      <AiModeBanner mode={statusQ.data?.mode} banner={statusQ.data?.banner} />

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Assistant Chat */}
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 font-bold">
            <Bot className="w-5 h-5 text-accent" /> Business Assistant (Read-only DB Queries)
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              'What are my pending approvals?',
              'Summarize my campaign expenditure',
              'Which collaboration has the best engagement?',
              'Recommend best-matching creators for my latest campaign',
            ].map((q) => (
              <Button key={q} size="sm" variant="ghost" onClick={() => askAssistant(q)}>
                {q}
              </Button>
            ))}
          </div>

          <div className="space-y-2.5 min-h-[220px] max-h-80 overflow-y-auto p-3 rounded-xl bg-base border border-white/10">
            {!chat.length ? (
              <p className="text-xs text-muted text-center pt-16">
                Ask about your pending approvals, spend, engagement, or matching creators.
              </p>
            ) : (
              chat.map((c, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-xl text-sm ${
                    c.role === 'user' ? 'bg-primary/20 ml-8' : 'bg-surface border border-white/10 mr-8'
                  }`}
                >
                  <p className="text-[11px] font-bold text-accent mb-0.5">{c.role === 'user' ? 'You' : 'CollabOS Assistant'}</p>
                  <p>{c.text}</p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askAssistant();
            }}
            className="flex gap-2"
          >
            <div className="flex-1">
              <Input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask a question about your campaigns..." />
            </div>
            <Button type="submit" disabled={chatBusy}>
              <Send className="w-4 h-4" /> Ask
            </Button>
          </form>
        </Card>

        {/* Insights & NL Matcher */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="space-y-3">
            <h2 className="font-bold text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" /> AI Campaign Insights
            </h2>
            <ul className="space-y-2 text-sm text-ink">
              {(insightsQ.data?.insights ?? []).map((item, i) => (
                <li key={i} className="p-2.5 rounded-xl bg-base border border-white/10">
                  {item}
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-muted">{insightsQ.data?.source_note}</p>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-bold text-base">Natural Language Creator Match</h2>
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  value={matchQuery}
                  onChange={(e) => setMatchQuery(e.target.value)}
                  placeholder="food creators in Nagpur under ₹6000"
                />
              </div>
              <Button size="sm" disabled={matchBusy} onClick={runMatcher}>
                Match
              </Button>
            </div>
            {matchRes && (
              <div className="space-y-2 text-xs">
                <p className="text-accent">{matchRes.message}</p>
                {(matchRes.matches ?? []).map((m: any) => (
                  <Link
                    key={m.creator_user_id}
                    to={`/brand/creators/${m.creator_user_id}`}
                    className="flex items-center justify-between p-2 rounded-xl bg-base border border-white/10 hover:border-accent"
                  >
                    <span>
                      {m.display_name} ({m.city})
                    </span>
                    <Badge tone="success">{m.match.score}% ({formatINR(m.starting_budget)})</Badge>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

export function CreatorStudioPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();

  const [tool, setTool] = useState('hook');
  const [platform, setPlatform] = useState('Instagram Reels');
  const [niche, setNiche] = useState(user?.profile?.niche || 'Food');
  const [tone, setTone] = useState('Warm & Authentic');
  const [language, setLanguage] = useState('Hinglish');
  const [audience, setAudience] = useState('Young coffee & food lovers in Nagpur');
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  const statusQ = useQuery({
    queryKey: ['ai-status'],
    queryFn: () => api<{ mode: string; provider: string; banner: string }>('/ai/status'),
  });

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
    await api('/ai/creator-notes', 'POST', { tool, title: `${tool}: ${topic.slice(0, 40)}`, content });
    qc.invalidateQueries({ queryKey: ['creator-notes'] });
    toast.push('Saved to your notes!', 'success');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Hindi · Hinglish · English</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">AI Creator Studio</h1>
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
            <h2 className="font-bold text-base">Generated Output</h2>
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
                    <p className="text-sm whitespace-pre-line">{item}</p>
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
            <h2 className="font-bold text-base">Saved Studio Notes</h2>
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
                      onClick={async () => {
                        await api(`/ai/creator-notes/${n.id}`, 'DELETE');
                        qc.invalidateQueries({ queryKey: ['creator-notes'] });
                      }}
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

export function CreatorVideoAnalyzerPage() {
  const toast = useToast();
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [mimeType, setMimeType] = useState('');
  const [platform, setPlatform] = useState('Instagram Reels');
  const [niche, setNiche] = useState('Food');
  const [script, setScript] = useState('');
  const [description, setDescription] = useState('');
  const [result, setResult] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  const handleVideoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const ext = f.name.split('.').pop()?.toLowerCase() || '';
    if (!['mp4', 'mov', 'webm'].includes(ext)) {
      toast.push('Supported video formats: mp4, mov, webm.', 'error');
      return;
    }
    if (f.size > 50 * 1024 * 1024) {
      toast.push('Video file exceeds 50 MB limit.', 'error');
      return;
    }
    setFileName(f.name);
    setFileSize(f.size);
    setMimeType(f.type);
  };

  const analyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api('/ai/video-analyze', 'POST', {
        file_name: fileName,
        file_size_bytes: fileSize,
        mime_type: mimeType,
        platform,
        niche,
        script,
        description,
      });
      setResult(res);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Pre-Submission Quality Check</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">AI Video & Script Analyzer</h1>
      </div>

      <Card className="space-y-4">
        <form onSubmit={analyze} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Select
              label="Platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              options={['Instagram Reels', 'YouTube Shorts', 'YouTube Video']}
            />
            <Input label="Niche" value={niche} onChange={(e) => setNiche(e.target.value)} />
          </div>

          <div className="space-y-1.5 text-sm">
            <span className="block font-medium text-ink">Select video file (optional, mp4/mov/webm up to 50 MB)</span>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-base cursor-pointer hover:border-accent text-xs font-semibold">
              <Upload className="w-4 h-4 text-accent" />
              <span>{fileName ? `${fileName} (${(fileSize / (1024 * 1024)).toFixed(1)} MB)` : 'Choose video file'}</span>
              <input type="file" accept=".mp4,.mov,.webm" className="hidden" onChange={handleVideoPick} />
            </label>
          </div>

          <Textarea
            label="Spoken script / voiceover text (for text-based analysis)"
            value={script}
            onChange={(e) => setScript(e.target.value)}
            placeholder="Paste your opening 3-second hook, body script, and CTA..."
          />
          <Input
            label="Visual pacing / shot description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Fast 0.5s cuts of pour-over coffee, ambient cafe music"
          />
          <Button type="submit" disabled={busy}>
            <Video className="w-4 h-4" /> {busy ? 'Checking…' : 'Run Analysis'}
          </Button>
        </form>
      </Card>

      {result && (
        <Card className="space-y-4 border-warning/30">
          <div className="p-3 rounded-xl bg-warning/10 border border-warning/30 text-xs text-warning font-medium">
            {result.message}
          </div>
          {result.report && (
            <div className="space-y-3 text-sm">
              <Badge tone="accent">{result.report.analysis_label}</Badge>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-base border border-white/10">
                  <p className="text-xs font-bold text-muted">Opening Hook</p>
                  <p className="mt-1">{result.report.opening_hook_assessment}</p>
                </div>
                <div className="p-3 rounded-xl bg-base border border-white/10">
                  <p className="text-xs font-bold text-muted">Pacing (~{result.report.estimated_spoken_seconds}s spoken)</p>
                  <p className="mt-1">{result.report.storytelling_and_pacing}</p>
                </div>
                <div className="p-3 rounded-xl bg-base border border-white/10">
                  <p className="text-xs font-bold text-muted">CTA Effectiveness</p>
                  <p className="mt-1">{result.report.cta_effectiveness}</p>
                </div>
                <div className="p-3 rounded-xl bg-base border border-white/10">
                  <p className="text-xs font-bold text-muted">Editing Suggestions</p>
                  <ul className="list-disc pl-4 mt-1 text-xs text-muted space-y-1">
                    {result.report.editing_suggestions.map((s: string, i: number) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
