import React, { useEffect, useRef, useState } from 'react';
import { marked } from 'marked';
import { Bot, Check, Copy, Map as MapIcon, Maximize2, Minimize2, Send, Sparkles, Trash2, X } from 'lucide-react';
import { api } from '../services/api';
import { RECOMMENDED_MODELS } from '../services/aiService';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  provider?: string;
  ts?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  chapterTitle: string;
  chapterContext: string;
}

const CHAT_KEY = 'tc_ai_chat_history_v1';

// Parse ```tc-flow and ```svg fenced blocks into crisp visual flowcharts & inline maps
function renderRichMessage(content: string) {
  const segments: Array<{ kind: 'md' | 'flow' | 'svg'; body: string }> = [];
  const re = /```(tc-flow|svg)\s*\n([\s\S]*?)```/gi;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content))) {
    if (m.index > last) segments.push({ kind: 'md', body: content.slice(last, m.index) });
    segments.push({ kind: m[1].toLowerCase() === 'svg' ? 'svg' : 'flow', body: m[2].trim() });
    last = re.lastIndex;
  }
  if (last < content.length) segments.push({ kind: 'md', body: content.slice(last) });

  return segments.map((seg, si) => {
    if (seg.kind === 'flow') {
      const nodes = seg.body
        .split(/\s*(?:->|→|\n)\s*/)
        .map(s => s.replace(/^[-*•\d.]+\s*/, '').trim())
        .filter(Boolean);
      return (
        <div key={si} className="my-2.5 p-3 rounded-xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#c96a08] mb-2 flex items-center gap-1">
            <MapIcon className="w-3 h-3" /> Generated Concept Map
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {nodes.map((n, ni) => (
              <React.Fragment key={ni}>
                <span className="px-2.5 py-1.5 rounded-lg bg-[#0b2545]/8 dark:bg-blue-900/40 border border-[#0b2545]/30 dark:border-blue-500/40 text-[11px] font-semibold text-[#0b2545] dark:text-blue-100">
                  {n}
                </span>
                {ni < nodes.length - 1 && (
                  <span className="text-[#c96a08] font-bold text-sm">→</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      );
    }
    if (seg.kind === 'svg' && /<svg[\s\S]*<\/svg>/i.test(seg.body)) {
      // Strip any script tags for safety
      const safeSvg = seg.body.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\bon\w+="[^"]*"/gi, '');
      return (
        <div
          key={si}
          className="my-2.5 p-2 rounded-xl bg-white border border-slate-200 overflow-x-auto [&_svg]:w-full [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: safeSvg }}
        />
      );
    }
    return (
      <div
        key={si}
        className="tc-prose text-[12.5px] leading-[1.6] [&_h1]:text-sm [&_h2]:text-xs [&_h2]:mt-2 [&_h2]:mb-1 [&_h3]:text-xs [&_h3]:mt-2 [&_h3]:mb-1 [&_p]:mb-1.5 [&_p:last-child]:mb-0 [&_ul]:pl-4 [&_ul]:mb-1.5 [&_ol]:pl-4 [&_ol]:mb-1.5 [&_li]:mb-0.5 [&_table]:text-[11px] [&_th]:p-1.5 [&_td]:p-1.5"
        dangerouslySetInnerHTML={{ __html: marked.parse(seg.body) as string }}
      />
    );
  });
}

export function AIChatDrawer({ open, onClose, chapterTitle, chapterContext }: Props) {
  const [messages, setMessages] = useState<Msg[]>(() => {
    try {
      const saved = localStorage.getItem(CHAT_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [selectedModel, setSelectedModel] = useState('google/gemini-2.0-flash-lite-001');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try { localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-40))); } catch {}
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  if (!open) return null;

  const send = async (text?: string) => {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const next: Msg[] = [...messages, { role: 'user', content: q, ts }];
    setMessages(next);
    setInput('');
    setBusy(true);
    try {
      const res = await api.aiChat(
        q,
        chapterTitle,
        chapterContext,
        next.map(m => ({ role: m.role, content: m.content })),
        selectedModel
      );
      setMessages(m => [
        ...m,
        {
          role: 'assistant',
          content: res.reply,
          provider: res.provider,
          ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (e: any) {
      setMessages(m => [...m, { role: 'assistant', content: `**Error:** ${e.message}`, ts }]);
    } finally {
      setBusy(false);
    }
  };

  const copyMsg = (text: string, idx: number) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const boxCls = fullScreen
    ? 'fixed inset-2 sm:inset-5 z-[60] tc-surface border tc-border rounded-2xl shadow-2xl flex flex-col overflow-hidden tc-no-print'
    : 'fixed bottom-20 right-3 sm:right-4 z-[60] w-[420px] max-w-[calc(100vw-1.5rem)] h-[560px] max-h-[75vh] tc-surface border tc-border rounded-2xl shadow-2xl flex flex-col overflow-hidden tc-no-print';

  return (
    <div className={boxCls}>
      <div className="px-3.5 py-2.5 bg-[#0A0A0A] text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold truncate">AI Mentor</div>
            <div className="text-[10px] text-white/70 truncate">
              {chapterTitle || 'UPSC · MPPSC · RRB'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <select
            value={selectedModel}
            onChange={e => setSelectedModel(e.target.value)}
            aria-label="Choose AI model"
            className="max-w-[128px] px-1.5 py-1 rounded-md bg-white/10 border border-white/20 text-[10px] text-white outline-none"
          >
            {RECOMMENDED_MODELS.map(m => (
              <option key={m.id} value={m.id} className="text-slate-900">
                {m.label.split(' (')[0]}
              </option>
            ))}
          </select>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              title="Clear conversation"
              aria-label="Clear conversation"
              className="p-1.5 rounded-lg hover:bg-white/15 text-white/80 hover:text-white"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setFullScreen(f => !f)}
            title={fullScreen ? 'Exit full screen' : 'Expand full screen'}
            aria-label={fullScreen ? 'Exit full screen' : 'Expand full screen'}
            className="p-1.5 rounded-lg hover:bg-white/15 text-white/85 hover:text-white"
          >
            {fullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button type="button" onClick={onClose} aria-label="Close AI chat" className="p-1.5 rounded-lg hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto tc-scroll p-3.5 sm:p-5 space-y-3 text-xs">
        {messages.length === 0 && (
          <div className="p-4 sm:p-6 rounded-2xl tc-surface-alt border tc-border space-y-3 max-w-2xl mx-auto">
            <div className="font-semibold tc-ink flex items-center gap-1.5 text-sm">
              <Sparkles className="w-4 h-4 text-[#c96a08]" /> Ask your Ranker AI Mentor
            </div>
            <p className="tc-muted leading-relaxed text-xs">
              I automatically read the chapter you have open — ask for crisp notes, Prelims traps, Mains blueprints, or interactive <strong>Concept &amp; SVG Maps</strong>.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                'Generate a concept map',
                'Summarize in 5 bullets',
                'Give 3 Prelims traps',
                'Mains intro, body & way forward',
                'Quiz me with 2 MCQs'
              ].map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => send(p)}
                  className="px-2.5 py-1.5 rounded-full border tc-border tc-surface tc-soft hover:border-[#0b2545] hover:text-[#0b2545] dark:hover:text-amber-300 text-[11px] font-medium transition"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={fullScreen ? 'max-w-3xl mx-auto space-y-3.5' : 'space-y-3'}>
          {messages.map((m, i) => (
            <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#0b2545] text-white rounded-br-sm'
                    : 'tc-surface-alt border tc-border tc-ink rounded-bl-sm'
                }`}
              >
                {m.role === 'assistant' ? renderRichMessage(m.content) : <span>{m.content}</span>}
              </div>
              <div className="flex items-center gap-2 mt-1 px-1 text-[10px] tc-muted">
                {m.ts && <span>{m.ts}</span>}
                {m.role === 'assistant' && (
                  <>
                    <span>· {m.provider || 'AI'}</span>
                    <button
                      type="button"
                      onClick={() => copyMsg(m.content, i)}
                      className="inline-flex items-center gap-0.5 hover:tc-ink transition"
                      title="Copy response"
                    >
                      {copiedIdx === i ? <><Check className="w-3 h-3 text-emerald-600" /> Copied</> : <><Copy className="w-3 h-3" /> Copy</>}
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {busy && (
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl tc-surface-alt border tc-border w-fit text-[11px] tc-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-[#c96a08] animate-bounce" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#c96a08] animate-bounce [animation-delay:120ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#c96a08] animate-bounce [animation-delay:240ms]" />
            <span className="ml-1">Generating response…</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="p-2.5 sm:p-3 border-t tc-border tc-surface flex gap-1.5 shrink-0"
        onSubmit={e => { e.preventDefault(); send(); }}
      >
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask a doubt or say “Generate a concept map for…”"
          className="flex-1 min-h-[40px] px-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink focus:outline-none focus:ring-2 focus:ring-[#0b2545]/20 focus:border-[#0b2545]"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="px-3.5 py-2 rounded-xl bg-[#0b2545] hover:bg-[#133256] text-white disabled:opacity-40 transition"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
