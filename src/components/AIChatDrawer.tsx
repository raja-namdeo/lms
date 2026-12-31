import React, { useEffect, useRef, useState } from 'react';
import { marked } from 'marked';
import { Bot, Check, Copy, Map as MapIcon, Maximize2, Minimize2, Send, Trash2, X } from 'lucide-react';
import { api } from '../services/api';
import { RECOMMENDED_MODELS } from '../services/aiService';
import { BrandEmblem } from './BrandEmblem';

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
  aiEnabled?: boolean;
}

const CHAT_KEY = 'tc_ai_chat_history_v1';
const MODEL_KEY = 'tc_ai_chat_model_v1';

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
        <div key={si} className="my-2 p-3 rounded-xl tc-surface border tc-border">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#9a520a] dark:text-amber-400 mb-2 flex items-center gap-1">
            <MapIcon className="w-3 h-3" /> Concept Map
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {nodes.map((n, ni) => (
              <React.Fragment key={ni}>
                <span className="px-2 py-1 rounded-lg tc-surface-alt border tc-border text-[11px] font-semibold tc-ink">
                  {n}
                </span>
                {ni < nodes.length - 1 && <span className="text-[#9a520a] dark:text-amber-400 font-bold">→</span>}
              </React.Fragment>
            ))}
          </div>
        </div>
      );
    }
    if (seg.kind === 'svg' && /<svg[\s\S]*<\/svg>/i.test(seg.body)) {
      const safeSvg = seg.body.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\bon\w+="[^"]*"/gi, '');
      return (
        <div
          key={si}
          className="my-2 p-2 rounded-xl bg-[#f4f2ec] dark:bg-[#1d212b] border tc-border overflow-x-auto [&_svg]:w-full [&_svg]:h-auto"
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

export function AIChatDrawer({ open, onClose, chapterTitle, chapterContext, aiEnabled = true }: Props) {
  const [messages, setMessages] = useState<Msg[]>(() => {
    try {
      const saved = localStorage.getItem(CHAT_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [selectedModel, setSelectedModel] = useState<string>(() => {
    try {
      return localStorage.getItem(MODEL_KEY) || 'google/gemini-2.0-flash-lite-001';
    } catch {
      return 'google/gemini-2.0-flash-lite-001';
    }
  });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try { localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-40))); } catch {}
  }, [messages]);

  useEffect(() => {
    try { localStorage.setItem(MODEL_KEY, selectedModel); } catch {}
  }, [selectedModel]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  if (!open) return null;

  const disabled = !aiEnabled;

  const send = async (text?: string) => {
    const q = (text ?? input).trim();
    if (disabled || !q || busy) return;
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
    : 'fixed bottom-20 right-3 sm:right-4 z-[60] w-[420px] max-w-[calc(100vw-1.5rem)] h-[560px] max-h-[76vh] tc-surface border tc-border rounded-2xl shadow-2xl flex flex-col overflow-hidden tc-no-print';

  return (
    <div className={boxCls}>
      {/* Clean minimal header matching monochrome compass logo */}
      <div className="px-4 py-2.5 bg-[#0A0A0A] text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandEmblem size={24} className="ring-1 ring-white/25 rounded-full shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold truncate">AI Mentor</div>
            {chapterTitle && <div className="text-[10px] text-white/65 truncate">{chapterTitle}</div>}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button type="button" onClick={() => setMessages([])} title="Clear" aria-label="Clear chat" className="p-1.5 rounded-lg hover:bg-white/15 text-white/75 hover:text-white">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button type="button" onClick={() => setFullScreen(f => !f)} title={fullScreen ? 'Minimize' : 'Full screen'} aria-label="Toggle fullscreen" className="p-1.5 rounded-lg hover:bg-white/15 text-white/80 hover:text-white">
            {fullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto tc-scroll p-3.5 sm:p-4 space-y-3 text-xs">
        {messages.length === 0 && (
          disabled ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-6 py-8">
              <Bot className="w-8 h-8 text-[#c96a08]" />
              <div className="font-bold tc-ink">AI Assistant is disabled</div>
              <p className="text-[11px] tc-muted max-w-xs">The administrator has turned off AI chat for this account.</p>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-4 py-8">
              <BrandEmblem size={36} />
              <div className="flex flex-wrap justify-center gap-1.5 max-w-sm">
                {['5-bullet summary', 'Concept map', '3 Prelims traps', 'Mains structure'].map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => send(p)}
                    className="px-3 py-1.5 rounded-full border tc-border tc-surface-alt tc-soft hover:border-[#0A0A0A] dark:hover:border-amber-400 text-[11px] font-medium transition"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )
        )}

        <div className={fullScreen ? 'max-w-3xl mx-auto space-y-3.5' : 'space-y-3'}>
          {messages.map((m, i) => (
            <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#0A0A0A] text-white dark:bg-amber-600 rounded-br-sm'
                    : 'tc-surface-alt border tc-border tc-ink rounded-bl-sm'
                }`}
              >
                {m.role === 'assistant' ? renderRichMessage(m.content) : <span>{m.content}</span>}
              </div>
              <div className="flex items-center gap-2 mt-1 px-1 text-[10px] tc-muted">
                {m.role === 'assistant' && m.provider && <span className="font-mono">{m.provider}</span>}
                {m.ts && <span>· {m.ts}</span>}
                {m.role === 'assistant' && (
                  <button type="button" onClick={() => copyMsg(m.content, i)} className="inline-flex items-center gap-0.5 hover:tc-ink transition" title="Copy">
                    {copiedIdx === i ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {busy && (
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl tc-surface-alt border tc-border w-fit text-[11px] tc-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce" />
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce [animation-delay:120ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-bounce [animation-delay:240ms]" />
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Sleek Bottom Input Bar with Embedded Model Selector */}
      <form
        className="p-2.5 border-t tc-border tc-surface shrink-0"
        onSubmit={e => { e.preventDefault(); send(); }}
      >
        <div className="rounded-xl border tc-border tc-surface-alt p-1.5 space-y-1.5 focus-within:border-[#0A0A0A] dark:focus-within:border-amber-400 transition">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            disabled={disabled}
            placeholder={disabled ? 'AI chat is disabled' : 'Ask anything…'}
            className="w-full px-2.5 py-1.5 text-xs bg-transparent tc-ink outline-none placeholder:tc-muted disabled:opacity-50"
          />
          <div className="flex items-center justify-between gap-2 px-1">
            <select
              value={selectedModel}
              onChange={e => setSelectedModel(e.target.value)}
              aria-label="Select AI model"
              className="max-w-[210px] px-2 py-1 rounded-lg tc-surface border tc-border text-[10.5px] font-medium tc-soft outline-none"
            >
              {RECOMMENDED_MODELS.map(m => (
                <option key={m.id} value={m.id}>
                  {m.label.split(' (')[0]}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="w-8 h-8 rounded-lg bg-[#0A0A0A] dark:bg-amber-500 dark:text-[#0A0A0A] hover:opacity-90 text-white inline-flex items-center justify-center disabled:opacity-35 transition shrink-0"
              aria-label="Send"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
