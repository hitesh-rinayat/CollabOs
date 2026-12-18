import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, ExternalLink } from 'lucide-react';
import { api, formatDate } from '../../lib/api';
import { Badge, Button, Card, EmptyState, ErrorState, Skeleton, StatusPill } from '../../components/ui';

export function CreatorSubmissionsPage() {
  const q = useQuery({
    queryKey: ['my-submissions'],
    queryFn: () => api<{ items: any[]; total: number }>('/submissions/mine'),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Content Drafts</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Your Content Submissions</h1>
      </div>

      {q.isPending ? (
        <Skeleton className="h-52" />
      ) : q.isError ? (
        <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
      ) : !q.data?.items?.length ? (
        <EmptyState
          title="No submissions uploaded yet"
          description="Open an active collaboration room to submit your first content draft for brand review."
          action={
            <Link to="/creator/collaborations">
              <Button>Open Collaborations</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {q.data.items.map((s) => (
            <Card key={s.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="primary">Version v{s.version}</Badge>
                    <StatusPill status={s.status} />
                    <span className="text-xs text-muted">Submitted {formatDate(s.submitted_at)}</span>
                  </div>
                  <h3 className="font-bold text-base text-ink">{s.campaign_title}</h3>
                  <p className="text-sm text-muted">{s.notes || 'No submission notes.'}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {s.content_url && (
                    <a href={s.content_url} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="secondary">
                        Draft URL <ExternalLink className="w-3.5 h-3.5" />
                      </Button>
                    </a>
                  )}
                  {s.has_file && (
                    <a href={`/api/submissions/${s.id}/file`} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="ghost">
                        <Download className="w-3.5 h-3.5" /> {s.file_name || 'File'}
                      </Button>
                    </a>
                  )}
                  <Link to={`/creator/collaborations/${s.collaboration_id}?tab=submissions`}>
                    <Button size="sm">Open Room</Button>
                  </Link>
                </div>
              </div>
              {s.feedback?.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-white/10">
                  {s.feedback.map((f: any) => (
                    <div key={f.id} className="p-2.5 rounded-xl bg-base text-xs">
                      <span className="font-bold text-accent">
                        {f.author_name} ({f.kind.replace('_', ' ')}):{' '}
                      </span>
                      <span className="text-ink">{f.body}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
