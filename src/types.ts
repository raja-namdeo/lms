export interface Exam {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  target_date: string;
  badge: string;
  order_index: number;
}

export interface Paper {
  id: string;
  exam_id: string;
  code: string;
  title: string;
  description: string;
  order_index: number;
}

export interface ContentBlock {
  id: string;
  chapter_id: string;
  block_type:
    | 'markdown'
    | 'takeaways'
    | 'comparison'
    | 'timeline'
    | 'prelims'
    | 'mains'
    | 'glossary'
    | 'image'
    | 'map'
    | 'chart'
    | 'video';
  title: string;
  body: string;
  meta: Record<string, any>;
  order_index: number;
  updated_at?: number;
}

export interface ChapterMeta {
  id: string;
  exam_id: string;
  paper_id: string;
  paper_title: string;
  subject: string;
  unit: string;
  slug: string;
  title: string;
  subtitle: string;
  era_tag: string;
  order_index: number;
  subject_order: number;
  unit_order: number;
  is_stub: number;
  is_foundation: number;
  is_verified?: number;
  verified_by?: string;
  updated_at: number;
  snippet?: string;
}

export interface Chapter extends ChapterMeta {
  blocks: ContentBlock[];
}

export interface GoalPlan {
  exam_date: string;
  daily_articles: number;
  daily_pyqs: number;
  daily_minutes: number;
  rest_days_per_week: number;
  set_at: number;
  locked?: boolean;
}

export interface ProfilePrefs {
  theme?: 'ivory' | 'sepia' | 'dark';
  font?: 'serif' | 'sans';
  fontSize?: number;
  width?: 'normal' | 'wide';
  highlight?: boolean;
  optional_subject?: string;
  goal_plan?: GoalPlan;
}

export interface Profile {
  id: string;
  name: string;
  email?: string;
  avatar_url?: string;
  role: 'admin' | 'contributor' | 'learner';
  avatar_color: string;
  daily_goal_min: number;
  exam_id: string;
  target_date: string;
  xp: number;
  onboarded?: number;
  is_suspended?: number;
  trial_ends_at?: number;
  referred_by?: string;
  first_seen_at?: number;
  prefs: ProfilePrefs;
}

export interface ReferralCode {
  code: string;
  created_by: string;
  bonus_days: number;
  max_uses: number;
  used_count: number;
  is_active: number;
  note: string;
  created_at: number;
}

export type FeatureFlagKey = 'ai_chat' | 'ai_mains_eval' | 'ai_study_plan' | 'ai_article' | 'pdf_print' | 'pdf_markdown' | 'banners' | 'other' | 'analytics' | 'books' | 'maps' | 'study_plan';

export interface FeatureFlagDefinition {
  key: FeatureFlagKey;
  label: string;
  description: string;
}

export type FeatureFlags = Record<FeatureFlagKey, boolean>;

export interface AccessState {
  isAdmin: boolean;
  isContributor: boolean;
  trialActive: boolean;
  trialDaysLeft: number;
  trialEndsAt: number;
  paidExams: string[];
  hasFullAccess: boolean;
}

export interface PaymentPlan {
  id: string;
  exam_id: string;
  title: string;
  price_inr: number;
  duration_days: number;
  features: string[];
  badge?: string;
}

export interface PaymentRecord {
  id: string;
  profile_id: string;
  profile_name?: string;
  profile_email?: string;
  plan_id: string;
  amount_inr: number;
  currency: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  status: string;
  created_at: number;
}

export interface AuthState {
  authenticated: boolean;
  enableDefaultLogin: boolean;
  googleEnabled: boolean;
  googleClientId?: string;
  razorpayEnabled?: boolean;
  razorpayKeyId?: string;
  sessionMaxAgeSec: number;
}

export interface UserNote {
  profile_id: string;
  chapter_id: string;
  note_text: string;
  is_completed: number;
  completed_at: number;
  confidence: 'hard' | 'med' | 'easy';
  is_verified: number;
  time_spent_sec: number;
  updated_at: number;
}

export interface TestRecord {
  id: number;
  test_key: string;
  test_name: string;
  kind: string;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  score: number;
  max_score: number;
  duration_sec: number;
  created_at: number;
}

export interface ActivityRecord {
  id: number;
  event_type: string;
  label: string;
  day_key: string;
  seconds: number;
  created_at: number;
}

export interface UserHighlight {
  id: string;
  profile_id: string;
  chapter_id: string;
  selected_text: string;
  color: 'yellow' | 'green' | 'blue' | 'rose';
  note?: string;
  created_at: number;
}

export interface ProfileState {
  userNotes: Record<string, UserNote>;
  bookmarks: Record<string, number>;
  syllabusTicks: Record<string, boolean>;
  bookTicks: Record<string, boolean>;
  studyDays: Record<string, number>;
  highlights?: Record<string, UserHighlight[]>;
  tests: TestRecord[];
  activity: ActivityRecord[];
}

export interface PrelimsPYQ {
  id: number;
  year_label: string;
  q_number: number;
  question: string;
  options: string[];
  answer_idx: number;
  explanation: string;
  subject: string;
  is_verified?: number;
}

export interface MainsPYQ {
  id: number;
  paper: string;
  year_label: string;
  marks: number;
  question: string;
  topic: string;
  subject: string;
  is_verified?: number;
}

export interface ModelAnswer {
  id: number;
  prefix: string;
  intro: string;
  body: string;
  conclusion: string;
  diagram_flow: string;
}

export interface AIConfig {
  provider: 'openrouter';
  endpoint: string;
  apiKey: string;
  model: string;
  reasoningModel: string;
  temperature: number;
  hasValidKey?: boolean;
  keyPreview?: string;
  keySource?: string;
  dbKeyMalformed?: boolean;
}

export interface SyllabusItem {
  id: string;
  exam_id: string;
  heading: string;
  text: string;
  order_index: number;
}

export interface BookItem {
  id: string;
  exam_id: string;
  group_name: string;
  title: string;
  order_index: number;
}

export interface AtlasMap {
  id: string;
  exam_id: string;
  title: string;
  category: string;
  svg_html: string;
  order_index: number;
}

export type ActiveRoute =
  | 'home'
  | 'chapter'
  | 'tests'
  | 'analytics'
  | 'bookmarks'
  | 'syllabus'
  | 'books'
  | 'maps'
  | 'videos'
  | 'booklet'
  | 'plan'
  | 'ai'
  | 'admin'
  | 'settings';
