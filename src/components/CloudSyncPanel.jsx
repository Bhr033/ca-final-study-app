import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { Button, Input, Label } from './shared/FormControls';
import { syncStatusMeta } from '../utils/syncStatus';
import { configuredProjectId } from '../firebase/client';

export default function CloudSyncPanel({ configured, user, authLoading, status, signIn, signUp, signOutUser }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const meta = syncStatusMeta(status);
  const Icon = meta.icon;

  if (!configured) {
    return (
      <div className="text-sm text-ink-300 space-y-2">
        <p>
          Cloud sync isn't set up in this copy of the app yet. It's fully optional — everything keeps working
          locally in this browser either way.
        </p>
        <p className="text-ink-500 text-xs">
          To turn it on: create a free Firebase project, add your config to a <code className="text-ink-300">.env</code> file,
          and rebuild. Full step-by-step instructions are in <code className="text-ink-300">SETUP.md</code>.
        </p>
      </div>
    );
  }

  if (authLoading) {
    return <p className="text-sm text-ink-500">Checking sign-in status…</p>;
  }

  if (user) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-sm text-ink-100 font-medium">{user.email}</p>
            <div className="flex items-center gap-1.5 mt-1">
              <Icon size={13} style={{ color: meta.color }} className={meta.spin ? 'animate-spin' : ''} />
              <span className="text-xs" style={{ color: meta.color }}>{meta.label}</span>
            </div>
          </div>
          <Button variant="ghost" onClick={signOutUser}><LogOut size={14} /> Sign out</Button>
        </div>
        <p className="text-xs text-ink-500">
          Sign in with the same email on another device to pull this data down there too — changes made on
          either device sync automatically within a couple of seconds whenever you're online.
        </p>
        <p className="text-[11px] text-ink-500 bg-base-900 border border-base-700 rounded-lg px-3 py-2">
          Connected Firebase project: <code className="text-ink-300">{configuredProjectId || 'unknown'}</code>.
          If two of your devices or deployed sites won't sync with each other, check this value matches on both
          — a different project ID here means they're two separate, unconnected databases.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter an email and password.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUp(email, password);
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <Icon size={13} style={{ color: meta.color }} className={meta.spin ? 'animate-spin' : ''} />
        <span className="text-xs" style={{ color: meta.color }}>{meta.label}</span>
      </div>
      <p className="text-[11px] text-ink-500 mb-4">
        Connected Firebase project: <code className="text-ink-300">{configuredProjectId || 'unknown'}</code>
      </p>

      <div className="flex gap-1 mb-4 bg-base-900 border border-base-700 rounded-lg p-1 w-fit">
        <button
          type="button"
          onClick={() => { setMode('signin'); setError(''); }}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${mode === 'signin' ? 'bg-brand-500 text-white' : 'text-ink-500 hover:text-ink-100'}`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => { setMode('signup'); setError(''); }}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${mode === 'signup' ? 'bg-brand-500 text-white' : 'text-ink-500 hover:text-ink-100'}`}
        >
          Create account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 max-w-sm">
        <div>
          <Label>Email</Label>
          <Input className="w-full" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
        </div>
        <div>
          <Label>Password</Label>
          <Input className="w-full" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
        </div>
        {error && <p className="text-xs text-rose-400">{error}</p>}
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Please wait…' : mode === 'signup' ? 'Create account & sync' : 'Sign in & sync'}
        </Button>
      </form>
    </div>
  );
}
