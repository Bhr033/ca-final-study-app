import { useState } from 'react';
import { Eye, EyeOff, LogIn, UserPlus } from 'lucide-react';

// Full-screen sign-in page shown before the app opens. The same email +
// password works on the website and the Android app, which is what keeps
// both in sync.
export function Logo({ size = 64 }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#0d1118" />
      <path d="M32 14 L54 24 L32 34 L10 24 Z" fill="#6d6bf6" />
      <path d="M19 28.5 V40 C19 44 26 47 32 47 C38 47 45 44 45 40 V28.5" stroke="#8b93f8" strokeWidth="3" fill="none" strokeLinecap="round" />
      <line x1="54" y1="24" x2="54" y2="38" stroke="#8b93f8" strokeWidth="3" strokeLinecap="round" />
      <circle cx="54" cy="41" r="2.6" fill="#8b93f8" />
    </svg>
  );
}

export function LoadingScreen() {
  return (
    <div className="min-h-screen bg-base-950 flex flex-col items-center justify-center gap-4">
      <Logo size={72} />
      <p className="text-sm text-ink-500">Loading…</p>
    </div>
  );
}

export default function LoginScreen({ signIn, signUp, resetPassword }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') await signUp(email, password);
      else await signIn(email, password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const forgot = async () => {
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('Type your email above first, then tap "Forgot password?".');
      return;
    }
    try {
      await resetPassword(email);
      setInfo('Password reset email sent — check your inbox (and spam).');
    } catch (err) {
      setError(err.message);
    }
  };

  const inputCls =
    'w-full bg-base-900 border border-base-700 rounded-xl px-4 py-3 text-sm text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-brand-400';

  return (
    <div className="min-h-screen bg-base-950 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center mb-8">
          <Logo size={72} />
          <h1 className="font-display font-extrabold text-2xl text-ink-100 mt-4">CA Final Study</h1>
          <p className="text-sm text-ink-500 mt-1">Sign in to sync your progress on every device</p>
        </div>

        <div className="bg-base-850 border border-base-700 rounded-2xl shadow-glow p-5">
          <div className="grid grid-cols-2 gap-1 mb-5 bg-base-900 border border-base-700 rounded-xl p-1">
            <button
              type="button"
              onClick={() => { setMode('signin'); setError(''); setInfo(''); }}
              className={`py-2 rounded-lg text-sm font-medium transition-colors ${mode === 'signin' ? 'bg-brand-500 text-white' : 'text-ink-500'}`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(''); setInfo(''); }}
              className={`py-2 rounded-lg text-sm font-medium transition-colors ${mode === 'signup' ? 'bg-brand-500 text-white' : 'text-ink-500'}`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={submit} className="space-y-3">
            <input
              className={inputCls}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="relative">
              <input
                className={`${inputCls} pr-11`}
                type={show ? 'text' : 'password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder={mode === 'signup' ? 'Password (at least 6 characters)' : 'Password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500"
                aria-label={show ? 'Hide password' : 'Show password'}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}
            {info && <p className="text-xs text-emerald-400">{info}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white font-semibold text-sm rounded-xl py-3 shadow-lg shadow-brand-500/20"
            >
              {mode === 'signup' ? <UserPlus size={16} /> : <LogIn size={16} />}
              {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
            </button>

            {mode === 'signin' && (
              <button type="button" onClick={forgot} className="w-full text-center text-xs text-brand-400 pt-1">
                Forgot password?
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
