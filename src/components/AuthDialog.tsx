import React, { useState } from 'react';
import { Loader2, X } from 'lucide-react';

type Mode = 'signin' | 'signup' | 'reset';

function friendly(error: unknown) {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return "Email sign-in isn't switched on yet. Use Google for now.";
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Sign in instead, or use Google if that is how you signed up.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Wrong email or password. If you signed up with Google, use Continue with Google.';
    case 'auth/weak-password':
      return 'Use a longer password (at least 8 characters).';
    case 'auth/invalid-email':
      return "That email doesn't look right.";
    case 'auth/too-many-requests':
      return 'Too many tries. Wait a minute and try again.';
    case 'auth/network-request-failed':
      return 'No connection. Check your internet and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-4" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function AuthDialog({
  onClose,
  onGoogle,
  onEmailSignIn,
  onEmailSignUp,
  onReset,
}: {
  onClose: () => void;
  onGoogle: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (email: string, password: string, name: string) => Promise<void>;
  onReset: (email: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<Mode>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (e) {
      setError(friendly(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'reset') {
      return run(async () => {
        await onReset(email);
        setNotice('If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.');
      });
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Use a longer password (at least 8 characters).');
      return;
    }
    return run(() => (mode === 'signup' ? onEmailSignUp(email, password, name) : onEmailSignIn(email, password)));
  };

  const title = mode === 'signup' ? 'Create your Murmur account' : mode === 'signin' ? 'Welcome back' : 'Reset your password';
  const field = 'w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-ink placeholder:text-faint outline-none focus:border-violet/60';

  return (
    <div className="fixed inset-0 z-[600] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-t-3xl border border-white/10 bg-night p-6 text-ink shadow-2xl sm:rounded-3xl"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">{title}</h2>
            {mode !== 'reset' && <p className="mt-1 text-xs text-muted">Free forever plan · no card needed</p>}
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-muted hover:bg-white/10" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>

        {mode !== 'reset' && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => run(onGoogle)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black hover:bg-white/90 disabled:opacity-50"
            >
              <GoogleIcon /> Continue with Google
            </button>
            <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-widest text-faint">
              <span className="h-px flex-1 bg-white/10" /> or with email <span className="h-px flex-1 bg-white/10" />
            </div>
          </>
        )}

        <form onSubmit={submit} className="space-y-3">
          {mode === 'signup' && (
            <input className={field} placeholder="Your name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          )}
          <input className={field} type="email" required placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          {mode !== 'reset' && (
            <input
              className={field}
              type="password"
              required
              placeholder={mode === 'signup' ? 'Password (8+ characters)' : 'Password'}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
          {error && <p className="text-xs text-coral">{error}</p>}
          {notice && <p className="text-xs text-mint">{notice}</p>}
          <button type="submit" disabled={busy} className="btn-primary flex w-full items-center justify-center gap-2 disabled:opacity-50">
            {busy && <Loader2 className="size-4 animate-spin" />}
            {mode === 'signup' ? 'Create account' : mode === 'signin' ? 'Sign in' : 'Send reset link'}
          </button>
        </form>

        <div className="mt-4 space-y-2 text-center text-xs text-muted">
          {mode === 'signup' && (
            <p>Already have an account? <button className="font-semibold text-ink underline" onClick={() => { setMode('signin'); setError(''); }}>Sign in</button></p>
          )}
          {mode === 'signin' && (
            <>
              <p><button className="underline" onClick={() => { setMode('reset'); setError(''); }}>Forgot password?</button></p>
              <p>New to Murmur? <button className="font-semibold text-ink underline" onClick={() => { setMode('signup'); setError(''); }}>Create an account</button></p>
            </>
          )}
          {mode === 'reset' && (
            <p><button className="font-semibold text-ink underline" onClick={() => { setMode('signin'); setError(''); setNotice(''); }}>Back to sign in</button></p>
          )}
          <p className="pt-1 text-[10px] text-faint">
            By continuing you agree to the <a href="/terms" className="underline">Terms</a> and <a href="/privacy" className="underline">Privacy Policy</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
