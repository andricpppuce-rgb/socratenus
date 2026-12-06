import React, { useState } from 'react';
import { ArrowRight, Lock, LogOut, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function mapAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code: string }).code)
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Authentication yet. Use Google Sign-In or enable Email/Password in Firebase Console.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return err instanceof Error ? err.message : 'Unable to sign in right now.';
  }
}

export function AuthScreen({ suspended }: { suspended?: boolean }) {
  const {
    user,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
    resendVerification,
    refreshUser,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Account suspended gate
  if (user && suspended) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-6">
        <div className="w-full max-w-[460px] card-surface rounded-2xl p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <h1 className="font-display text-[20px] font-semibold">
              Account suspended
            </h1>
          </div>
          <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
            Your account ({user.email}) has been temporarily suspended by a platform administrator. Please contact support if you believe this is an error.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="h-10 px-4 rounded-xl border border-[var(--border-hairline)] text-[13.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </div>
    );
  }

  // Email verification gate for newly registered email/password users
  if (user && !user.emailVerified) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-6">
        <div className="w-full max-w-[460px] card-surface rounded-2xl p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-lavender)] text-white flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <h1 className="font-display text-[20px] font-semibold">
              Verify your email address
            </h1>
          </div>
          <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
            We sent a verification link to <strong className="text-[var(--ink-primary)]">{user.email}</strong>. Open that link to protect and activate your private workspace, then click below.
          </p>
          {notice && <p className="text-[13px] text-[var(--accent-lavender)]">{notice}</p>}
          {error && <p className="text-[13px] text-rose-600">{error}</p>}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError('');
                try {
                  await refreshUser();
                } catch (err) {
                  setError(mapAuthError(err));
                } finally {
                  setBusy(false);
                }
              }}
              className="h-10 px-4 rounded-xl bg-[var(--accent-lavender)] text-white text-[13.5px] font-medium inline-flex items-center gap-2 hover:opacity-95"
            >
              <RefreshCw className="w-4 h-4" />
              I’ve verified — Continue
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError('');
                setNotice('');
                try {
                  await resendVerification();
                  setNotice('Verification email sent.');
                } catch (err) {
                  setError(mapAuthError(err));
                } finally {
                  setBusy(false);
                }
              }}
              className="h-10 px-4 rounded-xl border border-[var(--border-hairline)] text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Resend email
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="h-10 px-3 text-[13px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleGoogle = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (mode === 'register') {
        await registerWithEmail(name, email, password);
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email.trim()) {
      setError('Enter your email address first to reset your password.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await sendPasswordReset(email);
      setNotice('Password reset instructions sent if an account exists for that email.');
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-6">
      <div className="w-full max-w-[460px] card-surface rounded-2xl p-7 sm:p-9 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-lavender)] text-white flex items-center justify-center font-display font-bold text-[15px]">
              S
            </div>
            <span className="font-display font-semibold text-[16px] tracking-tight text-[var(--ink-primary)]">
              STUDYSPACE
            </span>
          </div>

          <div>
            <h1 className="font-display text-[25px] font-semibold tracking-tight text-[var(--ink-primary)]">
              {mode === 'signin' ? 'Sign in to your workspace' : 'Create your student account'}
            </h1>
            <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1 leading-relaxed">
              Your exams, notes, library books, and calendar stay synced privately across all your devices.
            </p>
          </div>
        </div>

        {/* Google Sign-In */}
        <button
          type="button"
          disabled={busy}
          onClick={handleGoogle}
          className="w-full h-11 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[14px] font-medium text-[var(--ink-primary)] transition-colors flex items-center justify-center gap-2.5"
        >
          <ShieldCheck className="w-4 h-4 text-[var(--accent-lavender)]" />
          <span>Continue with Google</span>
        </button>

        <div className="flex items-center gap-3 text-[12px] text-[var(--ink-muted)]">
          <span className="flex-1 h-px bg-[var(--border-hairline)]" />
          <span>or with email</span>
          <span className="flex-1 h-px bg-[var(--border-hairline)]" />
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)]">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
              setNotice('');
            }}
            className={`h-8 rounded-lg text-[13px] font-medium transition-colors ${
              mode === 'signin'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                : 'text-[var(--ink-muted)]'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setNotice('');
            }}
            className={`h-8 rounded-lg text-[13px] font-medium transition-colors ${
              mode === 'register'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                : 'text-[var(--ink-muted)]'
            }`}
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
                Full name
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
              />
            </div>
          )}

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
              Email
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.edu"
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                Password
              </label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={handleResetPassword}
                  className="text-[12px] text-[var(--accent-lavender)] hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          {error && <p className="text-[12.5px] text-rose-600 leading-snug">{error}</p>}
          {notice && (
            <p className="text-[12.5px] text-[var(--accent-lavender)] leading-snug">{notice}</p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-xl bg-[var(--accent-lavender)] text-white text-[14px] font-medium hover:opacity-95 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <span>{mode === 'signin' ? 'Sign in' : 'Create account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
