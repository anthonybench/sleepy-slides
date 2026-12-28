import { useEffect, useRef, useState } from 'react';

/**
 * Keep the screen on while `active`. Uses the Screen Wake Lock API where it
 * exists (secure contexts only: HTTPS or localhost). Elsewhere it falls back
 * to looping a tiny silent video, which keeps most mobile browsers awake.
 */
export function useWakeLock(active: boolean) {
  const sentinel = useRef<WakeLockSentinel | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator && window.isSecureContext;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const acquire = async () => {
      if (!active || document.visibilityState !== 'visible') return;
      if (supported) {
        try {
          const s = await navigator.wakeLock.request('screen');
          if (cancelled) void s.release();
          else sentinel.current = s;
        } catch {
          setFailed(true);
        }
      } else {
        video.current?.play().catch(() => setFailed(true));
      }
    };
    const release = () => {
      void sentinel.current?.release().catch(() => undefined);
      sentinel.current = null;
      video.current?.pause();
    };
    if (active) void acquire();
    else release();
    // The browser drops the lock when the tab is hidden; take it back on return.
    const onVis = () => {
      if (document.visibilityState === 'visible') void acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      release();
    };
  }, [active, supported]);

  /** Call inside a click handler: video playback needs a user gesture. */
  const kick = () => {
    if (!supported) video.current?.play().catch(() => setFailed(true));
  };

  return { supported, failed, kick, videoRef: video };
}
