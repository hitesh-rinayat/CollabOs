import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react';
import { api, formatINR } from '../../lib/api';
import { Application } from '../../types';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  SampleDataBadge,
  Skeleton,
  StatusPill,
  Textarea,
  useToast,
} from '../../components/ui';

export function CreatorApplicationsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [negotiateApp, setNegotiateApp] = useState<Application | null>(null);
  const [amount, setAmount] = useState('');
  const [terms, setTerms] = useState('');
  const [message, setMessage] = useState('');

  const q = useQuery({
    queryKey: ['creator-applications'],
    queryFn: () => api<{ items: Application[] }>('/applications/mine'),
  });

  const proposalsQ = useQuery({
    queryKey: ['proposals', negotiateApp?.id],
    queryFn: () => api<{ items: any[] }>(`/applications/${negotiateApp?.id}/proposals`),
    enabled: Boolean(negotiateApp),
  });

  const withdraw = async (appId: number) => {
    try {
      await api(`/applications/${appId}/withdraw`, 'POST');
      qc.invalidateQueries({ queryKey: ['creator-applications'] });
      toast.push('Application withdrawn.', 'info');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const respondProposal = async (propId: number, action: 'accept' | 'decline') => {
    try {
      await api(`/proposals/${propId}/${action}`, 'POST');
      qc.invalidateQueries({ queryKey: ['proposals', negotiateApp?.id] });
      qc.invalidateQueries({ queryKey: ['creator-applications'] });
      const message = action === 'accept' ? 'Proposal accepted successfully' : 'Proposal declined';
      toast.push(message, 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const sendCounter = async () => {
    if (!negotiateApp) return;
    try {
      await api(`/applications/${negotiateApp.id}/proposals`, 'POST', {
        amount: Number(amount),
        terms,
        message,
      });
      setMessage('');
      qc.invalidateQueries({ queryKey: ['proposals', negotiateApp.id] });
      qc.invalidateQueries({ queryKey: ['creator-applications'] });
      toast.push('Proposal sent to brand!', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Applications & Negotiation</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Your Applications</h1>
      </div>

      {q.isPending ? (
        <Skeleton className="h-52" />
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : !q.data?.items?.length ? (
        <EmptyState
          title="No applications yet"
          description="Browse open campaigns and submit your first pitch."
          action={
            <Link to="/creator/campaigns">
              <Button>Discover Campaigns</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {q.data.items.map((a) => (
            <Card key={a.id} className="space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-lg text-white">{a.campaign?.title}</h3>
                    <StatusPill status={a.status} />
                    {a.is_sample && <SampleDataBadge />}
                  </div>
                  <p className="text-xs text-muted">
                    {a.campaign?.brand_name} · Proposed {formatINR(a.proposed_price)} · {a.expected_timeline}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {a.collaboration_id ? (
                    <Link to={`/creator/collaborations/${a.collaboration_id}`}>
                      <Button size="sm">Open Collaboration Room</Button>
                    </Link>
                  ) : (
                    <>
                      {['applied', 'shortlisted', 'negotiating'].includes(a.status) && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setNegotiateApp(a);
                              setAmount(String(a.proposed_price));
                              setTerms(a.proposed_deliverables);
                            }}
                          >
                            <MessageSquare className="w-4 h-4" /> Negotiation Thread
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => withdraw(a.id)}>
                            Withdraw
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
              {a.rejection_reason && (
                <p className="text-xs text-danger bg-danger/10 p-2.5 rounded-xl">Feedback: {a.rejection_reason}</p>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(negotiateApp)} onClose={() => setNegotiateApp(null)} title="Negotiation History">
        <div className="space-y-3 max-h-60 overflow-y-auto">
          {(proposalsQ.data?.items ?? []).map((p) => (
            <div key={p.id} className="p-3 rounded-xl bg-base border border-white/10 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold capitalize text-accent">{p.author_role} offer</span>
                <StatusPill status={p.status} />
              </div>
              <p className="font-bold text-sm text-white">{formatINR(p.amount)}</p>
              <p className="text-muted">Terms: {p.terms}</p>
              <p className="text-white">{p.message}</p>
              {p.author_role === 'brand' && (p.status === 'proposed' || p.status === 'countered') && (
                <div className="flex gap-2 pt-1">
                  <Button size="sm" onClick={() => respondProposal(p.id, 'accept')}>
                    Accept Terms
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => respondProposal(p.id, 'decline')}>
                    Decline
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="space-y-3 pt-2 border-t border-white/10">
          <Input label="Counter amount ₹" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Input label="Deliverables / terms" value={terms} onChange={(e) => setTerms(e.target.value)} />
          <Textarea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} />
          <Button className="w-full" onClick={sendCounter}>
            Send Counter-Offer
          </Button>
        </div>
      </Modal>
    </div>
  );
}
