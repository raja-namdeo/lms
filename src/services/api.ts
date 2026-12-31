import type {
  AccessState, AIConfig, AtlasMap, AuthState, BookItem, Chapter, ChapterMeta, ContentBlock,
  Exam, FeatureFlagDefinition, FeatureFlags, MainsPYQ, ModelAnswer, Paper, PaymentPlan, PaymentRecord, PrelimsPYQ,
  Profile, ProfileState, ReferralCode, SyllabusItem, UserHighlight, UserNote
} from '../types';

async function req<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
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
  access?: AccessState;
  features: FeatureFlags;
  featureDefinitions?: FeatureFlagDefinition[];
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

  createProfile: (payload: { name: string; role: 'admin' | 'contributor' | 'learner'; exam_id?: string }) =>
    req<{ profile: Profile; state: ProfileState }>('/api/profiles', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  switchProfile: (profileId: string, switchCode?: string) =>
    req<{ activeProfile: Profile; state: ProfileState }>('/api/profiles/switch', {
      method: 'POST',
      body: JSON.stringify({ profileId, switchCode })
    }),

  impersonate: (profileId: string) =>
    req<{ code: string; expiresAt: number; profile: Profile }>('/api/admin/impersonate', {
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
  saveAIConfig: (cfg: Partial<AIConfig> & { clearKey?: boolean }) =>
    req<AIConfig>('/api/settings/ai', { method: 'PUT', body: JSON.stringify(cfg) }),
  testAIConfig: () =>
    req<{ ok: boolean; provider?: string; reply?: string; error?: string }>('/api/settings/ai/test', { method: 'POST' }),

  savePlan: (planMarkdown: string) =>
    req<{ ok: boolean }>('/api/settings/plan', { method: 'PUT', body: JSON.stringify({ planMarkdown }) }),

  exportAllCurriculum: () => req<any>('/api/admin/export'),
  adminListUsers: () =>
    req<{
      users: Array<{
        id: string;
        name: string;
        email?: string;
        role: 'admin' | 'learner';
        avatar_color: string;
        daily_goal_min: number;
        exam_id: string;
        xp: number;
        is_suspended?: number;
        completed_chapters: number;
        total_sec: number;
        tests_taken: number;
        paid_inr?: number;
        created_at: number;
      }>;
    }>('/api/admin/users'),
  adminSuspendUser: (userId: string, suspended: boolean) =>
    req<{ ok: boolean }>('/api/admin/users/suspend', {
      method: 'POST',
      body: JSON.stringify({ userId, suspended })
    }),
  adminDeleteUser: (id: string) =>
    req<{ ok: boolean }>(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  adminVerificationStats: (examId = 'upsc-cse') =>
    req<{
      totals: { total: number; verified: number };
      bySubject: Array<{ subject: string; total: number; verified: number }>;
      pyqTotals: { prelimsTotal: number; prelimsVerified: number; mainsTotal: number; mainsVerified: number };
    }>(`/api/admin/verification-stats?exam=${encodeURIComponent(examId)}`),
  adminPayments: () =>
    req<{
      payments: PaymentRecord[];
      revenue: { total: number; count: number };
      activeEnrollments: number;
    }>('/api/admin/payments'),
  adminGetAIBudget: () =>
    req<{
      budget: { monthlyCapInr: number; enabled: boolean };
      monthStats: { calls: number; tokens: number; cost_inr: number };
      byFeature: Array<{ feature: string; calls: number; cost_inr: number }>;
      recent: Array<{ id: number; profile_id: string; feature: string; provider: string; est_tokens: number; est_cost_inr: number; created_at: number }>;
    }>('/api/admin/ai-budget'),
  adminSaveAIBudget: (budget: { monthlyCapInr: number; enabled: boolean }) =>
    req<{ budget: { monthlyCapInr: number; enabled: boolean } }>('/api/admin/ai-budget', {
      method: 'PUT',
      body: JSON.stringify(budget)
    }),

  // Razorpay Payments
  getPaymentPlans: () =>
    req<{ plans: PaymentPlan[]; razorpayEnabled: boolean; razorpayKeyId: string }>('/api/payments/plans'),
  createPaymentOrder: (planId: string, profileId?: string) =>
    req<{ order: { id: string; amount: number; currency: string }; keyId: string; plan: PaymentPlan; paymentId: string }>(
      '/api/payments/create-order',
      { method: 'POST', body: JSON.stringify({ planId, profileId }) }
    ),
  verifyPayment: (payload: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string; planId?: string; profileId?: string }) =>
    req<{ ok: boolean; plan: PaymentPlan; expiresAt: number }>('/api/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getPaymentHistory: (profileId?: string) =>
    req<{ payments: PaymentRecord[]; enrollments: Array<{ exam_id: string; plan_id: string; expires_at: number }> }>(
      `/api/payments/history${profileId ? `?profileId=${encodeURIComponent(profileId)}` : ''}`
    ),

  // Auth (7-day session retention)
  authMe: () => req<AuthState>('/api/auth/me'),
  defaultLogin: (role: 'admin' | 'learner') =>
    req<{ activeProfile: Profile }>('/api/auth/default-login', { method: 'POST', body: JSON.stringify({ role }) }),
  googleLogin: (credential: string) =>
    req<{ activeProfile: Profile; needsOnboarding?: boolean }>('/api/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  completeOnboarding: (payload: { name: string; exam_id: string; target_date: string; daily_goal_min: number; optional_subject?: string; referral_code?: string }) =>
    req<{ profile: Profile }>('/api/auth/onboarding', { method: 'POST', body: JSON.stringify(payload) }),
  redeemReferral: (code: string, profileId?: string) =>
    req<{ ok: boolean; bonusDays: number; trialEndsAt: number; code: string }>('/api/referrals/redeem', {
      method: 'POST',
      body: JSON.stringify({ code, profileId })
    }),
  adminListReferrals: () => req<{ referrals: ReferralCode[] }>('/api/admin/referrals'),
  adminCreateReferral: (payload: { code?: string; bonus_days: number; max_uses: number; note?: string }) =>
    req<{ referral: ReferralCode }>('/api/admin/referrals', { method: 'POST', body: JSON.stringify(payload) }),
  adminDeleteReferral: (code: string) =>
    req<{ ok: boolean }>(`/api/admin/referrals/${encodeURIComponent(code)}`, { method: 'DELETE' }),
  getFeatureFlags: () => req<{ features: FeatureFlags; definitions: FeatureFlagDefinition[] }>('/api/features'),
  setFeatureFlags: (patch: Partial<FeatureFlags>) =>
    req<{ features: FeatureFlags }>('/api/features', { method: 'PUT', body: JSON.stringify(patch) }),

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
  aiChat: (message: string, chapterTitle: string, chapterContext: string, history: Array<{ role: string; content: string }>, model = '') =>
    req<{ reply: string; provider: string }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, chapterTitle, chapterContext, history, model })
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
    }),
  aiStudyPlan: (payload: {
    examId: string;
    targetDate?: string;
    dailyHours?: number;
    bookPreference?: string;
    weakSubjects?: string;
    strongSubjects?: string;
    examPhase?: string;
  }) =>
    req<{ planMarkdown: string; provider: string }>('/api/ai/study-plan', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
};
