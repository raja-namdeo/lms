// Toppercompass — Modular OpenRouter AI Service Layer
// All requests route via the server-side /api/ai/proxy bridge so API keys stay private & sanitized.
import type { AIConfig, Chapter } from '../types';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export const RECOMMENDED_MODELS = [
  { id: 'google/gemini-2.0-flash-lite-001', label: 'Gemini 2.0 Flash-Lite (Cheapest · Ultra Fast)' },
  { id: 'deepseek/deepseek-chat', label: 'DeepSeek V3 Chat (Low Cost · Best Quality)' },
  { id: 'openai/gpt-4o-mini', label: 'GPT-4o Mini (Low Cost · Very Reliable)' },
  { id: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B Instruct (Budget Friendly)' },
  { id: 'qwen/qwen-2.5-72b-instruct', label: 'Qwen 2.5 72B Instruct (Budget · Strong Hindi/GS)' },
  { id: 'mistralai/mistral-small-3.1-24b-instruct', label: 'Mistral Small 3.1 24B (Budget Fast)' },
  { id: 'anthropic/claude-3.5-sonnet', label: 'Claude 3.5 Sonnet (Premium Override)' }
];

export async function callOpenRouter(
  messages: ChatMessage[],
  cfg?: Partial<AIConfig>,
  opts?: { useReasoning?: boolean }
): Promise<string> {
  const model = opts?.useReasoning
    ? cfg?.reasoningModel || 'deepseek/deepseek-chat'
    : cfg?.model || 'deepseek/deepseek-chat';

  const res = await fetch('/api/ai/proxy', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      temperature: cfg?.temperature ?? 0.35,
      messages
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error?.message || data.error || 'AI request failed');
  }
  return data.choices?.[0]?.message?.content || '';
}

export async function summarizeChapter(chapter: Chapter, cfg?: Partial<AIConfig>): Promise<string> {
  const contentPreview = chapter.blocks
    .map(b => `${b.title}\n${b.body}`)
    .join('\n\n')
    .slice(0, 6000);

  return callOpenRouter(
    [
      { role: 'system', content: 'You are an expert UPSC/RRB educator. Write concise, accurate, textbook-grade bullet notes.' },
      { role: 'user', content: `Summarize this chapter "${chapter.title}" into 6 crisp Key Takeaways + 2 Prelims traps:\n\n${contentPreview}` }
    ],
    cfg
  );
}

export async function generatePYQs(
  topic: string,
  examTitle: string,
  kind: 'prelims' | 'mains',
  cfg?: Partial<AIConfig>
): Promise<string> {
  const instruction =
    kind === 'prelims'
      ? `Create 3 ${examTitle}-style multiple-choice statement questions on "${topic}" with 4 options, exact answer key, and 2-line explanation.`
      : `Create 2 ${examTitle} Mains analytical questions (one 10-mark, one 15-mark) on "${topic}" with brief structured outline hints.`;
  return callOpenRouter(
    [
      { role: 'system', content: 'You are a senior Indian competitive exam question-setter. Never invent fake statistics.' },
      { role: 'user', content: instruction }
    ],
    cfg,
    { useReasoning: true }
  );
}

export async function draftMissingChapter(
  title: string,
  examTitle: string,
  unit: string,
  cfg?: Partial<AIConfig>
): Promise<string> {
  return callOpenRouter(
    [
      { role: 'system', content: 'Author a textbook-grade Markdown chapter with Key Takeaways, Comparison Table, Chronology, Prelims Pointers, and a Mains Question.' },
      { role: 'user', content: `Write a comprehensive study chapter on "${title}" (${examTitle} · Unit: ${unit}). Keep facts verifiable and crisp.` }
    ],
    cfg
  );
}
