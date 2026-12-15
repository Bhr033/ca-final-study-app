import { Capacitor, registerPlugin } from '@capacitor/core';
import { isNative } from './native';

// Where new APKs are published (by .github/workflows/android.yml).
const REPO = 'Bhr033/ca-final-study-app';
const RELEASE_TAG = 'apk-latest';
const TOKEN_KEY = 'ca-final-gh-token';

const ApkUpdater = registerPlugin('ApkUpdater');

// The in-app updater only exists inside the installed Android app, and only
// in an APK that was built with the updater included.
export const updaterSupported = () => isNative && Capacitor.isPluginAvailable('ApkUpdater');
export const isNativeWithoutUpdater = () => isNative && !Capacitor.isPluginAvailable('ApkUpdater');

export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
};
export const setToken = (t) => {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t.trim());
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* ignore */ }
};

async function installedBuild() {
  const { App } = await import('@capacitor/app');
  const info = await App.getInfo();
  return { build: parseInt(info.build, 10) || 0, version: info.version };
}

// Returns { available, installed, latest, asset } or throws an Error whose
// .code is 'NO_TOKEN' | 'BAD_TOKEN' | 'NO_RELEASE' | 'NETWORK'.
export async function checkForUpdate() {
  const token = getToken();
  const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`https://api.github.com/repos/${REPO}/releases/tags/${RELEASE_TAG}`, { headers });
  } catch {
    throw Object.assign(new Error('No internet connection.'), { code: 'NETWORK' });
  }
  if (res.status === 401) throw Object.assign(new Error('GitHub did not accept the token (wrong or expired).'), { code: 'BAD_TOKEN' });
  if (res.status === 404 || res.status === 403) {
    // A private repo answers 404 when no (or the wrong) token is used.
    if (!token) throw Object.assign(new Error('Paste your GitHub token to check for updates.'), { code: 'NO_TOKEN' });
    throw Object.assign(new Error('No release found — or the token cannot see this repo.'), { code: 'NO_RELEASE' });
  }
  if (!res.ok) throw Object.assign(new Error(`GitHub answered ${res.status}.`), { code: 'NETWORK' });

  const release = await res.json();
  const asset = (release.assets || []).find((a) => /\.apk$/i.test(a.name));
  const match = /build:\s*(\d+)/i.exec(release.body || '');
  if (!asset || !match) {
    throw Object.assign(new Error('The latest release has no APK yet.'), { code: 'NO_RELEASE' });
  }
  const latest = parseInt(match[1], 10);
  const { build, version } = await installedBuild();
  return {
    available: latest > build,
    installed: build,
    installedVersion: version,
    latest,
    asset: { id: asset.id, size: asset.size, name: asset.name },
  };
}

export async function canInstall() {
  const { allowed } = await ApkUpdater.canInstall();
  return allowed;
}
export const openInstallSettings = () => ApkUpdater.openInstallSettings();

// Downloads the APK and opens Android's install screen.
export async function downloadAndInstall(asset, onProgress) {
  const sub = await ApkUpdater.addListener('progress', (e) => onProgress?.(e.percent));
  try {
    await ApkUpdater.downloadAndInstall({
      url: `https://api.github.com/repos/${REPO}/releases/assets/${asset.id}`,
      token: getToken(),
      size: asset.size,
    });
  } finally {
    sub.remove();
  }
}
