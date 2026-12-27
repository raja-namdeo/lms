import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { BrandEmblem } from './BrandEmblem';

declare global {
  interface Window {
    google?: any;
  }
}

interface Props {
  enableDefaultLogin: boolean;
  googleEnabled: boolean;
  googleClientId?: string;
  onDefaultLogin: (role: 'learner' | 'admin') => Promise<void>;
  onGoogleCredential: (credential: string) => Promise<void>;
}

// Module-level guard so Google GIS is initialized EXACTLY ONCE per client ID (stops flickering & unclickable iframe!)
let initializedClientId = '';
let activeCredentialHandler: ((credential: string) => void) | null = null;
let gsiScriptPromise: Promise<void> | null = null;

function loadGsiScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gsiScriptPromise) return gsiScriptPromise;
  gsiScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiScriptPromise = null;
      reject(new Error('Failed to load Google Sign-In'));
    };
    document.head.appendChild(script);
  });
  return gsiScriptPromise;
}

export function LandingPage({
  googleClientId,
  enableDefaultLogin,
  onDefaultLogin,
  onGoogleCredential
}: Props) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const gsiBtnRef = useRef<HTMLDivElement | null>(null);
  const renderedRef = useRef(false);
  const onCredRef = useRef(onGoogleCredential);
  onCredRef.current = onGoogleCredential;

  const resolvedClientId = (googleClientId || (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '').trim();
  const isGoogleReady = Boolean(resolvedClientId);

  useEffect(() => {
    if (!isGoogleReady) return;
    let alive = true;

    activeCredentialHandler = async (credential: string) => {
      if (!alive) return;
      setBusy(true);
      setErr('');
      try {
        await onCredRef.current(credential);
      } catch (e: any) {
        if (alive) setErr(e.message || 'Google sign-in failed.');
      } finally {
        if (alive) setBusy(false);
      }
    };

    loadGsiScript()
      .then(() => {
        if (!alive || !window.google?.accounts?.id || !gsiBtnRef.current) return;
        if (initializedClientId !== resolvedClientId) {
          window.google.accounts.id.initialize({
            client_id: resolvedClientId,
            callback: (response: { credential?: string }) => {
              if (!response?.credential) {
                if (alive) setErr('Google did not return a sign-in token.');
                return;
              }
              activeCredentialHandler?.(response.credential);
            },
            auto_select: false,
            cancel_on_tap_outside: true,
            use_fedcm_for_prompt: false
          });
          initializedClientId = resolvedClientId;
        }
        if (!renderedRef.current) {
          window.google.accounts.id.renderButton(gsiBtnRef.current, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            width: 280,
            text: 'continue_with',
            shape: 'pill',
            logo_alignment: 'left'
          });
          renderedRef.current = true;
        }
      })
      .catch(() => {
        if (alive) setErr('Could not load Google Sign-In. Check network or ad-blocker.');
      });

    return () => {
      alive = false;
    };
  }, [isGoogleReady, resolvedClientId]);

  const handleDefault = async (role: 'learner' | 'admin') => {
    setBusy(true);
    setErr('');
    try { await onDefaultLogin(role); }
    catch (e: any) { setErr(e.message || 'Login failed'); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#efe8da] dark:bg-[#0e1014] px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2.5">
          <BrandEmblem size={56} className="mx-auto shadow-sm rounded-full" />
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#1f1a14] dark:text-[#f2efe9]">
            Toppercompass
          </h1>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#9a520a] dark:text-amber-400">
            Prepare · Practice · Perform.
          </p>
        </div>

        <div className="bg-[#fbf7ee] dark:bg-[#161920] border border-[#ddd3be] dark:border-[#2a2f3a] rounded-2xl p-6 shadow-sm space-y-4">
          {isGoogleReady ? (
            <div className="flex flex-col items-center justify-center min-h-[46px] relative z-10">
              <div ref={gsiBtnRef} className="min-h-[44px] flex items-center justify-center" />
            </div>
          ) : (
            <div className="p-3 rounded-xl border border-[#ddd3be] dark:border-[#2a2f3a] bg-[#f5efe2] dark:bg-[#1d212b] text-xs text-[#4a3c2c] dark:text-slate-300 text-center">
              Configure <code className="font-mono">GOOGLE_CLIENT_ID</code> to enable Google Sign-In.
            </div>
          )}

          {enableDefaultLogin && (
            <>
              <div className="flex items-center gap-3 text-[10px] text-[#70604e] dark:text-slate-500 uppercase font-semibold">
                <div className="h-px flex-1 bg-[#ddd3be] dark:bg-[#2a2f3a]" />
                <span>Quick</span>
                <div className="h-px flex-1 bg-[#ddd3be] dark:bg-[#2a2f3a]" />
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDefault('learner')}
                  className="w-full min-h-[42px] px-4 rounded-xl bg-[#0A0A0A] hover:bg-neutral-800 text-white text-sm font-bold flex items-center justify-between transition"
                >
                  <span>Learner</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDefault('admin')}
                  className="w-full min-h-[40px] px-4 rounded-xl border border-[#c8bba2] dark:border-[#343a47] hover:border-[#0A0A0A] dark:hover:border-white text-[#2c2319] dark:text-slate-200 text-xs font-bold flex items-center justify-between transition"
                >
                  <span>Admin</span>
                  <ShieldCheck className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {err && (
            <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
              {err}
            </div>
          )}
        </div>

        <p className="text-center text-[11px] text-[#70604e] dark:text-slate-500">
          toppercompass.com
        </p>
      </div>
    </div>
  );
}
