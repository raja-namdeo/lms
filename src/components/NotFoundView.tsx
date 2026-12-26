import React from 'react';
import { Compass, Home, Search } from 'lucide-react';

interface Props {
  path?: string;
  onGoHome: () => void;
  onOpenSearch?: () => void;
}

export function NotFoundView({ path, onGoHome, onOpenSearch }: Props) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="w-full max-w-lg tc-surface rounded-2xl p-8 sm:p-10 text-center space-y-5 shadow-sm">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#0b2545]/10 dark:bg-blue-900/40 flex items-center justify-center">
          <Compass className="w-8 h-8 text-[#0b2545] dark:text-amber-300" />
        </div>
        <div>
          <div className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#c96a08]">Error 404</div>
          <h1 className="font-serif text-3xl font-bold tc-ink mt-1">Page not found</h1>
          <p className="text-sm tc-muted mt-2 leading-relaxed">
            We couldn&apos;t find the route{' '}
            {path ? <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs">{path}</code> : 'you requested'}.
            It may have moved or the URL may be mistyped.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0b2545] hover:bg-[#133256] text-white text-xs font-bold transition shadow-sm"
          >
            <Home className="w-4 h-4" /> Go to Dashboard
          </button>
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border tc-border tc-surface-alt text-xs font-semibold tc-ink hover:border-[#0b2545] transition"
            >
              <Search className="w-4 h-4" /> Search Syllabus
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
