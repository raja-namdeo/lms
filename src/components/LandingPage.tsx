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

export function LandingPage({
  googleEnabled,
  googleClientId,
  enableDefaultLogin,
  onDefaultLogin,
  onGoogleCredential
}: Props) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const gsiBtnRef = useRef<HTMLDivElement | null>(null);

  const resolvedClientId = (googleClientId || (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '').trim();
  const isGoogleReady = Boolean(resolvedClientId);

  useEffect(() => {
    if (!isGoogleReady) return;
    let alive = true;

    const initGsi = () => {
      if (!alive || !window.google?.accounts?.id || !gsiBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: resolvedClientId,
        callback: async (response: { credential?: string }) => {
          if (!response?.credential) {
            setErr('Google did not return a sign-in token.');
            return;
          }
          setBusy(true);
          setErr('');
          try {
            await onGoogleCredential(response.credential);
          } catch (e: any) {
            setErr(e.message || 'Google sign-in failed.');
          } finally {
            setBusy(false);
          }
        },
        auto_select: false
      });
      gsiBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(gsiBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 300,
        text: 'continue_with',
        shape: 'pill'
      });
    };

    if (window.google?.accounts?.id) {
      initGsi();
    } else {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initGsi;
      script.onerror = () => setErr('Could not load Google Sign-In.');
      document.head.appendChild(script);
    }

    return () => { alive = false; };
  }, [isGoogleReady, resolvedClientId, onGoogleCredential, googleEnabled]);

  const handleDefault = async (role: 'learner' | 'admin') => {
    setBusy(true);
    setErr('');
    try { await onDefaultLogin(role); }
    catch (e: any) { setErr(e.message || 'Login failed'); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#fafafa] dark:bg-[#0c1320] px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        {/* Minimal Brand Header */}
        <div className="text-center space-y-2.5">
          <BrandEmblem size={56} className="mx-auto shadow-sm rounded-full" />
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#0A0A0A] dark:text-white">
            Toppercompass
          </h1>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#c96a08]">
            Prepare · Practice · Perform.
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            UPSC CSE · MPPSC · RRB Station Master
          </p>
        </div>

        {/* Clean Sign-In Card */}
        <div className="bg-white dark:bg-[#121b2c] border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm space-y-4">
          {isGoogleReady ? (
            <div className="flex justify-center min-h-[44px]" ref={gsiBtnRef} />
          ) : (
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300 text-center">
              Google Sign-In activates once <code className="font-mono">GOOGLE_CLIENT_ID</code> is live on the backend.
            </div>
          )}

          {enableDefaultLogin && (
            <>
              <div className="flex items-center gap-3 text-[10px] text-slate-400 uppercase font-semibold">
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                <span>Quick Access</span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              </div>
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDefault('learner')}
                  className="w-full min-h-[42px] px-4 rounded-xl bg-[#0A0A0A] hover:bg-neutral-800 text-white text-sm font-bold flex items-center justify-between transition"
                >
                  <span>Continue as Learner</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDefault('admin')}
                  className="w-full min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-slate-600 hover:border-[#0A0A0A] text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-between transition"
                >
                  <span>Admin Access</span>
                  <ShieldCheck className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {err && (
            <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
              {err}
            </div>
          )}
        </div>

        <p className="text-center text-[11px] text-slate-400">
          7-day free trial · toppercompass.com
        </p>
      </div>
    </div>
  );
}
