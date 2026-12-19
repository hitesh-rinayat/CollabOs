import React, { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Download,
  ExternalLink,
  MessageSquare,
  RotateCcw,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { api, formatDate, formatINR } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Collaboration } from '../../types';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  Modal,
  ProgressTracker,
  SampleDataBadge,
  Select,
  Skeleton,
  StatusPill,
  Tabs,
  Textarea,
  useToast,
} from '../../components/ui';

export function CollaborationWorkspacePage() {
  const { id } = useParams();
  const [sp, setSp] = useSearchParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();

  const activeTab = sp.get('tab') || 'overview';
  const setActiveTab = (t: string) => setSp({ tab: t });

  const collabQ = useQuery({
    queryKey: ['collaboration', id],
    queryFn: () => api<Collaboration>(`/collaborations/${id}`),
  });
  const delivQ = useQuery({
    queryKey: ['collab-deliverables', id],
    queryFn: () => api<{ items: any[] }>(`/collaborations/${id}/deliverables`),
  });
  const refsQ = useQuery({
    queryKey: ['collab-references', id],
    queryFn: () => api<{ items: any[] }>(`/collaborations/${id}/references`),
  });
  const subsQ = useQuery({
    queryKey: ['collab-submissions', id],
    queryFn: () => api<{ items: any[] }>(`/collaborations/${id}/submissions`),
  });
  const payQ = useQuery({
    queryKey: ['collab-payments', id],
    queryFn: () => api<{ summary: any; items: any[] }>(`/collaborations/${id}/payments`),
  });
  const metricsQ = useQuery({
    queryKey: ['collab-metrics', id],
    queryFn: () => api<{ items: any[]; disclaimer: string }>(`/collaborations/${id}/metrics`),
  });
  const msgsQ = useQuery({
    queryKey: ['collab-messages', id],
    queryFn: () => api<{ items: any[] }>(`/collaborations/${id}/messages`),
    refetchInterval: activeTab === 'messages' ? 10_000 : false,
  });
  const actQ = useQuery({
    queryKey: ['collab-activity', id],
    queryFn: () => api<{ items: any[] }>(`/collaborations/${id}/activity`),
  });

  // Form states
  const [newDelivType, setNewDelivType] = useState('ig_reel');
  const [newDelivDesc, setNewDelivDesc] = useState('');
  const [newDelivQty, setNewDelivQty] = useState('1');
  const [newDelivDue, setNewDelivDue] = useState('');

  const [refTitle, setRefTitle] = useState('');
  const [refUrl, setRefUrl] = useState('');
  const [refNotes, setRefNotes] = useState('');

  const [subUrl, setSubUrl] = useState('');
  const [subDelivId, setSubDelivId] = useState('');
  const [subNotes, setSubNotes] = useState('');
  const [subFileName, setSubFileName] = useState('');
  const [subFileBase64, setSubFileBase64] = useState('');
  const [subBusy, setSubBusy] = useState(false);

  const [reviewSub, setReviewSub] = useState<{ id: number; action: 'approve' | 'request-revision' | 'reject' } | null>(null);
  const [reviewText, setReviewText] = useState('');

  const [pubUrl, setPubUrl] = useState('');
  const [pubNote, setPubNote] = useState('');

  const [mViews, setMViews] = useState('');
  const [mReach, setMReach] = useState('');
  const [mLikes, setMLikes] = useState('');
  const [mComments, setMComments] = useState('');
  const [mShares, setMShares] = useState('');
  const [mSaves, setMSaves] = useState('');
  const [mNote, setMNote] = useState('');

  const [pKind, setPKind] = useState('installment');
  const [pAmount, setPAmount] = useState('');
  const [pDue, setPDue] = useState('');
  const [pPaidNow, setPPaidNow] = useState(true);
  const [pRef, setPRef] = useState('');
  const [pNote, setPNote] = useState('');

  const [completeModal, setCompleteModal] = useState(false);
  const [completeNote, setCompleteNote] = useState('');

  const [msgText, setMsgText] = useState('');

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ['collaboration', id] });
    qc.invalidateQueries({ queryKey: ['collab-deliverables', id] });
    qc.invalidateQueries({ queryKey: ['collab-references', id] });
    qc.invalidateQueries({ queryKey: ['collab-submissions', id] });
    qc.invalidateQueries({ queryKey: ['collab-payments', id] });
    qc.invalidateQueries({ queryKey: ['collab-metrics', id] });
    qc.invalidateQueries({ queryKey: ['collab-messages', id] });
    qc.invalidateQueries({ queryKey: ['collab-activity', id] });
  };

  if (collabQ.isPending) return <Skeleton className="h-80" />;
  if (collabQ.isError) return <ErrorState message={(collabQ.error as Error).message} onRetry={() => collabQ.refetch()} />;
  const col = collabQ.data;
  if (!col || !user) return null;

  const isBrand = user.role === 'brand';
  const isCreator = user.role === 'creator';

  const handleTransition = async (toStatus: string, extra: Record<string, any> = {}) => {
    try {
      const res = await api<{ warnings: string[] }>(`/collaborations/${id}/transition`, 'POST', {
        to_status: toStatus,
        ...extra,
      });
      refreshAll();
      toast.push(`Moved to ${toStatus.replace(/_/g, ' ')}.`, 'success');
      if (res.warnings?.length) {
        toast.push(res.warnings.join(' '), 'info');
      }
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const addDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(`/collaborations/${id}/deliverables`, 'POST', {
        type: newDelivType,
        description: newDelivDesc,
        quantity: Number(newDelivQty) || 1,
        due_date: newDelivDue ? `${newDelivDue}T18:00:00Z` : null,
      });
      setNewDelivDesc('');
      refreshAll();
      toast.push('Deliverable added.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const addReference = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(`/collaborations/${id}/references`, 'POST', { title: refTitle, url: refUrl, notes: refNotes });
      setRefTitle('');
      setRefUrl('');
      setRefNotes('');
      refreshAll();
      toast.push('Reference material added.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      toast.push('Please keep uploaded draft files under 25 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setSubFileName(file.name);
      setSubFileBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const submitContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubBusy(true);
    try {
      await api(`/collaborations/${id}/submissions`, 'POST', {
        deliverable_id: subDelivId ? Number(subDelivId) : null,
        content_url: subUrl,
        file_name: subFileName || null,
        file_base64: subFileBase64 || null,
        notes: subNotes,
      });
      setSubUrl('');
      setSubNotes('');
      setSubFileName('');
      setSubFileBase64('');
      refreshAll();
      toast.push('Content draft submitted for brand review!', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    } finally {
      setSubBusy(false);
    }
  };

  const submitReview = async () => {
    if (!reviewSub) return;
    try {
      const endpoint = `/submissions/${reviewSub.id}/${reviewSub.action}`;
      const body =
        reviewSub.action === 'reject'
          ? { reason: reviewText, feedback: reviewText }
          : { feedback: reviewText };
      await api(endpoint, 'POST', body);
      setReviewSub(null);
      setReviewText('');
      refreshAll();
      toast.push('Review recorded.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const recordPublication = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(`/collaborations/${id}/publish-record`, 'POST', { publication_url: pubUrl, note: pubNote });
      setPubUrl('');
      setPubNote('');
      refreshAll();
      toast.push('Publication URL recorded!', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const recordMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(`/collaborations/${id}/metrics`, 'POST', {
        views: Number(mViews) || 0,
        reach: Number(mReach) || 0,
        likes: Number(mLikes) || 0,
        comments: Number(mComments) || 0,
        shares: Number(mShares) || 0,
        saves: Number(mSaves) || 0,
        note: mNote,
      });
      setMViews('');
      setMReach('');
      setMLikes('');
      setMComments('');
      setMShares('');
      setMSaves('');
      setMNote('');
      refreshAll();
      toast.push('Performance metrics saved.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const recordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(`/collaborations/${id}/payments`, 'POST', {
        kind: pKind,
        amount: Number(pAmount),
        due_date: pDue ? `${pDue}T18:00:00Z` : null,
        paid_on: pPaidNow ? new Date().toISOString() : null,
        transaction_reference: pRef,
        invoice_status: 'issued',
        note: pNote,
      });
      setPAmount('');
      setPRef('');
      setPNote('');
      refreshAll();
      toast.push('Payment record saved (tracker only).', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const updatePaymentStatus = async (paymentId: number, patch: Record<string, any>) => {
    try {
      await api(`/payments/${paymentId}`, 'PUT', patch);
      refreshAll();
      toast.push('Payment status updated.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    try {
      await api(`/collaborations/${id}/messages`, 'POST', { body: msgText });
      setMsgText('');
      refreshAll();
      toast.push('Message sent.', 'success');
    } catch (err) {
      toast.push((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={col.status} />
            {col.is_sample && <SampleDataBadge />}
            <Badge tone="neutral">Room #{col.id}</Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{col.campaign?.title}</h1>
          <p className="text-sm text-muted">
            Brand: <strong className="text-ink">{col.brand?.business_name}</strong> · Creator:{' '}
            <strong className="text-ink">{col.creator?.display_name}</strong> · Agreed Fee:{' '}
            <strong className="text-success">{formatINR(col.agreed_amount)}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {col.status === 'accepted' && (
            <Button onClick={() => handleTransition('in_production')}>Start Production</Button>
          )}
          {isBrand && col.status === 'published' && (
            <Button onClick={() => setCompleteModal(true)}>Complete Collaboration</Button>
          )}
        </div>
      </div>

      <ProgressTracker status={col.status} />

      <Tabs
        active={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'deliverables', label: 'Deliverables', count: delivQ.data?.items?.length },
          { id: 'references', label: 'References', count: refsQ.data?.items?.length },
          { id: 'submissions', label: 'Submissions', count: subsQ.data?.items?.length },
          { id: 'feedback', label: 'Feedback & Approval' },
          { id: 'publication', label: 'Publication' },
          { id: 'performance', label: 'Performance', count: metricsQ.data?.items?.length },
          { id: 'payments', label: 'Payments' },
          { id: 'messages', label: 'Messages', count: msgsQ.data?.items?.length },
          { id: 'activity', label: 'Activity Log' },
        ]}
      />

      {/* 1. Overview */}
      {activeTab === 'overview' && (
        <div className="grid md:grid-cols-2 gap-5">
          <Card className="space-y-3">
            <h2 className="font-bold text-base">Agreed Terms & Brief</h2>
            <p className="text-sm text-muted">{col.campaign?.description}</p>
            <div className="text-xs space-y-1.5 pt-2 border-t border-white/10">
              <p>Deliverables Summary: <strong className="text-ink">{col.deliverables_summary}</strong></p>
              <p>Compensation Type: <strong className="text-ink">{col.compensation_type.replace(/_/g, ' ')}</strong></p>
              <p>Agreed Amount: <strong className="text-success">{formatINR(col.agreed_amount)}</strong></p>
              {col.product_details && <p>Product Perks: {col.product_details}</p>}
              {col.completion_note && <p className="text-success">Completion Note: {col.completion_note}</p>}
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-bold text-base">Participants & Payment Snapshot</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-base border border-white/10">
                <p className="text-muted">Brand</p>
                <p className="font-bold text-ink mt-0.5">{col.brand?.business_name}</p>
                <p className="text-muted">{col.brand?.location}</p>
              </div>
              <div className="p-3 rounded-xl bg-base border border-white/10">
                <p className="text-muted">Creator</p>
                <p className="font-bold text-ink mt-0.5">{col.creator?.display_name}</p>
                <p className="text-muted">{col.creator?.niche} · {col.creator?.city}</p>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-base border border-white/10 flex items-center justify-between text-xs">
              <div>
                <p className="text-muted">Tracked Payments</p>
                <p className="font-bold text-ink">
                  {formatINR(col.payment_summary.paid_amount)} paid / {formatINR(col.payment_summary.outstanding_balance)} outstanding
                </p>
              </div>
              <StatusPill status={col.payment_summary.status} />
            </div>
          </Card>
        </div>
      )}

      {/* 2. Deliverables */}
      {activeTab === 'deliverables' && (
        <div className="space-y-5">
          <div className="space-y-3">
            {(delivQ.data?.items ?? []).map((d) => (
              <Card key={d.id} className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone="accent">{d.type.replace('_', ' ').toUpperCase()}</Badge>
                    <StatusPill status={d.status} />
                  </div>
                  <p className="font-semibold mt-1 text-sm">
                    {d.quantity}x — {d.description}
                  </p>
                  <p className="text-xs text-muted">Due: {formatDate(d.due_date)}</p>
                </div>
                <Select
                  value={d.status}
                  onChange={async (e) => {
                    try {
                      await api(`/collaborations/${id}/deliverables/${d.id}`, 'PUT', {
                        type: d.type,
                        description: d.description,
                        quantity: d.quantity,
                        status: e.target.value,
                      });
                      refreshAll();
                      toast.push('Deliverable status updated.', 'success');
                    } catch (err) {
                      toast.push((err as Error).message, 'error');
                    }
                  }}
                  options={['pending', 'in_progress', 'submitted', 'approved'].map((s) => ({
                    value: s,
                    label: s.replace('_', ' '),
                  }))}
                />
              </Card>
            ))}
          </div>

          {isBrand && (
            <Card>
              <form onSubmit={addDeliverable} className="grid sm:grid-cols-4 gap-3 items-end">
                <Select
                  label="Type"
                  value={newDelivType}
                  onChange={(e) => setNewDelivType(e.target.value)}
                  options={[
                    { value: 'ig_reel', label: 'Instagram Reel' },
                    { value: 'ig_story', label: 'Instagram Story' },
                    { value: 'ig_post', label: 'Instagram Post' },
                    { value: 'yt_short', label: 'YouTube Short' },
                    { value: 'yt_video', label: 'YouTube Video' },
                    { value: 'other', label: 'Other' },
                  ]}
                />
                <Input label="Description" required value={newDelivDesc} onChange={(e) => setNewDelivDesc(e.target.value)} />
                <Input label="Qty" type="number" min={1} value={newDelivQty} onChange={(e) => setNewDelivQty(e.target.value)} />
                <Input label="Due date" type="date" value={newDelivDue} onChange={(e) => setNewDelivDue(e.target.value)} />
                <Button type="submit" size="sm">
                  Add Deliverable
                </Button>
              </form>
            </Card>
          )}
        </div>
      )}

      {/* 3. Reference Materials */}
      {activeTab === 'references' && (
        <div className="space-y-5">
          <div className="space-y-3">
            {!(refsQ.data?.items?.length) ? (
              <Card className="text-sm text-muted">No reference materials added yet.</Card>
            ) : (
              refsQ.data.items.map((r) => (
                <Card key={r.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm">{r.title}</h3>
                    {r.notes && <p className="text-xs text-muted mt-0.5">{r.notes}</p>}
                  </div>
                  <a href={r.url} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="secondary">
                      Open Link <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  </a>
                </Card>
              ))
            )}
          </div>
          {isBrand && (
            <Card>
              <form onSubmit={addReference} className="space-y-3">
                <h3 className="font-bold text-sm">Add Reference Link / Brand Guidelines</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Input label="Title" required value={refTitle} onChange={(e) => setRefTitle(e.target.value)} placeholder="Shot list or logo kit" />
                  <Input label="URL (https://)" required value={refUrl} onChange={(e) => setRefUrl(e.target.value)} placeholder="https://..." />
                </div>
                <Input label="Notes (optional)" value={refNotes} onChange={(e) => setRefNotes(e.target.value)} />
                <Button type="submit" size="sm">
                  Add Reference
                </Button>
              </form>
            </Card>
          )}
        </div>
      )}

      {/* 4. Submissions */}
      {activeTab === 'submissions' && (
        <div className="space-y-6">
          {isCreator && ['accepted', 'in_production', 'revision_requested', 'rejected'].includes(col.status) && (
            <Card>
              <form onSubmit={submitContent} className="space-y-4">
                <h3 className="font-bold text-base">Submit Content Draft (New Version)</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Select
                    label="Deliverable (optional)"
                    value={subDelivId}
                    onChange={(e) => setSubDelivId(e.target.value)}
                    options={[
                      { value: '', label: 'General submission' },
                      ...(delivQ.data?.items ?? []).map((d) => ({ value: String(d.id), label: `${d.type}: ${d.description}` })),
                    ]}
                  />
                  <Input
                    label="Content draft URL (Drive/Frame/Dropbox)"
                    value={subUrl}
                    onChange={(e) => setSubUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                  />
                </div>
                <div className="space-y-1.5 text-sm">
                  <span className="block font-medium text-ink">Or upload draft file (mp4/mov/webm/jpg/png/pdf, max 25 MB)</span>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-base cursor-pointer hover:border-accent text-xs font-semibold">
                    <Upload className="w-4 h-4 text-accent" />
                    <span>{subFileName || 'Choose file'}</span>
                    <input type="file" accept=".mp4,.mov,.webm,.jpg,.jpeg,.png,.pdf" className="hidden" onChange={handleFilePick} />
                  </label>
                </div>
                <Textarea
                  label="Creator submission notes"
                  value={subNotes}
                  onChange={(e) => setSubNotes(e.target.value)}
                  placeholder="Describe edits, music choice, or revision updates..."
                />
                <Button type="submit" disabled={subBusy}>
                  {subBusy ? 'Uploading…' : 'Submit for Brand Review'}
                </Button>
              </form>
            </Card>
          )}

          <div className="space-y-4">
            {!(subsQ.data?.items?.length) ? (
              <Card className="text-sm text-muted">No submissions uploaded yet.</Card>
            ) : (
              subsQ.data.items.map((s) => (
                <Card key={s.id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="primary">Version v{s.version}</Badge>
                      <StatusPill status={s.status} />
                      <span className="text-xs text-muted">{formatDate(s.submitted_at)}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {s.content_url && (
                        <a href={s.content_url} target="_blank" rel="noreferrer">
                          <Button size="sm" variant="secondary">
                            View Draft URL <ExternalLink className="w-3.5 h-3.5" />
                          </Button>
                        </a>
                      )}
                      {s.has_file && (
                        <a href={`/api/submissions/${s.id}/file`} target="_blank" rel="noreferrer">
                          <Button size="sm" variant="ghost">
                            <Download className="w-3.5 h-3.5" /> {s.file_name || 'Download File'}
                          </Button>
                        </a>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-ink">{s.notes || 'No notes provided.'}</p>

                  {isBrand && s.status === 'submitted' && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                      <Button size="sm" onClick={() => setReviewSub({ id: s.id, action: 'approve' })}>
                        <Check className="w-4 h-4" /> Approve
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setReviewSub({ id: s.id, action: 'request-revision' })}>
                        <RotateCcw className="w-4 h-4" /> Request Revision
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => setReviewSub({ id: s.id, action: 'reject' })}>
                        <X className="w-4 h-4" /> Reject
                      </Button>
                    </div>
                  )}

                  {s.feedback?.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-white/10">
                      {s.feedback.map((f: any) => (
                        <div key={f.id} className="p-2.5 rounded-xl bg-base text-xs space-y-0.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-accent">
                              {f.author_name} ({f.kind.replace('_', ' ')})
                            </span>
                            <span className="text-muted">{formatDate(f.created_at)}</span>
                          </div>
                          <p className="text-ink">{f.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {/* 5. Feedback & Approval */}
      {activeTab === 'feedback' && (
        <div className="space-y-4">
          {!(subsQ.data?.items?.length) ? (
            <Card className="text-sm text-muted">Feedback and approval actions appear once the creator uploads a submission.</Card>
          ) : (
            subsQ.data.items.map((s) => (
              <Card key={s.id} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold">Submission v{s.version}</span>
                    <StatusPill status={s.status} />
                  </div>
                  {isBrand && s.status === 'submitted' && (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => setReviewSub({ id: s.id, action: 'approve' })}>
                        Approve
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setReviewSub({ id: s.id, action: 'request-revision' })}>
                        Request Revision
                      </Button>
                    </div>
                  )}
                </div>
                {(s.feedback ?? []).map((f: any) => (
                  <div key={f.id} className="p-3 rounded-xl bg-base border border-white/10 text-xs space-y-1">
                    <p className="font-bold text-accent">
                      {f.author_name} · {f.kind.replace('_', ' ')}
                    </p>
                    <p className="text-ink">{f.body}</p>
                  </div>
                ))}
              </Card>
            ))
          )}
        </div>
      )}

      {/* 6. Publication */}
      {activeTab === 'publication' && (
        <Card className="space-y-4">
          <h2 className="font-bold text-base">Live Content Publication</h2>
          {col.publication_url ? (
            <div className="p-4 rounded-xl bg-base border border-success/30 space-y-2 text-sm">
              <Badge tone="success">Published on {formatDate(col.published_at)}</Badge>
              <p className="break-all text-accent">
                <a href={col.publication_url} target="_blank" rel="noreferrer" className="underline">
                  {col.publication_url}
                </a>
              </p>
            </div>
          ) : col.status === 'approved' ? (
            <form onSubmit={recordPublication} className="space-y-3">
              <Input
                label="Live Instagram / YouTube publication URL"
                required
                value={pubUrl}
                onChange={(e) => setPubUrl(e.target.value)}
                placeholder="https://instagram.com/reel/..."
              />
              <Input label="Note (optional)" value={pubNote} onChange={(e) => setPubNote(e.target.value)} />
              <Button type="submit">Mark Content as Published</Button>
            </form>
          ) : (
            <p className="text-sm text-muted">
              Publication URL can be recorded once the brand explicitly approves a submission.
            </p>
          )}
        </Card>
      )}

      {/* 7. Performance */}
      {activeTab === 'performance' && (
        <div className="space-y-5">
          <div className="p-3 rounded-xl bg-base border border-white/10 text-xs text-muted">
            Social platform APIs are not connected. All metrics are manually reported. Engagement rate = (likes + comments + shares + saves) ÷ views × 100.
          </div>

          <Card>
            <form onSubmit={recordMetrics} className="space-y-3">
              <h3 className="font-bold text-sm">Record Performance Snapshot</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <Input label="Views" type="number" min={0} required value={mViews} onChange={(e) => setMViews(e.target.value)} />
                <Input label="Reach" type="number" min={0} value={mReach} onChange={(e) => setMReach(e.target.value)} />
                <Input label="Likes" type="number" min={0} value={mLikes} onChange={(e) => setMLikes(e.target.value)} />
                <Input label="Comments" type="number" min={0} value={mComments} onChange={(e) => setMComments(e.target.value)} />
                <Input label="Shares" type="number" min={0} value={mShares} onChange={(e) => setMShares(e.target.value)} />
                <Input label="Saves" type="number" min={0} value={mSaves} onChange={(e) => setMSaves(e.target.value)} />
              </div>
              <Input label="Snapshot note" value={mNote} onChange={(e) => setMNote(e.target.value)} placeholder="e.g. 7-day post metrics" />
              <Button type="submit" size="sm">
                Save Metrics Entry
              </Button>
            </form>
          </Card>

          <div className="space-y-3">
            {(metricsQ.data?.items ?? []).map((m) => (
              <Card key={m.id} className="space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="accent">
                      {m.source === 'manual_creator_reported' ? 'Manually reported by creator' : 'Entered by brand'}
                    </Badge>
                    {m.is_sample && <SampleDataBadge />}
                  </div>
                  <span className="text-muted">{formatDate(m.recorded_on)}</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 pt-1 text-center">
                  <div><p className="text-muted">Views</p><p className="font-bold">{m.views.toLocaleString('en-IN')}</p></div>
                  <div><p className="text-muted">Reach</p><p className="font-bold">{m.reach.toLocaleString('en-IN')}</p></div>
                  <div><p className="text-muted">Likes</p><p className="font-bold">{m.likes.toLocaleString('en-IN')}</p></div>
                  <div><p className="text-muted">Comments</p><p className="font-bold">{m.comments.toLocaleString('en-IN')}</p></div>
                  <div><p className="text-muted">Shares</p><p className="font-bold">{m.shares.toLocaleString('en-IN')}</p></div>
                  <div><p className="text-muted">Saves</p><p className="font-bold">{m.saves.toLocaleString('en-IN')}</p></div>
                  <div><p className="text-muted">Eng. Rate</p><p className="font-bold text-success">{m.engagement_rate}%</p></div>
                </div>
                {m.note && <p className="text-muted">{m.note}</p>}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 8. Payments */}
      {activeTab === 'payments' && (
        <div className="space-y-5">
          <div className="p-3 rounded-xl bg-warning/10 border border-warning/30 text-xs text-warning font-medium">
            {payQ.data?.summary?.disclaimer || 'CollabOS AI tracks payments recorded by users. It does not process or transfer money.'}
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <Card>
              <p className="text-xs text-muted">Agreed Amount</p>
              <p className="text-xl font-extrabold">{formatINR(payQ.data?.summary?.agreed_amount)}</p>
            </Card>
            <Card>
              <p className="text-xs text-muted">Paid Recorded</p>
              <p className="text-xl font-extrabold text-success">{formatINR(payQ.data?.summary?.paid_amount)}</p>
            </Card>
            <Card>
              <p className="text-xs text-muted">Outstanding</p>
              <p className="text-xl font-extrabold text-warning">{formatINR(payQ.data?.summary?.outstanding_balance)}</p>
            </Card>
            <Card>
              <p className="text-xs text-muted">Tracker Status</p>
              <div className="mt-1">
                <StatusPill status={payQ.data?.summary?.status || 'not_started'} />
              </div>
            </Card>
          </div>

          {isBrand && (
            <Card>
              <form onSubmit={recordPayment} className="space-y-3">
                <h3 className="font-bold text-sm">Record Payment Entry (Tracker Only)</h3>
                <div className="grid sm:grid-cols-4 gap-3">
                  <Select
                    label="Kind"
                    value={pKind}
                    onChange={(e) => setPKind(e.target.value)}
                    options={['advance', 'installment', 'final', 'adjustment'].map((k) => ({ value: k, label: k }))}
                  />
                  <Input label="Amount ₹" type="number" min={1} required value={pAmount} onChange={(e) => setPAmount(e.target.value)} />
                  <Input label="Due date" type="date" value={pDue} onChange={(e) => setPDue(e.target.value)} />
                  <Input label="Ref (optional)" value={pRef} onChange={(e) => setPRef(e.target.value)} placeholder="UPI / NEFT ref" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                    <input type="checkbox" checked={pPaidNow} onChange={(e) => setPPaidNow(e.target.checked)} />
                    Mark as already paid today
                  </label>
                  <Button type="submit" size="sm">
                    Add Payment Record
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <div className="space-y-3">
            {(payQ.data?.items ?? []).map((p) => (
              <Card key={p.id} className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge tone="primary">{p.kind}</Badge>
                    <span className="font-bold text-base text-ink">{formatINR(p.amount)}</span>
                    <StatusPill status={p.paid_on ? 'fully_paid' : 'pending'} />
                    <Badge tone="neutral">Invoice: {p.invoice_status}</Badge>
                  </div>
                  <p className="text-muted">
                    {p.paid_on ? `Paid on ${formatDate(p.paid_on)}` : `Due ${formatDate(p.due_date)}`}
                    {p.transaction_reference ? ` · Ref: ${p.transaction_reference}` : ''}
                    {p.note ? ` · ${p.note}` : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  {isBrand && !p.paid_on && (
                    <Button size="sm" onClick={() => updatePaymentStatus(p.id, { paid_on: new Date().toISOString() })}>
                      Mark Paid
                    </Button>
                  )}
                  {isCreator && p.invoice_status !== 'acknowledged' && (
                    <Button size="sm" variant="secondary" onClick={() => updatePaymentStatus(p.id, { invoice_status: 'acknowledged' })}>
                      Acknowledge Receipt
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 9. Messages */}
      {activeTab === 'messages' && (
        <Card className="space-y-4">
          <h2 className="font-bold text-base flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-accent" /> Collaboration Thread
          </h2>
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {!(msgsQ.data?.items?.length) ? (
              <p className="text-sm text-muted py-6 text-center">No messages yet. Start the conversation below.</p>
            ) : (
              msgsQ.data.items.map((m) => {
                const mine = m.sender_id === user.id;
                return (
                  <div
                    key={m.id}
                    className={`p-3 rounded-2xl text-sm max-w-[85%] ${
                      mine ? 'ml-auto bg-primary/20 border border-primary/40' : 'bg-base border border-white/10'
                    }`}
                  >
                    <p className="text-[11px] font-bold text-accent">
                      {m.sender_name} ({m.sender_role})
                    </p>
                    <p className="text-ink mt-0.5">{m.body}</p>
                    <p className="text-[10px] text-muted mt-1">{formatDate(m.created_at)}</p>
                  </div>
                );
              })
            )}
          </div>
          <form onSubmit={sendMessage} className="flex gap-2">
            <div className="flex-1">
              <Input value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="Write a message..." />
            </div>
            <Button type="submit">
              <Send className="w-4 h-4" /> Send
            </Button>
          </form>
        </Card>
      )}

      {/* 10. Activity Log */}
      {activeTab === 'activity' && (
        <Card className="space-y-3">
          <h2 className="font-bold text-base">Audit & Activity Timeline</h2>
          {!(actQ.data?.items?.length) ? (
            <p className="text-sm text-muted">No activity recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {actQ.data.items.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-base border border-white/10 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-ink capitalize">
                      {a.action.replace(/_/g, ' ')} — by {a.actor_name} ({a.actor_role})
                    </p>
                    {a.to_status && (
                      <p className="text-muted">
                        {a.from_status ? `${a.from_status.replace(/_/g, ' ')} → ` : ''}
                        {a.to_status.replace(/_/g, ' ')}
                      </p>
                    )}
                  </div>
                  <span className="text-muted">{formatDate(a.timestamp)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Review Modal */}
      <Modal
        open={Boolean(reviewSub)}
        onClose={() => setReviewSub(null)}
        title={
          reviewSub?.action === 'approve'
            ? 'Approve Submission'
            : reviewSub?.action === 'request-revision'
            ? 'Request Revision'
            : 'Reject Submission'
        }
      >
        <Textarea
          label={reviewSub?.action === 'approve' ? 'Approval note (optional)' : 'Feedback / reason (required)'}
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          placeholder="Be specific so the creator knows exact next steps..."
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setReviewSub(null)}>
            Cancel
          </Button>
          <Button onClick={submitReview}>Confirm</Button>
        </div>
      </Modal>

      {/* Complete Collaboration Modal */}
      <Modal open={completeModal} onClose={() => setCompleteModal(false)} title="Complete Collaboration">
        <p className="text-xs text-muted">
          If payments are not yet marked Fully Paid, add a completion confirmation note below.
        </p>
        <Textarea
          label="Completion note"
          value={completeNote}
          onChange={(e) => setCompleteNote(e.target.value)}
          placeholder="e.g. All deliverables published and settled."
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setCompleteModal(false)}>
            Cancel
          </Button>
          <Button
            onClick={async () => {
              await handleTransition('completed', { completion_note: completeNote });
              setCompleteModal(false);
            }}
          >
            Mark Completed
          </Button>
        </div>
      </Modal>
    </div>
  );
}
