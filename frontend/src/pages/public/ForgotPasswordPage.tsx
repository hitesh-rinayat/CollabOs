import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { Button, Card, Input, useToast } from '../../components/ui';

type Step = 'request' | 'verify' | 'reset' | 'success';

export function ForgotPasswordPage() {
  const nav = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/auth/forgot-password/request', 'POST', { email });
      toast.push('If an account exists, a 6-digit OTP has been sent to your email.', 'success');
      setStep('verify');
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.push(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api<{ ok: boolean; reset_token: string; message: string }>('/auth/forgot-password/verify', 'POST', { email, otp });
      setResetToken(res.reset_token);
      toast.push(res.message, 'success');
      setStep('reset');
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.push(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      const msg = 'Password must be at least 8 characters and include a letter and a number.';
      setError(msg);
      toast.push(msg, 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      const msg = 'Passwords do not match.';
      setError(msg);
      toast.push(msg, 'error');
      return;
    }
    setBusy(true);
    try {
      await api('/auth/forgot-password/reset', 'POST', { reset_token: resetToken, new_password: newPassword });
      toast.push('Password reset successfully. Please sign in with your new password.', 'success');
      setStep('success');
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.push(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <Card className="p-7 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Password Reset</p>
          <h1 className="text-2xl font-extrabold text-ink">
            {step === 'request' && 'Forgot your password?'}
            {step === 'verify' && 'Enter OTP code'}
            {step === 'reset' && 'Set new password'}
            {step === 'success' && 'Password reset successful'}
          </h1>
          <p className="text-sm text-muted">
            {step === 'request' && 'Enter your email to receive a 6-digit OTP code.'}
            {step === 'verify' && 'Enter the 6-digit code sent to your email.'}
            {step === 'reset' && 'Create a new secure password.'}
            {step === 'success' && 'Your password has been updated. You can now sign in.'}
          </p>
        </div>

        {step === 'request' && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <Input
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            {error && (
              <p role="alert" className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-xl px-3 py-2">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? 'Sending OTP…' : 'Send OTP Code'}
            </Button>
          </form>
        )}

        {step === 'verify' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <Input
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled
            />
            <Input
              label="6-digit OTP code"
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              hint="Check your inbox for the code"
            />
            {error && (
              <p role="alert" className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-xl px-3 py-2">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => setStep('request')} disabled={busy}>
                Back
              </Button>
              <Button type="submit" className="flex-1" disabled={busy}>
                {busy ? 'Verifying…' : 'Verify OTP'}
              </Button>
            </div>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <Input
              label="New password"
              type="password"
              required
              hint="Min 8 chars, with at least 1 letter and 1 number"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Input
              label="Confirm new password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            {error && (
              <p role="alert" className="text-sm text-danger bg-danger/10 border border-danger/30 rounded-xl px-3 py-2">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => setStep('verify')} disabled={busy}>
                Back
              </Button>
              <Button type="submit" className="flex-1" disabled={busy}>
                {busy ? 'Resetting…' : 'Reset Password'}
              </Button>
            </div>
          </form>
        )}

        {step === 'success' && (
          <div className="space-y-4">
            <div className="text-center py-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-success/20 text-success mb-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-sm text-muted">Your password has been successfully reset.</p>
            </div>
            <Button onClick={() => nav('/login')} className="w-full">
              Go to Sign In
            </Button>
          </div>
        )}

        {step !== 'success' && (
          <p className="text-xs text-muted text-center">
            Remember your password?{' '}
            <Link to="/login" className="text-accent font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        )}
      </Card>
    </div>
  );
}
