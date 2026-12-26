import type {
  AIConfig, AtlasMap, AuthState, BookItem, Chapter, ChapterMeta, ContentBlock,
  Exam, MainsPYQ, ModelAnswer, Paper, PrelimsPYQ, Profile, ProfileState, SyllabusItem, UserHighlight, UserNote
} from '../types';

async function req<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data as T;
}

export interface BootstrapPayload {
  profiles: Profile[];
  activeProfile: Profile;
  exams: Exam[];
  papers: Paper[];
  state: ProfileState;
  counts: { prelims: number; mains: number; modelAnswers: number; maps: number };
  aiConfig: AIConfig;
  planMarkdown: string;
  resourcesText: string;
  auth?: AuthState;
}

export interface ExamPayload {
  examId: string;
  papers: Paper[];
  chapters: ChapterMeta[];
  syllabus: SyllabusItem[];
  books: BookItem[];
  maps: AtlasMap[];
}

export const api = {
  bootstrap: () => req<BootstrapPayload>('/api/bootstrap'),

  createProfile: (payload: { name: string; role: 'admin' | 'learner'; exam_id?: string }) =>
    req<{ profile: Profile; state: ProfileState }>('/api/profiles', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  switchProfile: (profileId: string) =>
    req<{ activeProfile: Profile; state: ProfileState }>('/api/profiles/switch', {
      method: 'POST',
      body: JSON.stringify({ profileId })
    }),

  updateProfile: (id: string, patch: Partial<Profile>) =>
    req<{ profile: Profile }>(`/api/profiles/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch)
    }),

  getExam: (examId: string) => req<ExamPayload>(`/api/exam/${encodeURIComponent(examId)}`),

  getChapter: (chapterId: string) =>
    req<{ chapter: Chapter; related: { prelims: PrelimsPYQ[]; mains: MainsPYQ[] } }>(
      `/api/chapters/${encodeURIComponent(chapterId)}`
    ),

  createChapter: (payload: {
    exam_id: string;
    paper_id: string;
    subject: string;
    unit: string;
    title: string;
    subtitle?: string;
    era_tag?: string;
    body?: string;
  }) =>
    req<{ chapter: Chapter }>('/api/chapters', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  updateChapter: (id: string, patch: Partial<ChapterMeta>) =>
    req<{ chapter: Chapter }>(`/api/chapters/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch)
    }),

  deleteChapter: (id: string) =>
    req<{ ok: boolean }>(`/api/chapters/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  reorderChapters: (updates: Array<{ id: string; order_index: number; unit_order?: number; unit?: string }>) =>
    req<{ ok: boolean }>('/api/chapters/reorder', {
      method: 'POST',
      body: JSON.stringify({ updates })
    }),

  saveBlocks: (chapterId: string, blocks: ContentBlock[]) =>
    req<{ chapter: Chapter }>(`/api/chapters/${encodeURIComponent(chapterId)}/blocks`, {
      method: 'PUT',
      body: JSON.stringify({ blocks })
    }),

  search: (q: string, examId = '') =>
    req<{ results: ChapterMeta[] }>(`/api/search?q=${encodeURIComponent(q)}&exam=${encodeURIComponent(examId)}`),

  fetchBookletChapters: (payload: { chapterIds?: string[]; examId?: string; subject?: string }) =>
    req<{ chapters: Chapter[] }>('/api/booklet/chapters', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  saveNote: (payload: {
    profileId: string;
    chapterId: string;
    title?: string;
    note_text?: string;
    is_completed?: boolean;
    confidence?: 'hard' | 'med' | 'easy';
    is_verified?: boolean;
    add_sec?: number;
  }) =>
    req<{ note: UserNote }>('/api/progress/note', {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),

  toggleBookmark: (profileId: string, chapterId: string, label = '') =>
    req<{ saved: boolean }>('/api/progress/bookmark', {
      method: 'POST',
      body: JSON.stringify({ profileId, chapterId, label })
    }),

  tickStudyTime: (profileId: string, addSec: number, chapterId?: string) =>
    req<{ ok: boolean; day_key: string }>('/api/progress/tick', {
      method: 'POST',
      body: JSON.stringify({ profileId, addSec, chapterId })
    }),

  toggleSyllabus: (profileId: string, itemId: string, checked: boolean) =>
    req<{ ok: boolean }>('/api/progress/syllabus', {
      method: 'POST',
      body: JSON.stringify({ profileId, itemId, checked })
    }),

  toggleBook: (profileId: string, bookId: string, stage: string, checked: boolean) =>
    req<{ ok: boolean }>('/api/progress/book', {
      method: 'POST',
      body: JSON.stringify({ profileId, bookId, stage, checked })
    }),

  getTestBank: () =>
    req<{ prelims: PrelimsPYQ[]; mains: MainsPYQ[]; answers: ModelAnswer[] }>('/api/tests/bank'),

  submitTest: (payload: {
    profileId: string;
    testKey: string;
    testName: string;
    kind: string;
    correct: number;
    wrong: number;
    skipped: number;
    score: number;
    maxScore: number;
    durationSec: number;
    answers: Record<string, any>;
  }) =>
    req<{ ok: boolean }>('/api/tests/submit', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  getAIConfig: () => req<AIConfig>('/api/settings/ai'),
  saveAIConfig: (cfg: AIConfig) =>
    req<AIConfig>('/api/settings/ai', { method: 'PUT', body: JSON.stringify(cfg) }),

  savePlan: (planMarkdown: string) =>
    req<{ ok: boolean }>('/api/settings/plan', { method: 'PUT', body: JSON.stringify({ planMarkdown }) }),

  exportAllCurriculum: () => req<any>('/api/admin/export'),
  adminListUsers: () =>
    req<{
      users: Array<{
        id: string;
        name: string;
        role: 'admin' | 'learner';
        avatar_color: string;
        daily_goal_min: number;
        exam_id: string;
        xp: number;
        completed_chapters: number;
        total_sec: number;
        tests_taken: number;
        created_at: number;
      }>;
    }>('/api/admin/users'),
  adminDeleteUser: (id: string) =>
    req<{ ok: boolean }>(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Auth (7-day session retention)
  authMe: () => req<AuthState>('/api/auth/me'),
  defaultLogin: (role: 'admin' | 'learner') =>
    req<{ activeProfile: Profile }>('/api/auth/default-login', { method: 'POST', body: JSON.stringify({ role }) }),
  googleLogin: (email: string, name: string) =>
    req<{ activeProfile: Profile }>('/api/auth/google', { method: 'POST', body: JSON.stringify({ email, name }) }),
  logout: () => req<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  // Admin-only human verification toggle
  toggleVerify: (profileId: string, entityType: 'chapter' | 'prelims' | 'mains', entityId: string | number, verified: boolean) =>
    req<{ ok: boolean; is_verified: number; verified_by?: string }>('/api/verify', {
      method: 'POST',
      body: JSON.stringify({ profileId, entityType, entityId, verified })
    }),

  // User text-selection highlights
  addHighlight: (profileId: string, chapterId: string, selected_text: string, color: 'yellow' | 'green' | 'blue' | 'rose') =>
    req<{ highlight: UserHighlight }>('/api/highlights', {
      method: 'POST',
      body: JSON.stringify({ profileId, chapterId, selected_text, color })
    }),
  deleteHighlight: (id: string) =>
    req<{ ok: boolean }>(`/api/highlights/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Smart AI endpoints
  aiChat: (message: string, chapterTitle: string, chapterContext: string, history: Array<{ role: string; content: string }>) =>
    req<{ reply: string; provider: string }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, chapterTitle, chapterContext, history })
    }),
  aiEvaluateMains: (question: string, outline: string, examTitle: string) =>
    req<{ evaluation: string; provider: string }>('/api/ai/evaluate-mains', {
      method: 'POST',
      body: JSON.stringify({ question, outline, examTitle })
    }),
  aiGenerateArticle: (title: string, examTitle: string, unit: string) =>
    req<{ markdown: string; provider: string }>('/api/ai/generate-article', {
      method: 'POST',
      body: JSON.stringify({ title, examTitle, unit })
    })
};
