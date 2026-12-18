import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bot, Send, Sparkles } from 'lucide-react';
import { api, formatINR } from '../../lib/api';
import { useAiStatus } from '../../hooks/useAiStatus';
import { AiModeBanner, Badge, Button, Card, ErrorState, Input, Skeleton, useToast } from '../../components/ui';

export function BrandAiAssistantPage() {
  const toast = useToast();
  const statusQ = useAiStatus();

  const [question, setQuestion] = useState('');
  const [chat, setChat] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [chatBusy, setChatBusy] = useState(false);

  const [matchQuery, setMatchQuery] = useState('');
  const [matchRes, setMatchRes] = useState<any | null>(null);
  const [matchBusy, setMatchBusy] = useState(false);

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
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setChatBusy(false);
    }
  };

  const runMatcher = async () => {
    if (!matchQuery.trim()) {
      toast.push('Enter a creator search query first.', 'info');
      return;
    }
    setMatchBusy(true);
    try {
      const res = await api('/ai/match-creators', 'POST', { query: matchQuery });
      setMatchRes(res);
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setMatchBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">AI Tools</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">AI Business Assistant & Insights</h1>
      </div>

      <AiModeBanner mode={statusQ.data?.mode} banner={statusQ.data?.banner} />

      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 font-bold text-ink">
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
                  className={`p-3 rounded-xl text-sm text-ink ${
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

        <div className="lg:col-span-5 space-y-6">
          <Card className="space-y-3">
            <h2 className="font-bold text-base text-ink flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" /> AI Campaign Insights
            </h2>
            {insightsQ.isPending ? (
              <Skeleton className="h-32" />
            ) : insightsQ.isError ? (
              <ErrorState message={(insightsQ.error as Error).message} onRetry={() => insightsQ.refetch()} />
            ) : (
              <>
                <ul className="space-y-2 text-sm text-ink">
                  {(insightsQ.data?.insights ?? []).map((item, i) => (
                    <li key={i} className="p-2.5 rounded-xl bg-base border border-white/10">
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] text-muted">{insightsQ.data?.source_note}</p>
              </>
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="font-bold text-base text-ink">Natural Language Creator Match</h2>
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
                    <span className="text-ink">
                      {m.display_name} ({m.city})
                    </span>
                    <Badge tone="success">
                      {m.match.score}% ({formatINR(m.starting_budget)})
                    </Badge>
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
