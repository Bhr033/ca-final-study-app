import { Cloud, CloudOff, RefreshCw, CloudUpload, AlertCircle } from 'lucide-react';

// Single source of truth for how each sync status reads in the UI. The
// wording here is deliberate: 'offline' always says "will sync" rather than
// anything implying sync is off, and the word "off" is reserved strictly
// for the one state where the person genuinely isn't signed in at all.
export const SYNC_STATUS_META = {
  unavailable: { label: 'Cloud sync not set up', short: 'Not set up', icon: CloudOff, color: '#717b93', spin: false },
  'signed-out': { label: 'Not signed in', short: 'Signed out', icon: CloudOff, color: '#717b93', spin: false },
  loading: { label: 'Connecting…', short: 'Connecting', icon: RefreshCw, color: '#717b93', spin: true },
  syncing: { label: 'Syncing…', short: 'Syncing', icon: RefreshCw, color: '#6d6bf6', spin: true },
  synced: { label: 'Synced', short: 'Synced', icon: Cloud, color: '#22c55e', spin: false },
  offline: { label: 'Offline — will sync', short: 'Offline', icon: CloudUpload, color: '#f59e0b', spin: false },
  error: { label: 'Sync error — will retry', short: 'Sync error', icon: AlertCircle, color: '#f43f5e', spin: false },
};

export function syncStatusMeta(status) {
  return SYNC_STATUS_META[status] || SYNC_STATUS_META['signed-out'];
}
