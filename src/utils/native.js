import { Capacitor } from '@capacitor/core';

// True only when running inside the installed Android app (not in a browser).
export const isNative = Capacitor.isNativePlatform();

// Saves a text file. In a browser it triggers a normal download; inside the
// Android app (where downloads don't work) it saves the file and opens the
// phone's Share sheet so you can send it to Drive, WhatsApp, Files, etc.
export async function saveTextFile(filename, text) {
  if (!isNative) {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return 'downloaded';
  }
  const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
  const { Share } = await import('@capacitor/share');
  const written = await Filesystem.writeFile({
    path: filename,
    data: text,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  await Share.share({ title: filename, dialogTitle: 'Save your backup', url: written.uri });
  return 'shared';
}
