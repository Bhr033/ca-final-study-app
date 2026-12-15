import { useState } from 'react';
import { RefreshCw, Download, KeyRound } from 'lucide-react';
import Card from './shared/Card';
import { Button, Input, Label } from './shared/FormControls';
import { isNativeWithoutUpdater } from '../utils/appUpdate';

// "App updates" card shown in Data Manager (Android app only).
export default function AppUpdatePanel({ update }) {
  const [tokenDraft, setTokenDraft] = useState('');
  const { supported, status, info, progress, message, check, install, saveToken } = update;

  if (!supported && !isNativeWithoutUpdater()) return null; // normal browser: nothing to update

  if (!supported) {
    return (
      <Card title="App updates" subtitle="Update the Android app from inside the app">
        <p className="text-sm text-ink-300">
          This installed app is an older build without the updater. Install the newest
          <span className="font-medium"> CA-Final-Study.apk </span>
          from GitHub Releases once — after that, updates happen with one tap here.
        </p>
      </Card>
    );
  }

  const busy = status === 'checking' || status === 'downloading' || status === 'installing';
  const subtitle = {
    idle: 'Checks for a new version every time you open the app',
    checking: 'Checking GitHub…',
    uptodate: `You have the latest version (build ${info?.installed ?? '?'})`,
    available: `New version available — build ${info?.latest} (you have ${info?.installed})`,
    downloading: `Downloading… ${progress}%`,
    installing: 'Opening the installer…',
    'needs-token': 'GitHub token needed',
    'needs-permission': 'Permission needed',
    error: 'Something went wrong',
  }[status];

  return (
    <Card
      title="App updates"
      subtitle={subtitle}
      action={
        <Button variant="ghost" onClick={check} disabled={busy}>
          <RefreshCw size={14} className={status === 'checking' ? 'animate-spin' : ''} /> Check
        </Button>
      }
    >
      {status === 'available' && (
        <Button onClick={install} className="w-full sm:w-auto">
          <Download size={15} /> Update now
        </Button>
      )}

      {status === 'downloading' && (
        <div className="h-2 rounded-full bg-base-700 overflow-hidden">
          <div className="h-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      {(status === 'needs-permission') && (
        <Button onClick={install} className="w-full sm:w-auto"><Download size={15} /> Update now</Button>
      )}

      {status === 'needs-token' && (
        <div className="space-y-2">
          <Label>GitHub token (read-only, saved on this phone only)</Label>
          <div className="flex gap-2">
            <Input
              className="flex-1 min-w-0"
              type="password"
              placeholder="github_pat_…"
              value={tokenDraft}
              onChange={(e) => setTokenDraft(e.target.value)}
            />
            <Button onClick={() => saveToken(tokenDraft)} disabled={!tokenDraft.trim()}>
              <KeyRound size={14} /> Save
            </Button>
          </div>
        </div>
      )}

      {message && status !== 'available' && (
        <p className={`text-xs mt-2 ${status === 'error' ? 'text-rose-400' : 'text-ink-300'}`}>{message}</p>
      )}
      {status === 'error' && (
        <Button variant="subtle" className="mt-2" onClick={() => saveToken('')}>Change GitHub token</Button>
      )}
    </Card>
  );
}
