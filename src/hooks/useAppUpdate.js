import { useCallback, useEffect, useRef, useState } from 'react';
import {
  updaterSupported, checkForUpdate, canInstall, openInstallSettings,
  downloadAndInstall, getToken, setToken,
} from '../utils/appUpdate';

// status: idle | checking | uptodate | available | needs-token | needs-permission
//         | downloading | installing | error
export function useAppUpdate() {
  const supported = updaterSupported();
  const [status, setStatus] = useState('idle');
  const [info, setInfo] = useState(null);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const busy = useRef(false);

  const check = useCallback(async () => {
    if (!supported || busy.current) return;
    busy.current = true;
    setStatus('checking');
    setMessage('');
    try {
      const result = await checkForUpdate();
      setInfo(result);
      setStatus(result.available ? 'available' : 'uptodate');
    } catch (err) {
      if (err.code === 'NO_TOKEN' || err.code === 'BAD_TOKEN') setStatus('needs-token');
      else setStatus('error');
      setMessage(err.message);
    } finally {
      busy.current = false;
    }
  }, [supported]);

  // Check once whenever the app is opened.
  useEffect(() => { check(); }, [check]);

  const saveToken = useCallback(async (t) => {
    setToken(t);
    await check();
  }, [check]);

  const install = useCallback(async () => {
    if (!info?.asset || busy.current) return;
    busy.current = true;
    try {
      if (!(await canInstall())) {
        setStatus('needs-permission');
        setMessage('Allow "CA Final Study" to install apps on the screen that opens, then come back and tap Update again.');
        await openInstallSettings();
        return;
      }
      setProgress(0);
      setStatus('downloading');
      await downloadAndInstall(info.asset, setProgress);
      setStatus('installing');
      setMessage('Tap "Install" on the Android screen that appeared.');
    } catch (err) {
      setStatus('error');
      setMessage(err.message || String(err));
    } finally {
      busy.current = false;
    }
  }, [info]);

  return { supported, status, info, progress, message, check, install, saveToken, hasToken: !!getToken() };
}
