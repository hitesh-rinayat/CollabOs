import React, { useState } from 'react';
import { Upload, Video } from 'lucide-react';
import { api } from '../../lib/api';
import { useAiStatus } from '../../hooks/useAiStatus';
import { AiModeBanner, Badge, Button, Card, Input, Select, Textarea, useToast } from '../../components/ui';

export function CreatorVideoAnalyzerPage() {
  const toast = useToast();
  const statusQ = useAiStatus();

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
    toast.push(`Selected ${f.name}`, 'info');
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
      toast.push('Analysis completed.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Pre-Submission Quality Check</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">AI Video & Script Analyzer</h1>
      </div>

      <AiModeBanner mode={statusQ.data?.mode} banner={statusQ.data?.banner} />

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
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-base cursor-pointer hover:border-accent text-xs font-semibold text-ink">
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
                  <p className="mt-1 text-ink">{result.report.opening_hook_assessment}</p>
                </div>
                <div className="p-3 rounded-xl bg-base border border-white/10">
                  <p className="text-xs font-bold text-muted">Pacing (~{result.report.estimated_spoken_seconds}s spoken)</p>
                  <p className="mt-1 text-ink">{result.report.storytelling_and_pacing}</p>
                </div>
                <div className="p-3 rounded-xl bg-base border border-white/10">
                  <p className="text-xs font-bold text-muted">CTA Effectiveness</p>
                  <p className="mt-1 text-ink">{result.report.cta_effectiveness}</p>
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
