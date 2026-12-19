import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  ErrorState,
  ImageWithFallback,
  MatchBadge,
  ProgressTracker,
  StatusPill,
  ToastProvider,
  useToast,
} from '../components/ui';
import { AuthProvider, ProtectedRoute } from '../lib/auth';
import { LoginPage } from '../pages/public/LoginPage';
import { RegisterPage } from '../pages/public/RegisterPage';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function wrap(ui: React.ReactNode, route = '/') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <ToastProvider>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function ToastTrigger() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.push('Saved successfully', 'success')}>
      Trigger Toast
    </button>
  );
}

describe('CollabOS UI Kit & Guards', () => {
  it('renders StatusPill labels accurately', () => {
    render(<StatusPill status="revision_requested" />);
    expect(screen.getByText('Revision Requested')).toBeTruthy();
  });

  it('renders ProgressTracker with revision loop indicator', () => {
    render(<ProgressTracker status="revision_requested" />);
    expect(screen.getByText('Revision Loop Active')).toBeTruthy();
    expect(screen.getByText('Submitted')).toBeTruthy();
  });

  it('toggles MatchBadge deterministic breakdown', () => {
    render(
      <MatchBadge
        match={{
          score: 92,
          reasons: ['Niche matches Food'],
          missing_requirements: [],
          concerns: ['Creator stats are self-reported'],
          breakdown: [
            {
              key: 'niche',
              label: 'Niche compatibility',
              base_weight: 25,
              normalized_weight: 25,
              contribution: 25,
              status: 'met',
              detail: 'Matches Food',
            },
          ],
        }}
      />
    );
    const btn = screen.getByRole('button', { name: /92% Campaign Match/i });
    fireEvent.click(btn);
    expect(screen.getByText('Deterministic Match Breakdown')).toBeTruthy();
    expect(screen.getByText('Niche compatibility (25%)')).toBeTruthy();
  });

  it('swaps ImageWithFallback to local gradient placeholder on error', () => {
    const { container } = render(<ImageWithFallback src="/non-existent.jpg" alt="Broken test" />);
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    fireEvent.error(img!);
    expect(screen.getByRole('img', { name: 'Broken test' })).toBeTruthy();
    expect(screen.getByText('CollabOS Visual')).toBeTruthy();
  });

  it('redirects unauthenticated users from ProtectedRoute to /login', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { message: 'Unauthenticated' } }), { status: 401 }))
    );
    wrap(
      <Routes>
        <Route
          path="/brand/overview"
          element={
            <ProtectedRoute role="brand">
              <div>Secret Brand Area</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<LoginPage />} />
      </Routes>,
      '/brand/overview'
    );
    expect(await screen.findByText('Welcome back')).toBeTruthy();
  });

  it('blocks weak password validation on RegisterPage', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ niches: ['Food'], industries: ['Food & Cafe'] }), { status: 200 }))
    );
    wrap(<RegisterPage />);
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Test User' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'weakpass' } });
    fireEvent.change(screen.getByLabelText('Business name'), { target: { value: 'Test Brand' } });
    fireEvent.click(screen.getByRole('button', { name: /Create brand account/i }));
    const alerts = await screen.findAllByText(/Password must be at least 8 characters/i);
    expect(alerts.length).toBeGreaterThanOrEqual(1);
  });

  it('renders ErrorState retry button and Toast notifications', () => {
    const onRetry = vi.fn();
    render(
      <ToastProvider>
        <ErrorState message="Server offline" onRetry={onRetry} />
        <ToastTrigger />
      </ToastProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Try Again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Trigger Toast/i }));
    expect(screen.getByText('Saved successfully')).toBeTruthy();
  });
});
