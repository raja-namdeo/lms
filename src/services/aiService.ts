// Toppercompass — Modular OpenRouter (DeepSeek) AI Service Layer
// All requests route via the local /api/ai/proxy bridge to protect keys & avoid CORS issues.
import type { AIConfig, Chapter } from '../types';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export const RECOMMENDED_MODELS = [
  { id: 'deepseek/deepseek-chat', label: 'DeepSeek V3 Chat (Fast, High-Yield Notes)' },
  { id: 'deepseek/deepseek-r1', label: 'DeepSeek R1 Reasoning (Deep Analysis & PYQs)' },
  { id: 'deepseek/deepseek-chat-v3-0324:free', label: 'DeepSeek V3 Free Tier (OpenRouter)' },
  { id: 'anthropic/claude-3.5-sonnet', label: 'Claude 3.5 Sonnet (Optional Override)' }
];

export async function callOpenRouter(
  messages: ChatMessage[],
  cfg?: Partial<AIConfig>,
  opts?: { useReasoning?: boolean }
): Promise<string> {
  const model = opts?.useReasoning
    ? cfg?.reasoningModel || 'deepseek/deepseek-r1'
    : cfg?.model || 'deepseek/deepseek-chat';

  const res = await fetch('/api/ai/proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      temperature: cfg?.temperature ?? 0.35,
      messages
    })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || data.error || 'AI request failed');
  }
  return data.choices?.[0]?.message?.content || '';
}

/**
 * STUB / READY HOOK 1: AI Chapter Summarizer
 * Generates 5–7 crisp Prelims-ready revision bullets & 1 Mains takeaway.
 */
export async function summarizeChapter(chapter: Chapter, cfg?: Partial<AIConfig>): Promise<string> {
  const contentPreview = chapter.blocks
    .map(b => `${b.title}\n${b.body}`)
    .join('\n\n')
    .slice(0, 6000);

  if (!cfg?.apiKey) {
    return `[Preview Mode — Add OpenRouter API Key in AI Settings to run live DeepSeek]\n\nSuggested prompt queued for **${chapter.title}**:\n• Generate 6 ultra-crisp revision bullets\n• Extract 3 Prelims trap distinctions\n• Draft 1 GS Mains one-line conclusion`;
  }

  return callOpenRouter(
    [
      { role: 'system', content: 'You are an expert UPSC/RRB educator. Write concise, accurate, textbook-grade bullet notes.' },
      { role: 'user', content: `Summarize this chapter "${chapter.title}" into 6 crisp Key Takeaways + 2 Prelims traps:\n\n${contentPreview}` }
    ],
    cfg
  );
}

/**
 * STUB / READY HOOK 2: AI PYQ Generator
 * Generates UPSC-style statement MCQs or Mains 10/15-mark prompts with explanations.
 */
export async function generatePYQs(
  topic: string,
  examTitle: string,
  kind: 'prelims' | 'mains',
  cfg?: Partial<AIConfig>
): Promise<string> {
  if (!cfg?.apiKey) {
    return `[Preview Mode — Configure OpenRouter API key to activate DeepSeek PYQ generation for "${topic}" (${examTitle}, ${kind}).]`;
  }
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

/**
 * STUB / READY HOOK 3: Missing Syllabus Auto-Filler
 * Generates a full textbook chapter skeleton matching Toppercompass pedagogical blocks.
 */
export async function draftMissingChapter(
  title: string,
  examTitle: string,
  unit: string,
  cfg?: Partial<AIConfig>
): Promise<string> {
  if (!cfg?.apiKey) {
    return `[Preview Mode — Add your OpenRouter key to let DeepSeek draft a full textbook chapter for "${title}" under ${unit} (${examTitle}).]`;
  }
  return callOpenRouter(
    [
      { role: 'system', content: 'Author a textbook-grade Markdown chapter with Key Takeaways, Comparison Table, Chronology, Prelims Pointers, and a Mains Question.' },
      { role: 'user', content: `Write a comprehensive study chapter on "${title}" (${examTitle} · Unit: ${unit}). Keep facts verifiable and crisp.` }
    ],
    cfg
  );
}
