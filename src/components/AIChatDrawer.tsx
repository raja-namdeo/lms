import React, { useEffect, useRef, useState } from 'react';
import { marked } from 'marked';
import { Bot, Check, Copy, Send, Sparkles, Trash2, X } from 'lucide-react';
import { api } from '../services/api';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  provider?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  chapterTitle: string;
  chapterContext: string;
}

// Context-aware AI Chatbot with rich Markdown rendering, copy button & auto-scroll
export function AIChatDrawer({ open, onClose, chapterTitle, chapterContext }: Props) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  if (!open) return null;

  const send = async (text?: string) => {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    const next: Msg[] = [...messages, { role: 'user', content: q }];
    setMessages(next);
    setInput('');
    setBusy(true);
    try {
      const res = await api.aiChat(
        q,
        chapterTitle,
        chapterContext,
        next.map(m => ({ role: m.role, content: m.content }))
      );
      setMessages(m => [...m, { role: 'assistant', content: res.reply, provider: res.provider }]);
    } catch (e: any) {
      setMessages(m => [...m, { role: 'assistant', content: `**Error:** ${e.message}` }]);
    } finally {
      setBusy(false);
    }
  };

  const copyMsg = (text: string, idx: number) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[400px] max-w-[calc(100vw-1.5rem)] h-[560px] max-h-[80vh] tc-surface border tc-border rounded-2xl shadow-2xl flex flex-col overflow-hidden tc-no-print">
      <div className="px-4 py-3 bg-[#0b2545] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-full bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold truncate">Toppercompass AI Mentor</div>
            <div className="text-[10px] text-white/75 truncate">
              {chapterTitle ? `Context: ${chapterTitle}` : 'General UPSC / MPPSC Mentor'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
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
          <button type="button" onClick={onClose} aria-label="Close AI chat" className="p-1.5 rounded-lg hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto tc-scroll p-3.5 space-y-3 text-xs">
        {messages.length === 0 && (
          <div className="p-4 rounded-xl tc-surface-alt border tc-border space-y-2.5">
            <div className="font-semibold tc-ink flex items-center gap-1.5 text-sm">
              <Sparkles className="w-4 h-4 text-[#c96a08]" /> Ready to assist
            </div>
            <p className="tc-muted leading-relaxed">
              I automatically read whichever chapter you have open — ask for crisp revision bullets, Prelims traps, or Mains angles.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {['Summarize in 5 bullets', 'Give 3 Prelims traps', 'Suggest a Mains intro & way forward', 'Quiz me with 2 MCQs'].map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => send(p)}
                  className="px-2.5 py-1 rounded-full border tc-border tc-surface tc-soft hover:border-[#0b2545] hover:text-[#0b2545] text-[11px] font-medium transition"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#0b2545] text-white rounded-br-sm'
                  : 'tc-surface-alt border tc-border tc-ink rounded-bl-sm'
              }`}
            >
              {m.role === 'assistant' ? (
                <div
                  className="tc-prose text-[12.5px] leading-[1.6] [&_h1]:text-sm [&_h2]:text-xs [&_h2]:mt-2 [&_h2]:mb-1 [&_h3]:text-xs [&_h3]:mt-2 [&_h3]:mb-1 [&_p]:mb-1.5 [&_p:last-child]:mb-0 [&_ul]:pl-4 [&_ul]:mb-1.5 [&_ol]:pl-4 [&_ol]:mb-1.5 [&_li]:mb-0.5 [&_table]:text-[11px] [&_th]:p-1.5 [&_td]:p-1.5"
                  dangerouslySetInnerHTML={{ __html: marked.parse(m.content) as string }}
                />
              ) : (
                <span>{m.content}</span>
              )}
            </div>
            {m.role === 'assistant' && (
              <div className="flex items-center gap-2 mt-1 px-1 text-[10px] tc-muted">
                <span>{m.provider || 'AI'}</span>
                <button
                  type="button"
                  onClick={() => copyMsg(m.content, i)}
                  className="inline-flex items-center gap-0.5 hover:tc-ink transition"
                  title="Copy response"
                >
                  {copiedIdx === i ? <><Check className="w-3 h-3 text-emerald-600" /> Copied</> : <><Copy className="w-3 h-3" /> Copy</>}
                </button>
              </div>
            )}
          </div>
        ))}

        {busy && (
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl tc-surface-alt border tc-border w-fit text-[11px] tc-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-[#c96a08] animate-bounce" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#c96a08] animate-bounce [animation-delay:120ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#c96a08] animate-bounce [animation-delay:240ms]" />
            <span className="ml-1">Thinking…</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="p-2.5 border-t tc-border tc-surface flex gap-1.5"
        onSubmit={e => { e.preventDefault(); send(); }}
      >
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask anything about this topic…"
          className="flex-1 min-h-[38px] px-3 py-2 text-xs rounded-xl border tc-border tc-surface-alt tc-ink focus:outline-none focus:ring-2 focus:ring-[#0b2545]/20 focus:border-[#0b2545]"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="px-3.5 py-2 rounded-xl bg-[#0b2545] hover:bg-[#133256] text-white disabled:opacity-40 transition"
          aria-label="Send message"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
